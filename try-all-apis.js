const https = require('https');

function fetchAPI(url) {
    return new Promise((resolve, reject) => {
        https.get(url, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    resolve({ success: true, data: JSON.parse(data) });
                } catch (e) {
                    resolve({ success: false, raw: data.substring(0, 500) });
                }
            });
        }).on('error', (e) => resolve({ success: false, error: e.message }));
    });
}

async function inspectAPI() {
    const url = 'https://lottiefiles.com/api/v1/premium-animation/not-found-2897615';

    console.log(`🔍 Inspecting: ${url}\n`);

    const result = await fetchAPI(url);

    if (result.success) {
        console.log('✅ Got JSON response:');
        console.log(JSON.stringify(result.data, null, 2));

        // Check if it has lottie_url or file URL
        if (result.data.lottie_url) {
            console.log(`\n📡 Found lottie_url: ${result.data.lottie_url}`);
            console.log('   Fetching...');

            const lottieResult = await fetchAPI(result.data.lottie_url);
            if (lottieResult.success) {
                console.log('   ✅ Got Lottie JSON!');
                console.log(`   Version: ${lottieResult.data.v}`);
                console.log(`   Size: ${lottieResult.data.w}x${lottieResult.data.h}`);
            }
        }
    } else {
        console.log('❌ Not JSON or error:');
        console.log(result.raw || result.error);
    }
}

inspectAPI();
