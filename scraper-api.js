const puppeteer = require('puppeteer');
const fs = require('fs');
const https = require('https');
const AdmZip = require('adm-zip');
const path = require('path');

// Ensure data directory exists
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir);
}

async function downloadFile(url, filepath) {
    return new Promise((resolve, reject) => {
        const file = fs.createWriteStream(filepath);
        https.get(url, (response) => {
            response.pipe(file);
            file.on('finish', () => {
                file.close();
                resolve();
            });
        }).on('error', (err) => {
            fs.unlink(filepath, () => { });
            reject(err);
        });
    });
}

function extractIdFromInput(input) {
    // Pattern 1: /animation/name_ID (new format)
    // Example: https://lottiefiles.com/animation/not-found-animation_2897615
    const pattern1 = /lottiefiles\.com\/animation\/[^\/]+_(\d+)/;
    const match1 = input.match(pattern1);
    if (match1) return match1[1];

    // Pattern 2: /free-animation/name-SLUG (existing format)
    // Example: https://lottiefiles.com/free-animation/loading-animation-blue-VNMY2Tu4UQ
    const pattern2 = /lottiefiles\.com\/(?:free-animation|animations)\/[^\\/]+-([A-Za-z0-9_-]+)/;
    const match2 = input.match(pattern2);
    if (match2) return match2[1];

    // Pattern 3: Just the ID or slug
    return input;
}

