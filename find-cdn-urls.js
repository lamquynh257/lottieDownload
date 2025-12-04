const puppeteer = require('puppeteer');

async function findImageCDNUrls() {
    console.log('🔍 Finding LottieFiles CDN URLs for images...\n');

    const browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox']
    });

    try {
        const page = await browser.newPage();

        // Track ALL network requests
        const imageUrls = [];
        page.on('response', async (response) => {
            const url = response.url();

            // Look for image CDN URLs
            if (url.includes('lottiefiles.com') &&
                (url.endsWith('.png') || url.endsWith('.jpg') || url.includes('image'))) {
                console.log(`📸 Image URL: ${url}`);
                imageUrls.push(url);
            }
        });

        console.log('📡 Loading page...');
        await page.goto('https://lottiefiles.com/free-animation/loading-animation-blue-VNMY2Tu4UQ', {
            waitUntil: 'networkidle2',
            timeout: 30000
        });

        console.log('\n⏳ Waiting for lazy-loaded images...');
        await new Promise(resolve => setTimeout(resolve, 5000));

        // Scroll to trigger lazy loading
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await new Promise(resolve => setTimeout(resolve, 2000));

        console.log(`\n📊 Found ${imageUrls.length} image URLs:`);
        imageUrls.forEach((url, i) => {
            console.log(`${i + 1}. ${url}`);
        });

        // Check if images are in the .lottie file URL
        const lottieFileUrls = [];
        page.on('response', async (response) => {
            const url = response.url();
            if (url.endsWith('.lottie')) {
                console.log(`\n📦 .lottie file URL: ${url}`);
                lottieFileUrls.push(url);
            }
        });

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        await browser.close();
    }
}

findImageCDNUrls();
