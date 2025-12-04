const AdmZip = require('adm-zip');
const fs = require('fs');

function extractLottieJSON(lottieFilePath) {
    console.log(`📦 Đang extract file .lottie...`);
    console.log(`📁 File: ${lottieFilePath}`);

    try {
        // Đọc file .lottie (là file ZIP)
        const zip = new AdmZip(lottieFilePath);
        const zipEntries = zip.getEntries();

        console.log(`\n📋 Danh sách files trong .lottie:`);
        zipEntries.forEach(entry => {
            console.log(`   - ${entry.entryName} (${entry.header.size} bytes)`);
        });

        // Tìm file JSON trong thư mục animations/
        let jsonEntry = zipEntries.find(entry =>
            entry.entryName.startsWith('animations/') && entry.entryName.endsWith('.json')
        );

        // Nếu không tìm thấy, thử tìm animation.json hoặc data.json
        if (!jsonEntry) {
            jsonEntry = zipEntries.find(entry =>
                entry.entryName === 'animation.json' ||
                entry.entryName === 'data.json'
            );
        }

        if (!jsonEntry) {
            throw new Error('Không tìm thấy file JSON animation trong .lottie!');
        }

        console.log(`\n✅ Tìm thấy: ${jsonEntry.entryName}`);

        // Extract JSON
        const jsonContent = jsonEntry.getData().toString('utf8');
        const jsonData = JSON.parse(jsonContent);

        // Lưu file JSON
        const outputPath = lottieFilePath.replace('.lottie', '_animation.json');
        fs.writeFileSync(outputPath, JSON.stringify(jsonData, null, 2));

        console.log(`\n✅ ĐÃ EXTRACT THÀNH CÔNG!`);
        console.log(`📁 File JSON: ${outputPath}`);
        console.log(`📊 Size: ${(JSON.stringify(jsonData).length / 1024).toFixed(2)} KB`);
        console.log(`🎬 Frames: ${jsonData.op || jsonData.fr || 'N/A'}`);
        console.log(`📐 Size: ${jsonData.w}x${jsonData.h}`);
        console.log(`📝 Version: ${jsonData.v}`);

        return jsonData;

    } catch (error) {
        console.error(`\n❌ LỖI: ${error.message}`);
        throw error;
    }
}

// Main
let animationId = 'VNMY2Tu4UQ'; // Default

// Đọc ID từ lần scrape gần nhất
const lastIdFile = 'd:\\dev\\JS\\lottieDownload\\data\\.last-animation-id';
if (fs.existsSync(lastIdFile)) {
    animationId = fs.readFileSync(lastIdFile, 'utf8').trim();
    console.log(`📝 Sử dụng ID từ lần scrape gần nhất: ${animationId}`);
}

// Cho phép override bằng argument
if (process.argv[2]) {
    animationId = process.argv[2];
    console.log(`📝 Sử dụng ID từ argument: ${animationId}`);
}

const lottieFile = `d:\\dev\\JS\\lottieDownload\\data\\${animationId}.lottie`;

console.log('═'.repeat(50));
console.log('  LOTTIE FILE EXTRACTOR');
console.log('═'.repeat(50));

if (!fs.existsSync(lottieFile)) {
    console.error(`\n❌ LỖI: Không tìm thấy file ${lottieFile}`);
    console.log('💡 Vui lòng chạy scrape-lottie.js trước!');
    process.exit(1);
}

extractLottieJSON(lottieFile);

console.log('\n🎉 Hoàn thành!');
console.log('═'.repeat(50));
