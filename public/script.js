// API Base URL
const API_BASE = '';

// DOM Elements
const scrapeForm = document.getElementById('scrapeForm');
const urlInput = document.getElementById('urlInput');
const scrapeBtn = document.getElementById('scrapeBtn');
const progressSection = document.getElementById('progressSection');
const progressFill = document.getElementById('progressFill');
const progressText = document.getElementById('progressText');
const resultSection = document.getElementById('resultSection');
const resultMessage = document.getElementById('resultMessage');
const downloadBtn = document.getElementById('downloadBtn');
const newScrapeBtn = document.getElementById('newScrapeBtn');
const animationsList = document.getElementById('animationsList');
const refreshBtn = document.getElementById('refreshBtn');

// Example URLs click handler
document.querySelectorAll('.example-url').forEach(example => {
    example.addEventListener('click', () => {
        urlInput.value = example.dataset.url;
        urlInput.focus();
    });
});

// Form Submit
scrapeForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const url = urlInput.value.trim();

    if (!url) return;

    await scrapeAnimation(url);
});

// Scrape Animation
async function scrapeAnimation(url) {
    scrapeBtn.disabled = true;
    progressSection.classList.remove('hidden');
    resultSection.classList.add('hidden');

    setProgress(10, 'Đang bắt đầu...');

    try {
        const useServerUrl = document.getElementById('useServerUrl')?.checked || false;

        const response = await fetch(`${API_BASE}/api/scrape`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ url, useServerUrl })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Scrape failed');
        }

        // Success
        setProgress(100, 'Hoàn thành!');

        setTimeout(() => {
            showResult(data);
        }, 500);

    } catch (error) {
        console.error('Scrape error:', error);
        setProgress(0, `Lỗi: ${error.message}`);
        setTimeout(() => {
            progressSection.classList.add('hidden');
            scrapeBtn.disabled = false;
        }, 3000);
    }
}

// Set Progress
function setProgress(percent, message) {
    progressFill.style.width = `${percent}%`;
    progressText.textContent = message;
}

// Show Result
function showResult(data) {
    progressSection.classList.add('hidden');
    resultSection.classList.remove('hidden');

    const metadata = data.metadata || {};
    resultMessage.innerHTML = `
        <strong>Animation ID:</strong> ${data.animationId}<br>
        <strong>File:</strong> ${data.filename}<br>
        <strong>Size:</strong> ${(metadata.size / 1024).toFixed(2)} KB<br>
        <strong>Dimensions:</strong> ${metadata.width}x${metadata.height}<br>
        <strong>Frames:</strong> ${metadata.frames || 'N/A'}<br>
        <strong>Version:</strong> ${metadata.version}
    `;

    downloadBtn.href = data.downloadUrl;
    downloadBtn.download = data.filename;

    // Load animation preview
    console.log('Loading animation preview...', data.data ? 'Data available' : 'No data');
    const player = document.getElementById('lottiePlayer');

    if (player && data.data) {
        try {
            // Load animation data into lottie-player
            player.load(data.data);
            console.log('✅ Animation loaded successfully');
        } catch (error) {
            console.error('❌ Error loading animation:', error);
        }
    } else {
        console.error('❌ Player or data not found', {
            player: !!player,
            data: !!data.data
        });
    }

    // Reload animations list
    loadAnimations();
}

// Reset Form
function resetForm() {
    resultSection.classList.add('hidden');
    progressSection.classList.add('hidden');
    urlInput.value = '';
    scrapeBtn.disabled = false;
    urlInput.focus();
}

// Load Animations List
async function loadAnimations() {
    try {
        const response = await fetch(`${API_BASE}/api/animations`);
        const data = await response.json();

        if (data.animations && data.animations.length > 0) {
            displayAnimations(data.animations);
        } else {
            animationsList.innerHTML = '<p class="empty-state">Chưa có animations nào</p>';
        }
    } catch (error) {
        console.error('Load animations error:', error);
        animationsList.innerHTML = '<p class="error-state">Lỗi tải danh sách</p>';
    }
}

// Display Animations
function displayAnimations(animations) {
    animationsList.innerHTML = animations.map(anim => `
        <div class="animation-item">
            <div class="animation-info">
                <h4>${anim.id}</h4>
                <p class="animation-meta">
                    ${anim.metadata ? `${anim.metadata.width}x${anim.metadata.height} • ${anim.metadata.frames} frames` : ''}
                </p>
                <p class="animation-date">${new Date(anim.created).toLocaleString('vi-VN')}</p>
            </div>
            <div class="animation-actions">
                <a href="${anim.downloadUrl}" download="${anim.filename}" class="btn btn-ghost btn-sm">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M8 2V10M8 10L5 7M8 10L11 7" stroke="currentColor" stroke-width="2"/>
                        <path d="M2 14H14" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    Download
                </a>
                <button onclick="deleteAnimation('${anim.id}')" class="btn btn-ghost btn-sm btn-danger">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M3 4H13M5 4V3H11V4M6 7V11M10 7V11M4 4L5 13H11L12 4" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    Xóa
                </button>
            </div>
        </div>
    `).join('');
}

// Delete Animation
async function deleteAnimation(id) {
    if (!confirm('Bạn có chắc muốn xóa animation này?')) return;

    try {
        const response = await fetch(`${API_BASE}/api/animations/${id}`, {
            method: 'DELETE'
        });

        const data = await response.json();

        if (data.success) {
            loadAnimations();
        } else {
            alert('Lỗi xóa animation');
        }
    } catch (error) {
        console.error('Delete error:', error);
        alert('Lỗi xóa animation');
    }
}

// Event Listeners
newScrapeBtn.addEventListener('click', resetForm);
refreshBtn.addEventListener('click', loadAnimations);

// Load animations on page load
loadAnimations();
