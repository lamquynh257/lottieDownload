const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { scrapeAndExtract } = require('./scraper-api');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Serve data folder with CORS headers
app.use('/data', (req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    next();
}, express.static(path.join(__dirname, 'data')));

// API: Scrape animation
app.post('/api/scrape', async (req, res) => {
    const { url, useServerUrl } = req.body;

    if (!url) {
        return res.status(400).json({ error: 'URL is required' });
    }

    try {
        console.log(`📡 Scraping: ${url}`);
        console.log(`   Mode: ${useServerUrl ? 'Server URLs' : 'Base64 Embed'}`);

        const result = await scrapeAndExtract(url, useServerUrl, (progress) => {
            console.log(`   ${progress.message} (${progress.progress}%)`);
        });

        console.log(`✅ Success: ${result.filename}`);

        res.json({
            success: true,
            ...result,
            downloadUrl: `/data/${result.filename}`
        });

    } catch (error) {
        console.error(`❌ Error: ${error.message}`);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// API: Get list of animations
app.get('/api/animations', (req, res) => {
    const dataDir = path.join(__dirname, 'data');

    if (!fs.existsSync(dataDir)) {
        return res.json({ animations: [] });
    }

    const files = fs.readdirSync(dataDir);
    const animations = files
        .filter(file => file.endsWith('_animation.json'))
        .map(file => {
            const filepath = path.join(dataDir, file);
            const stats = fs.statSync(filepath);
            const animationId = file.replace('_animation.json', '');

            try {
                const content = fs.readFileSync(filepath, 'utf8');
                const data = JSON.parse(content);

                return {
                    id: animationId,
                    filename: file,
                    size: stats.size,
                    created: stats.mtime,
                    metadata: {
                        frames: data.op || data.fr,
                        width: data.w,
                        height: data.h,
                        version: data.v
                    },
                    downloadUrl: `/data/${file}`
                };
            } catch (e) {
                return {
                    id: animationId,
                    filename: file,
                    size: stats.size,
                    created: stats.mtime,
                    downloadUrl: `/data/${file}`
                };
            }
        })
        .sort((a, b) => new Date(b.created) - new Date(a.created));

    res.json({ animations });
});

// API: Delete animation
app.delete('/api/animations/:id', (req, res) => {
    const { id } = req.params;
    const dataDir = path.join(__dirname, 'data');

    try {
        // Delete JSON file
        const jsonFile = path.join(dataDir, `${id}_animation.json`);
        if (fs.existsSync(jsonFile)) {
            fs.unlinkSync(jsonFile);
        }

        // Delete .lottie file if exists
        const lottieFile = path.join(dataDir, `${id}.lottie`);
        if (fs.existsSync(lottieFile)) {
            fs.unlinkSync(lottieFile);
        }

        res.json({ success: true, message: 'Deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Serve index.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
    console.log('═'.repeat(50));
    console.log('  🚀 LOTTIE SCRAPER SERVER');
    console.log('═'.repeat(50));
    // Dòng log cũng nên được cập nhật để phản ánh cấu hình mới
    console.log(`  Server running at: http://0.0.0.0:${PORT}`);
    console.log(`  API endpoint: http://0.0.0.0:${PORT}/api/scrape`);
    console.log('═'.repeat(50));
});