async function scrapeAndExtract(url, useServerUrl = false, onProgress) {
    const animationId = extractIdFromInput(url);

    onProgress?.({ status: 'starting', message: `Bắt đầu scrape: ${animationId}`, progress: 10 });

    const browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    try {
        const page = await browser.newPage();
        await page.setRequestInterception(true);

        let foundLottie = null;

        page.on('request', (req) => {
            const type = req.resourceType();
            if (['image', 'stylesheet', 'font'].includes(type)) {
                req.abort();
            } else {
                req.continue();
            }
        });

        page.on('response', async (response) => {
            try {
                const url = response.url();

                // Only capture the FIRST .lottie file found (main animation)
                // Ignore subsequent files (related animations)
                if (!foundLottie && url.includes('assets-v2.lottiefiles.com') && url.endsWith('.lottie')) {
                    foundLottie = url;
                    onProgress?.({ status: 'found', message: 'Tìm thấy animation chính', progress: 40 });
                    console.log(`✅ Found main animation: ${url}`);
                }

                // Also try to find JSON directly (fallback)
                if (!foundLottie && (url.includes('lottie.host') || url.includes('assets')) && url.endsWith('.json')) {
                    const text = await response.text();
                    if (text.includes('"v":') && text.includes('"layers"')) {
                        foundLottie = {
                            type: 'json',
                            url: url,
                            data: JSON.parse(text)
                        };
                        onProgress?.({ status: 'found', message: 'Tìm thấy JSON', progress: 40 });
                    }
                }
            } catch (e) {
                // Skip
            }
        });

        onProgress?.({ status: 'loading', message: 'Đang tải trang...', progress: 20 });

        // Build correct URL based on input format
        let targetUrl;
        console.log(`🔍 Debug - Input: "${url}", ID: "${animationId}", Is numeric: ${/^\d+$/.test(animationId)}`);

        if (url.startsWith('http')) {
            // If full URL provided, use it directly
            targetUrl = url;
            console.log(`✅ Using full URL directly`);
        } else if (/^\d+$/.test(animationId)) {
            // If numeric ID, try /animation/ format first
            targetUrl = `https://lottiefiles.com/animation/${animationId}`;
            console.log(`✅ Using /animation/ format for numeric ID`);
        } else {
            // If slug, use /free-animation/ format
            targetUrl = `https://lottiefiles.com/free-animation/loading-animation-blue-${animationId}`;
            console.log(`✅ Using /free-animation/ format for slug`);
        }

        console.log(`📡 Navigating to: ${targetUrl}`);

        try {
            await page.goto(targetUrl, {
                waitUntil: 'domcontentloaded',
                timeout: 45000
            });
            console.log(`✅ Page loaded`);
        } catch (e) {
            console.log(`⚠️ Navigation error: ${e.message}`);
        }

        onProgress?.({ status: 'waiting', message: 'Đợi animation load...', progress: 30 });
        console.log(`⏳ Waiting 8 seconds for animation to load...`);
        await new Promise(resolve => setTimeout(resolve, 8000)); // Tăng từ 5s lên 8s

        console.log(`🔍 Found lottie:`, foundLottie ? (foundLottie.type === 'json' ? 'JSON' : 'URL') : 'NONE');

        if (!foundLottie) {
            throw new Error('Không tìm thấy file Lottie!');
        }

        // If JSON directly
        if (foundLottie.type === 'json') {
            const filename = `${animationId}_animation.json`;
            const filepath = path.join(dataDir, filename);
            fs.writeFileSync(filepath, JSON.stringify(foundLottie.data, null, 2));

            onProgress?.({ status: 'complete', message: 'Hoàn thành!', progress: 100 });

            return {
                success: true,
                animationId,
                filename,
                filepath,
                data: foundLottie.data
            };
        }

        // Download .lottie file
        onProgress?.({ status: 'downloading', message: 'Đang download .lottie...', progress: 50 });
        const lottieFilepath = path.join(dataDir, `${animationId}.lottie`);
        await downloadFile(foundLottie, lottieFilepath);

        // Extract JSON from .lottie
        onProgress?.({ status: 'extracting', message: 'Đang extract JSON...', progress: 70 });
        const zip = new AdmZip(lottieFilepath);
        const zipEntries = zip.getEntries();

        let jsonEntry = zipEntries.find(entry =>
            entry.entryName.startsWith('animations/') && entry.entryName.endsWith('.json')
        );

        if (!jsonEntry) {
            jsonEntry = zipEntries.find(entry =>
                entry.entryName === 'animation.json' || entry.entryName === 'data.json'
            );
        }

        if (!jsonEntry) {
            throw new Error('Không tìm thấy JSON trong file .lottie!');
        }

        const jsonContent = jsonEntry.getData().toString('utf8');
        const jsonData = JSON.parse(jsonContent);

        // Extract images if they exist
        onProgress?.({ status: 'extracting', message: 'Đang extract images...', progress: 80 });
        const imageEntries = zipEntries.filter(entry =>
            entry.entryName.startsWith('images/') &&
            (entry.entryName.endsWith('.png') || entry.entryName.endsWith('.jpg'))
        );

        console.log(`📦 Found ${imageEntries.length} images in .lottie file`);

        if (imageEntries.length > 0) {
            // Create images directory in data folder
            const dataImagesDir = path.join(dataDir, animationId);
            if (!fs.existsSync(dataImagesDir)) {
                fs.mkdirSync(dataImagesDir, { recursive: true });
            }

            // If using server URLs, also create in public folder
            if (useServerUrl) {
                const publicImagesDir = path.join(__dirname, 'public', 'animations', animationId);
                if (!fs.existsSync(publicImagesDir)) {
                    fs.mkdirSync(publicImagesDir, { recursive: true });
                }

                // Extract to both locations
                imageEntries.forEach(entry => {
                    const imageName = path.basename(entry.entryName);
                    const imageData = entry.getData();
                    fs.writeFileSync(path.join(dataImagesDir, imageName), imageData);
                    fs.writeFileSync(path.join(publicImagesDir, imageName), imageData);
                    console.log(`  ✅ Extracted: ${imageName}`);
                });
            } else {
                // Extract only to data folder
                imageEntries.forEach(entry => {
                    const imageName = path.basename(entry.entryName);
                    fs.writeFileSync(path.join(dataImagesDir, imageName), entry.getData());
                    console.log(`  ✅ Extracted: ${imageName}`);
                });
            }

            // Update JSON assets based on mode
            if (jsonData.assets && Array.isArray(jsonData.assets)) {
                jsonData.assets = jsonData.assets.map(asset => {
                    if (asset.p && (asset.p.endsWith('.png') || asset.p.endsWith('.jpg'))) {
                        const imageName = asset.p;
                        const imagePath = path.join(dataImagesDir, imageName);

                        if (fs.existsSync(imagePath)) {
                            if (useServerUrl) {
                                // Mode 1: Use server URLs
                                console.log(`  🔗 Using server URL for ${imageName}`);
                                return {
                                    ...asset,
                                    u: `/animations/${animationId}/`,  // Server base URL
                                    p: imageName,  // Just filename
                                    e: 0
                                };
                            } else {
                                // Mode 2: Embed as base64
                                const imageBuffer = fs.readFileSync(imagePath);
                                const base64 = imageBuffer.toString('base64');
                                const mimeType = imageName.endsWith('.png') ? 'image/png' : 'image/jpeg';
                                const dataUri = `data:${mimeType};base64,${base64}`;

                                console.log(`  🔗 Embedded ${imageName} as base64 (${(base64.length / 1024).toFixed(1)} KB)`);

                                return {
                                    ...asset,
                                    u: '',
                                    p: dataUri,
                                    e: 0
                                };
                            }
                        }
                    }
                    return asset;
                });
            }
        }

        const filename = `${animationId}_animation.json`;
        const filepath = path.join(dataDir, filename);
        fs.writeFileSync(filepath, JSON.stringify(jsonData, null, 2));

        // Save last ID
        fs.writeFileSync(path.join(dataDir, '.last-animation-id'), animationId);

        onProgress?.({ status: 'complete', message: 'Hoàn thành!', progress: 100 });

        return {
            success: true,
            animationId,
            filename,
            filepath,
            lottieFile: lottieFilepath,
            data: jsonData,
            imagesExtracted: imageEntries.length,
            metadata: {
                frames: jsonData.op || jsonData.fr,
                width: jsonData.w,
                height: jsonData.h,
                version: jsonData.v,
                size: JSON.stringify(jsonData).length
            }
        };

    } catch (error) {
        onProgress?.({ status: 'error', message: error.message, progress: 0 });
        throw error;
    } finally {
        await browser.close();
    }
}

module.exports = { scrapeAndExtract, extractIdFromInput };
