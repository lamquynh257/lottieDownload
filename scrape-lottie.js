const puppeteer = require('puppeteer');
const fs = require('fs');
const https = require('https');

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

async function scrapeLottieJSON(animationId) {
    console.log(`🚀 Bắt đầu cào dữ liệu cho animation: ${animationId}`);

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

                // Tìm file .lottie từ assets-v2
                if (url.includes('assets-v2.lottiefiles.com') && url.endsWith('.lottie')) {
                    console.log(`✅ Tìm thấy file .lottie: ${url}`);
                    foundLottie = url;
                }

                // Hoặc tìm JSON trực tiếp
                if ((url.includes('lottie.host') || url.includes('assets')) && url.endsWith('.json')) {
                    const text = await response.text();
                    if (text.includes('"v":') && text.includes('"layers"')) {
                        console.log(`✅ Tìm thấy JSON: ${url}`);
                        foundLottie = {
                            type: 'json',
                            url: url,
                            data: JSON.parse(text)
                        };
                    }
                }
            } catch (e) {
                // Skip
            }
        });

        console.log(`📡 Đang truy cập trang...`);
        try {
            await page.goto(`https://lottiefiles.com/free-animation/loading-animation-blue-${animationId}`, {
                waitUntil: 'domcontentloaded',
                timeout: 45000
            });
        } catch (e) {
            console.log('⚠️ Timeout nhưng tiếp tục...');
        }

        console.log('⏳ Đợi animation load...');
        await new Promise(resolve => setTimeout(resolve, 5000));

        if (!foundLottie) {
            throw new Error('Không tìm thấy file Lottie!');
        }

        // Nếu là JSON trực tiếp
        if (foundLottie.type === 'json') {
            const filename = `${animationId}_animation.json`;
            const filepath = `d:\\dev\\JS\\lottieDownload\\data\\${filename}`;
            fs.writeFileSync(filepath, JSON.stringify(foundLottie.data, null, 2));

            console.log(`\n✅ THÀNH CÔNG!`);
            console.log(`📁 File: ${filepath}`);
            return foundLottie.data;
        }

        // Nếu là file .lottie, download về
        console.log(`📥 Đang download file .lottie...`);
        const lottieFilepath = `d:\\dev\\JS\\lottieDownload\\data\\${animationId}.lottie`;
        await downloadFile(foundLottie, lottieFilepath);

        console.log(`\n✅ THÀNH CÔNG!`);
        console.log(`📁 File .lottie: ${lottieFilepath}`);
        console.log(`📡 URL: ${foundLottie}`);
        console.log(`\n💡 Lưu ý: File .lottie là định dạng mới (binary/zip).`);
        console.log(`   Bạn có thể:`);
        console.log(`   1. Đổi extension thành .zip và extract`);
        console.log(`   2. Sử dụng trực tiếp trong lottie-player`);
        console.log(`   3. Upload lên lottiefiles.com để convert sang JSON`);

        return { lottieFile: lottieFilepath, url: foundLottie };

    } catch (error) {
        console.error(`\n❌ LỖI: ${error.message}`);
        throw error;
    } finally {
        await browser.close();
    }
}


// Extract animation ID from URL or use as-is
function extractIdFromInput(input) {
    // Nếu là URL đầy đủ, extract ID
    const urlPattern = /lottiefiles\.com\/(?:free-animation|animations)\/[^\\/]+-([A-Za-z0-9_-]+)/;
    const match = input.match(urlPattern);
    if (match) {
        return match[1];
    }
    // Nếu không phải URL, coi như là ID
    return input;
}

const input = process.argv[2] || 'VNMY2Tu4UQ';
const animationId = extractIdFromInput(input);

console.log('═'.repeat(50));
console.log('  LOTTIE JSON SCRAPER - PUPPETEER');
console.log('═'.repeat(50));
if (input !== animationId) {
    console.log(`📝 Input: ${input}`);
}
console.log(`🆔 Animation ID: ${animationId}`);

scrapeLottieJSON(animationId)
    .then(() => {
        // Lưu ID vào file để extract-lottie.js sử dụng
        fs.writeFileSync('d:\\dev\\JS\\lottieDownload\\data\\.last-animation-id', animationId);
        console.log('\n🎉 Hoàn thành!');
        console.log('═'.repeat(50));
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n💥 Thất bại!');
        console.log('═'.repeat(50));
        process.exit(1);
    });
