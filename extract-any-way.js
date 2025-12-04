const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

async function waitAndExtract() {
    console.log('🔍 Waiting for animation to FULLY load then extract...\n');

    const browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox'],
        devtools: false
    });

    try {
        const page = await browser.newPage();

        // Enable request interception BEFORE navigation
        await page.setRequestInterception(true);

        const foundData = [];

        page.on('request', request => {
            request.continue();
        });

        page.on('response', async response => {
            const url = response.url();
            const contentType = response.headers()['content-type'] || '';

            // Log ALL responses that might contain animation
            if (contentType.includes('json') || url.endsWith('.json') || url.endsWith('.lottie')) {
                console.log(`📦 [${response.status()}] ${url.substring(0, 100)}`);

                try {
                    const text = await response.text();
                    // Check if it's lottie JSON
                    if (text.includes('"v":') && text.includes('"layers"') && text.includes('"fr":')) {
                        console.log(`  ✅ THIS IS LOTTIE JSON!`);
                        foundData.push({
                            url,
                            data: JSON.parse(text)
                        });
                    }
                } catch (e) {
                    // Not JSON or error parsing
                }
            }
        });

        console.log('📡 Loading page...');
        await page.goto('https://lottiefiles.com/animation/not-found-animation_2897615', {
            waitUntil: 'networkidle0', // Wait until NO network activity
            timeout: 60000
        });

        console.log('\n⏳ Waiting 10 seconds for lazy-loaded content...');
        await new Promise(resolve => setTimeout(resolve, 10000));

        // Scroll to trigger lazy loading
        console.log('📜 Scrolling page...');
        await page.evaluate(() => {
            window.scrollTo(0, document.body.scrollHeight);
        });

        await new Promise(resolve => setTimeout(resolve, 3000));

        console.log(`\n📊 Found ${foundData.length} Lottie JSON files`);

        if (foundData.length > 0) {
            const data = foundData[0].data;
            const filename = '2897615_animation.json';
            const filepath = path.join(__dirname, 'data', filename);

            fs.writeFileSync(filepath, JSON.stringify(data, null, 2));
            console.log(`\n✅ SUCCESS! Saved to: ${filepath}`);
            console.log(`   Frames: ${data.op || data.fr}`);
            console.log(`   Size: ${data.w}x${data.h}`);
            console.log(`   Version: ${data.v}`);

            return true;
        } else {
            console.log('\n❌ No Lottie JSON found in network requests');
            console.log('💡 Animation might be embedded in JavaScript bundle');

            // Last resort: check page source for embedded JSON
            const pageSource = await page.content();
            const jsonMatch = pageSource.match(/"v":"[\d.]+","fr":\d+.*?"layers":\[/);

            if (jsonMatch) {
                console.log('\n🔍 Found potential JSON in page source!');
                console.log('   Trying to extract...');

                // This is complex - would need to parse JS to extract
                console.log('   ⚠️ Requires manual extraction from page source');
            }

            return false;
        }

    } catch (error) {
        console.error('\n❌ Error:', error.message);
        return false;
    } finally {
        await browser.close();
    }
}

waitAndExtract().then(success => {
    if (!success) {
        console.log('\n💡 ALTERNATIVE: Try these URLs manually:');
        console.log('   1. https://lottie.host/2897615.json');
        console.log('   2. https://assets.lottiefiles.com/datafiles/2897615.json');
        console.log('   3. Click Download button on the page');
    }
});
