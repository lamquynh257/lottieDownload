const puppeteer = require('puppeteer');

async function findDownloadMethod() {
    console.log('🔍 Finding download method for /animation/ pages...\n');

    const browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox']
    });

    try {
        const page = await browser.newPage();

        console.log('📡 Loading page...');
        await page.goto('https://lottiefiles.com/animation/not-found-animation_2897615', {
            waitUntil: 'networkidle2',
            timeout: 20000
        }).catch(() => { });

        await new Promise(resolve => setTimeout(resolve, 3000));

        // Get all buttons and links
        const elements = await page.evaluate(() => {
            const buttons = Array.from(document.querySelectorAll('button, a'));
            return buttons
                .filter(b => b.textContent.toLowerCase().includes('download'))
                .map(b => ({
                    tag: b.tagName,
                    text: b.textContent.trim().substring(0, 50),
                    className: b.className,
                    href: b.href || null,
                    hasClick: b.onclick !== null
                }));
        });

        console.log(`\n✅ Found ${elements.length} download-related elements:`);
        elements.forEach((el, i) => {
            console.log(`\n${i + 1}. ${el.tag}`);
            console.log(`   Text: ${el.text}`);
            console.log(`   Class: ${el.className.substring(0, 80)}`);
            if (el.href) console.log(`   Href: ${el.href}`);
        });

        // Try to get animation ID from page
        const animationInfo = await page.evaluate(() => {
            // Check if there's a lottie-player element
            const player = document.querySelector('lottie-player');
            if (player) {
                return {
                    hasPlayer: true,
                    src: player.getAttribute('src'),
                    data: player.getAttribute('data')
                };
            }

            // Check for animation data in window object
            if (window.__NEXT_DATA__) {
                return {
                    hasNextData: true
                };
            }

            return { hasPlayer: false };
        });

        console.log('\n📊 Animation Info:', animationInfo);

        // Try direct API call
        console.log('\n🔍 Trying direct API call...');
        const apiUrl = 'https://api.lottiefiles.com/v1/public/animations/2897615';
        try {
            const response = await page.goto(apiUrl, { timeout: 10000 });
            const data = await response.json();
            console.log('✅ API Response:', {
                id: data.id,
                name: data.name,
                lottieUrl: data.lottie_url
            });
        } catch (e) {
            console.log('❌ API call failed:', e.message);
        }

    } catch (error) {
        console.error('\n❌ Error:', error.message);
    } finally {
        await browser.close();
    }
}

findDownloadMethod();
