const AdmZip = require('adm-zip');
const fs = require('fs');
const path = require('path');

// Test extract images and get their CDN URLs from .lottie file
async function inspectLottieFile() {
    const lottieFile = path.join(__dirname, 'data', 'U7TRnRR5b2.lottie');

    console.log('🔍 Inspecting .lottie file...\n');

    const zip = new AdmZip(lottieFile);
    const entries = zip.getEntries();

    console.log('📦 Contents:');
    entries.forEach(entry => {
        console.log(`  - ${entry.entryName} (${(entry.header.size / 1024).toFixed(1)} KB)`);
    });

    // Look for manifest or metadata
    const manifestEntry = entries.find(e => e.entryName === 'manifest.json');
    if (manifestEntry) {
        console.log('\n📄 Manifest.json:');
        const manifest = JSON.parse(manifestEntry.getData().toString('utf8'));
        console.log(JSON.stringify(manifest, null, 2));
    }

    // Check animation JSON for asset references
    const jsonEntry = entries.find(e =>
        e.entryName.startsWith('animations/') && e.entryName.endsWith('.json')
    );

    if (jsonEntry) {
        const jsonData = JSON.parse(jsonEntry.getData().toString('utf8'));
        console.log('\n🎨 Assets in animation:');
        if (jsonData.assets) {
            jsonData.assets.slice(0, 3).forEach(asset => {
                console.log(`  - ${asset.id}: u="${asset.u}", p="${asset.p}"`);
            });
        }
    }
}

inspectLottieFile().catch(console.error);
