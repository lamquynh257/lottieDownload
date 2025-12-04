const puppeteer = require('puppeteer');
const fs = require('fs');

async function analyzeAnimationPage() {
    console.log('🔍 Analyzing /animation/ page format...\n');

    const browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    try {
        const page = await browser.newPage();

        // Collect all network requests
        const allRequests = [];
        page.on('response', async (response) => {
            const url = response.url();
            const type = response.request().resourceType();

            allRequests.push({ url, type, status: response.status() });

            // Log any lottie-related files
            if (url.includes('lottie') || url.includes('animation')) {
                if (url.endsWith('.json') || url.endsWith('.lottie')) {
                    console.log(`✅ FOUND: [${type}] ${url}`);
                }
            }
        });

        console.log('📡 Loading page...');

        try {
            await page.goto('https://lottiefiles.com/animation/not-found-animation_2897615', {
                waitUntil: 'networkidle2',
                timeout: 20000
            });
        } catch (e) {
            console.log(`⚠️ ${e.message.substring(0, 50)}... continuing`);
        }

        console.log('\n⏳ Waiting 5 more seconds...');
        await new Promise(resolve => setTimeout(resolve, 5000));

        // Get page info
        const pageInfo = await page.evaluate(() => {
            return {
                title: document.title,
                hasDownloadBtn: !!document.querySelector('[class*="download" i], [data-testid*="download" i]'),
                hasLottiePlayer: !!document.querySelector('lottie-player, [class*="lottie" i]'),
                scripts: Array.from(document.querySelectorAll('script[src]')).map(s => s.src).filter(src => src.includes('lottie'))
            };
        });

        console.log('\n📊 Page Analysis:');
        console.log(`Title: ${pageInfo.title}`);
        console.log(`Has Download Button: ${pageInfo.hasDownloadBtn}`);
        console.log(`Has Lottie Player: ${pageInfo.hasLottiePlayer}`);
        console.log(`Lottie Scripts: ${pageInfo.scripts.length}`);

        // Filter relevant requests
        const lottieRequests = allRequests.filter(r =>
            r.url.includes('lottie') && (r.url.endsWith('.json') || r.url.endsWith('.lottie'))
        );

        console.log(`\n📦 Lottie Files Found: ${lottieRequests.length}`);
        lottieRequests.forEach(r => {
            console.log(`  - ${r.url}`);
        });

        // Try to find animation data in page source
        const pageSource = await page.content();
        const hasAnimationData = pageSource.includes('"animationData"') ||
            pageSource.includes('"lottie"') ||
            pageSource.includes('__NEXT_DATA__');

        console.log(`\n🔍 Animation data in page source: ${hasAnimationData}`);

        if (hasAnimationData) {
            console.log('💡 Animation might be embedded in page JavaScript!');
            console.log('   Checking __NEXT_DATA__ or similar...');

            const nextData = await page.evaluate(() => {
                const scriptTag = document.getElementById('__NEXT_DATA__');
                if (scriptTag) {
                    try {
                        const data = JSON.parse(scriptTag.textContent);
                        return { found: true, hasProps: !!data.props };
                    } catch (e) {
                        return { found: true, error: e.message };
                    }
                }
                return { found: false };
            });

            console.log('   __NEXT_DATA__:', nextData);
        }

        // Save analysis
        const report = {
            url: 'https://lottiefiles.com/animation/not-found-animation_2897615',
            pageInfo,
            lottieRequests,
            hasAnimationData,
            totalRequests: allRequests.length,
            timestamp: new Date().toISOString()
        };

        fs.writeFileSync('page-analysis.json', JSON.stringify(report, null, 2));
        console.log('\n💾 Full report saved to: page-analysis.json');

    } catch (error) {
        console.error('\n❌ Error:', error.message);
    } finally {
        await browser.close();
    }
}

analyzeAnimationPage();
