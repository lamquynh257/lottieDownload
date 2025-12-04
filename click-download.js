const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

async function clickDownloadButton(url, animationId) {
    console.log(`🎯 Attempting to download via button click...\n`);
    console.log(`URL: ${url}`);
    console.log(`ID: ${animationId}\n`);

    const browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    try {
        const page = await browser.newPage();

        // Setup download path
        const downloadPath = path.join(__dirname, 'data');
        const client = await page.target().createCDPSession();
        await client.send('Page.setDownloadBehavior', {
            behavior: 'allow',
            downloadPath: downloadPath
        });

        // Track network requests for download URLs
        const downloadUrls = [];
        page.on('response', async (response) => {
            const responseUrl = response.url();

            // Look for download-related URLs
            if (responseUrl.includes('download') ||
                responseUrl.includes('.lottie') ||
                responseUrl.includes('.json')) {

                console.log(`📦 Download-related: ${responseUrl}`);

                // Try to get the content
                try {
                    const contentType = response.headers()['content-type'];
                    if (contentType && (contentType.includes('json') || contentType.includes('application/octet-stream'))) {
                        const buffer = await response.buffer();
                        downloadUrls.push({
                            url: responseUrl,
                            buffer: buffer,
                            contentType: contentType
                        });
                    }
                } catch (e) {
                    console.log(`  ⚠️ Could not get buffer: ${e.message}`);
                }
            }
        });

        console.log('📡 Loading page...');
        await page.goto(url, {
            waitUntil: 'networkidle2',
            timeout: 30000
        }).catch(() => console.log('⚠️ Timeout, continuing...'));

        console.log('⏳ Waiting for page to settle...');
        await new Promise(resolve => setTimeout(resolve, 3000));

        // Find download button
        console.log('\n🔍 Looking for download button...');

        // Try multiple strategies to find the button
        let buttonFound = false;
        let clickMethod = null;

        // Strategy 1: Look for button with "Download" text
        try {
            const buttons = await page.$$('button, a');
            for (const button of buttons) {
                const text = await page.evaluate(el => el.textContent, button);
                if (text.toLowerCase().includes('download')) {
                    console.log(`✅ Found button with text: "${text.trim()}"`);
                    buttonFound = true;
                    clickMethod = async () => await button.click();
                    break;
                }
            }
        } catch (e) {
            console.log(`⚠️ Strategy 1 failed: ${e.message}`);
        }

        // Strategy 2: Look for specific selectors
        if (!buttonFound) {
            const selectors = [
                '[data-testid*="download"]',
                '[aria-label*="download" i]',
                'button[class*="download" i]',
                'a[class*="download" i]'
            ];

            for (const selector of selectors) {
                try {
                    const element = await page.$(selector);
                    if (element) {
                        console.log(`✅ Found button with selector: ${selector}`);
                        buttonFound = true;
                        clickMethod = async () => await element.click();
                        break;
                    }
                } catch (e) { }
            }
        }

        if (!buttonFound) {
            throw new Error('Could not find download button!');
        }

        // Click the button
        console.log('\n🖱️  Clicking download button...');
        await clickMethod();

        console.log('⏳ Waiting for download to start...');
        await new Promise(resolve => setTimeout(resolve, 5000));

        // Check if we got any downloads
        console.log(`\n📊 Captured ${downloadUrls.length} download responses`);

        if (downloadUrls.length > 0) {
            for (const download of downloadUrls) {
                console.log(`\n📦 Processing: ${download.url}`);

                // Check if it's a .lottie file (ZIP)
                if (download.url.endsWith('.lottie') || download.contentType.includes('octet-stream')) {
                    console.log('  ℹ️  This is a .lottie file (ZIP format)');

                    // Save and extract
                    const lottieFile = path.join(downloadPath, `${animationId}.lottie`);
                    fs.writeFileSync(lottieFile, download.buffer);
                    console.log(`  💾 Saved: ${lottieFile}`);

                    // Extract JSON
                    const AdmZip = require('adm-zip');
                    const zip = new AdmZip(lottieFile);
                    const entries = zip.getEntries();

                    const jsonEntry = entries.find(e =>
                        e.entryName.startsWith('animations/') && e.entryName.endsWith('.json')
                    );

                    if (jsonEntry) {
                        const jsonData = JSON.parse(jsonEntry.getData().toString('utf8'));
                        const jsonFile = path.join(downloadPath, `${animationId}_animation.json`);
                        fs.writeFileSync(jsonFile, JSON.stringify(jsonData, null, 2));
                        console.log(`  ✅ Extracted JSON: ${jsonFile}`);
                        return { success: true, file: jsonFile, data: jsonData };
                    }
                }

                // Check if it's direct JSON
                if (download.contentType.includes('json')) {
                    const jsonData = JSON.parse(download.buffer.toString('utf8'));
                    if (jsonData.v && jsonData.layers) {
                        const jsonFile = path.join(downloadPath, `${animationId}_animation.json`);
                        fs.writeFileSync(jsonFile, JSON.stringify(jsonData, null, 2));
                        console.log(`  ✅ Saved JSON: ${jsonFile}`);
                        return { success: true, file: jsonFile, data: jsonData };
                    }
                }
            }
        }

        // Check if file was downloaded to disk
        console.log('\n🔍 Checking download folder...');
        const files = fs.readdirSync(downloadPath);
        const newFiles = files.filter(f => f.includes(animationId) || f.endsWith('.lottie'));

        if (newFiles.length > 0) {
            console.log(`✅ Found downloaded files: ${newFiles.join(', ')}`);
            return { success: true, files: newFiles };
        }

        throw new Error('Download button clicked but no file received');

    } catch (error) {
        console.error(`\n❌ Error: ${error.message}`);
        return { success: false, error: error.message };
    } finally {
        await browser.close();
    }
}

// Test
const testUrl = 'https://lottiefiles.com/animation/not-found-animation_2897615';
const testId = '2897615';

clickDownloadButton(testUrl, testId).then(result => {
    if (result.success) {
        console.log('\n✅ SUCCESS!');
        if (result.data) {
            console.log(`   Version: ${result.data.v}`);
            console.log(`   Size: ${result.data.w}x${result.data.h}`);
        }
    } else {
        console.log('\n❌ FAILED');
    }
});
