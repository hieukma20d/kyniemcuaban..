// --- STATE & CONFIG ---
const state = {
    memories: [],
    currentView: 'home-view',
    activeFilters: {
        searchTerm: '',
        date: '',
        tag: '',
        favorite: false,
    },
    currentLang: 'vi',
    editingMemoryId: null,
};

const i18n = {
    vi: {
        appName: "Memory Keeper",
        navHome: "Trang chủ",
        navTimeline: "Dòng thời gian",
        navGallery: "Thư viện",
        addMemory: "Thêm Kỷ Niệm",
        homeTitle: "Lưu Giữ Mọi Khoảnh Khắc",
        homeSubtitle: "Nơi những kỷ niệm đẹp nhất của bạn được cất giữ an toàn và mãi mãi.",
        homeCTA: "Bắt đầu thêm kỷ niệm",
        searchPlaceholder: "Tìm kiếm theo tiêu đề, nội dung...",
        allTags: "Tất cả thẻ",
        favorite: "Yêu thích",
        saveMemory: "Lưu Kỷ Niệm",
        addNewMemory: "Thêm Kỷ Niệm Mới",
        editMemory: "Chỉnh Sửa Kỷ Niệm",
        delete: "Xóa",
        confirmDelete: "Bạn có chắc chắn muốn xóa kỷ niệm này không? Hành động này không thể hoàn tác."
    },
    en: {
        appName: "Memory Keeper",
        navHome: "Home",
        navTimeline: "Timeline",
        navGallery: "Gallery",
        addMemory: "Add Memory",
        homeTitle: "Keep Every Moment",
        homeSubtitle: "Where your best memories are kept safe and forever.",
        homeCTA: "Start adding a memory",
        searchPlaceholder: "Search by title, content...",
        allTags: "All tags",
        favorite: "Favorite",
        saveMemory: "Save Memory",
        addNewMemory: "Add New Memory",
        editMemory: "Edit Memory",
        delete: "Delete",
        confirmDelete: "Are you sure you want to delete this memory? This action cannot be undone."
    }
};

const moodEmojis = {
    happy: '😊', sad: '😢', excited: '🤩', calm: '😌', loved: '🥰'
};

let photoCache = []; // To hold base64 data for the form

// --- DOM ELEMENTS ---
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);
const appRoot = $('#app-root');
const mainNav = $('#main-nav');
const memoryModal = $('#memory-modal');
const memoryForm = $('#memory-form');
const detailModal = $('#memory-detail-modal');

// --- CORE FUNCTIONS ---

/**
 * Translates a key using the current language.
 * @param {string} key - The i18n key.
 * @returns {string} The translated string.
 */
const t = (key) => i18n[state.currentLang][key] || key;

/**
 * Loads memories from LocalStorage or initializes with sample data.
 */
function loadMemories() {
    try {
        const storedMemories = localStorage.getItem('memories');
        if (storedMemories) {
            state.memories = JSON.parse(storedMemories);
        } else {
            state.memories = generateSampleData();
            saveMemories();
        }
    } catch (e) {
        console.error("Could not load memories:", e);
        state.memories = generateSampleData();
    }
}

/**
 * Saves the current state of memories to LocalStorage.
 */
function saveMemories() {
    try {
        localStorage.setItem('memories', JSON.stringify(state.memories));
    } catch (e) {
        console.error("Could not save memories:", e);
        alert("Could not save memories. LocalStorage might be full.");
    }
}

/**
 * Main render function that delegates to view-specific renderers.
 */
function render() {
    updateUIStrings();
    switch (state.currentView) {
        case 'timeline-view':
            renderTimeline();
            populateTagFilter();
            break;
        case 'gallery-view':
            renderGallery();
            break;
        case 'home-view':
        default:
            // Home view is mostly static HTML
            break;
    }
}

/**
 * Filters memories based on the current active filters.
 * @returns {Array} The filtered and sorted array of memories.
 */
function filterMemories() {
    const { searchTerm, date, tag, favorite } = state.activeFilters;
    const lowerCaseSearch = searchTerm.toLowerCase();

    const filtered = state.memories.filter(memory => {
        const titleMatch = memory.title.toLowerCase().includes(lowerCaseSearch);
        const contentMatch = memory.content.toLowerCase().includes(lowerCaseSearch);
        const searchMatch = titleMatch || contentMatch;

        const dateMatch = !date || memory.date === date;
        const tagMatch = !tag || memory.tags.includes(tag);
        const favoriteMatch = !favorite || memory.favorite;

        return searchMatch && dateMatch && tagMatch && favoriteMatch;
    });

    // Sort by date, newest first
    return filtered.sort((a, b) => new Date(b.date) - new Date(a.date));
}


// --- VIEW RENDERING ---

/**
 * Renders the timeline view with filtered memories.
 */
function renderTimeline() {
    const container = $('#timeline-container');
    const filtered = filterMemories();

    if (filtered.length === 0) {
        container.innerHTML = `<p>Không có kỷ niệm nào. Hãy tạo một cái mới!</p>`;
        return;
    }

    container.innerHTML = filtered.map(memory => `
        <div class="timeline-item" data-id="${memory.id}">
            <div class="memory-card">
                ${memory.photos && memory.photos.length > 0 ? `<img src="${memory.photos[0]}" alt="${memory.title}" class="memory-card-image" loading="lazy">` : ''}
                <div class="memory-card-content">
                    <div class="memory-card-header">
                        <h3 class="memory-card-title">${sanitizeHTML(memory.title)}</h3>
                        <span class="favorite-icon ${memory.favorite ? 'is-favorite' : ''}" aria-label="Favorite">★</span>
                    </div>
                    <div class="memory-card-meta">
                        <span>${new Date(memory.date).toLocaleDateString(state.currentLang)}</span> &bull;
                        <span>${sanitizeHTML(memory.location)}</span> &bull;
                        <span>${moodEmojis[memory.mood] || ''}</span>
                    </div>
                    <div class="memory-card-tags">
                        ${memory.tags.map(tag => `<span class="tag">${sanitizeHTML(tag)}</span>`).join('')}
                    </div>
                </div>
            </div>
        </div>
    `).join('');

    // Trigger animation for visible items
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });

    $$('.timeline-item').forEach(item => observer.observe(item));
}

/**
 * Renders the gallery view.
 */
function renderGallery() {
    const container = $('#gallery-container');
    const searchTerm = $('#gallery-search-input').value.toLowerCase();

    const memoriesWithPhotos = state.memories
        .filter(m => m.photos && m.photos.length > 0)
        .filter(m => !searchTerm || m.title.toLowerCase().includes(searchTerm) || m.tags.join(' ').toLowerCase().includes(searchTerm));

    if (memoriesWithPhotos.length === 0) {
        container.innerHTML = `<p>Không có ảnh nào để hiển thị.</p>`;
        return;
    }

    container.innerHTML = memoriesWithPhotos.flatMap(memory =>
        memory.photos.map(photo => `
            <div class="gallery-item" data-id="${memory.id}">
                <img src="${photo}" alt="${sanitizeHTML(memory.title)}" loading="lazy">
            </div>
        `)
    ).join('');
}

/**
 * Populates the tag filter dropdown with unique tags.
 */
function populateTagFilter() {
    const allTags = new Set(state.memories.flatMap(m => m.tags));
    const select = $('#tag-filter');
    // Keep the first option ("All tags")
    select.innerHTML = `<option value="">${t('allTags')}</option>`;
    allTags.forEach(tag => {
        const option = document.createElement('option');
        option.value = tag;
        option.textContent = tag;
        select.appendChild(option);
    });
    select.value = state.activeFilters.tag;
}

/**
 * Updates all UI strings based on the current language.
 */
function updateUIStrings() {
    document.documentElement.lang = state.currentLang;
    $('.logo').textContent = t('appName');
    $('a[data-view="home-view"]').textContent = t('navHome');
    $('a[data-view="timeline-view"]').textContent = t('navTimeline');
    $('a[data-view="gallery-view"]').textContent = t('navGallery');
    $('#add-memory-btn').textContent = t('addMemory');
    $('#home-title').textContent = t('homeTitle');
    $('#home-subtitle').textContent = t('homeSubtitle');
    $('#home-cta').textContent = t('homeCTA');
    $('#search-input').placeholder = t('searchPlaceholder');
    $('#gallery-search-input').placeholder = t('searchPlaceholder');
    $('#save-btn').textContent = t('saveMemory');
    // More translations can be added here
}

// --- MODAL & FORM HANDLING ---

/**
 * Opens the memory form modal, optionally for editing.
 * @param {string|null} memoryId - The ID of the memory to edit, or null for a new memory.
 */
function openMemoryForm(memoryId = null) {
    memoryForm.reset();
    memoryForm.classList.remove('was-validated');
    $$('.validation-error').forEach(el => el.style.display = 'none');
    $('#image-previews').innerHTML = '';
    photoCache = [];
    state.editingMemoryId = memoryId;

    if (memoryId) {
        const memory = state.memories.find(m => m.id === memoryId);
        if (memory) {
            $('#modal-title').textContent = t('editMemory');
            $('#memory-id').value = memory.id;
            $('#title').value = memory.title;
            $('#date').value = memory.date;
            $('#location').value = memory.location;
            $('#tags').value = memory.tags.join(', ');
            $('#mood').value = memory.mood;
            $('#content').value = memory.content;
            $('#favorite').checked = memory.favorite;
            $('#delete-btn').style.display = 'inline-block';

            photoCache = [...memory.photos];
            renderImagePreviews();
        }
    } else {
        $('#modal-title').textContent = t('addNewMemory');
        $('#date').valueAsDate = new Date(); // Default to today
        $('#delete-btn').style.display = 'none';
    }
    memoryModal.showModal();
}

function handleFormSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;

    const memoryData = {
        id: state.editingMemoryId || `mem_${Date.now()}`,
        title: $('#title').value.trim(),
        date: $('#date').value,
        location: $('#location').value.trim(),
        tags: $('#tags').value.split(',').map(t => t.trim()).filter(Boolean),
        mood: $('#mood').value,
        content: $('#content').value.trim(),
        photos: photoCache,
        favorite: $('#favorite').checked,
        updatedAt: new Date().toISOString(),
    };

    if (state.editingMemoryId) {
        const index = state.memories.findIndex(m => m.id === state.editingMemoryId);
        if (index !== -1) {
            memoryData.createdAt = state.memories[index].createdAt; // Preserve original creation date
            state.memories[index] = memoryData;
        }
    } else {
        memoryData.createdAt = new Date().toISOString();
        state.memories.push(memoryData);
    }

    saveMemories();
    render();
    memoryModal.close();
}

function validateForm() {
    let isValid = true;
    const titleInput = $('#title');
    const dateInput = $('#date');

    if (titleInput.value.trim() === '') {
        titleInput.nextElementSibling.style.display = 'block';
        isValid = false;
    } else {
        titleInput.nextElementSibling.style.display = 'none';
    }

    if (dateInput.value === '') {
        dateInput.nextElementSibling.style.display = 'block';
        isValid = false;
    } else {
        dateInput.nextElementSibling.style.display = 'none';
    }

    return isValid;
}

function showDetailModal(memoryId) {
    const memory = state.memories.find(m => m.id === memoryId);
    if (!memory) return;

    $('#memory-detail-title').textContent = memory.title;
    $('#memory-detail-date').textContent = new Date(memory.date).toLocaleDateString(state.currentLang);
    $('#memory-detail-location').textContent = memory.location;
    $('#memory-detail-mood').textContent = `${moodEmojis[memory.mood]} ${memory.mood}`;
    $('#memory-detail-tags').innerHTML = memory.tags.map(tag => `<span class="tag">${sanitizeHTML(tag)}</span>`).join('');
    $('#memory-detail-body').innerHTML = simpleMarkdownToHtml(memory.content);
    $('#memory-detail-photos').innerHTML = memory.photos.map(p => `<img src="${p}" alt="Memory photo">`).join('');

    $('#edit-from-detail-btn').dataset.id = memory.id;

    detailModal.showModal();
}

// --- UTILITY & HELPER FUNCTIONS ---

/**
 * Sanitizes HTML string to prevent XSS.
 * @param {string} str - The input string.
 * @returns {string} The sanitized string.
 */
function sanitizeHTML(str) {
    const temp = document.createElement('div');
    temp.textContent = str;
    return temp.innerHTML;
}

/**
 * Converts a simple whitelisted markdown to HTML.
 * @param {string} md - The markdown string.
 * @returns {string} The HTML string.
 */
function simpleMarkdownToHtml(md) {
    let html = sanitizeHTML(md); // Sanitize first!
    html = html
        .replace(/\*\*(.*?)\*\*/g, '<b>$1</b>') // Bold
        .replace(/\*(.*?)\*/g, '<i>$1</i>')   // Italic
        .replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>') // Link
        .replace(/^\* (.*$)/gm, '<ul><li>$1</li></ul>') // Basic list
        .replace(/\n/g, '<br>'); // Line breaks
    return html;
}

function generateSampleData() {
    return [
        { id: 'mem_1', title: "Tốt nghiệp đại học", date: "2024-06-15", location: "Hà Nội, Việt Nam", tags: ["tốt nghiệp", "gia đình", "sự nghiệp"], mood: "excited", content: "Một ngày đáng nhớ, khép lại hành trình 4 năm đại học. **Cảm ơn gia đình và bạn bè** đã luôn ở bên cạnh.", photos: [], favorite: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: 'mem_2', title: "Chuyến đi Đà Lạt", date: "2024-08-20", location: "Đà Lạt, Lâm Đồng", tags: ["du lịch", "bạn bè", "khám phá"], mood: "happy", content: "Không khí se lạnh và những cung đường hoa dã quỳ thật tuyệt vời. *Sẽ quay trở lại*.", photos: [], favorite: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: 'mem_3', title: "Sinh nhật mẹ", date: "2025-01-10", location: "Tại nhà", tags: ["gia đình", "lễ kỷ niệm"], mood: "loved", content: "Bữa cơm ấm cúng bên gia đình. Chúc mẹ luôn mạnh khỏe và vui vẻ.", photos: [], favorite: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: 'mem_4', title: "Hoàn thành dự án lớn", date: "2025-03-05", location: "Văn phòng", tags: ["công việc", "thành tựu"], mood: "happy", content: "Sau nhiều đêm thức trắng, cuối cùng dự án cũng thành công. Tự hào về bản thân và team!", photos: [], favorite: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: 'mem_5', title: "Lần đầu trượt tuyết", date: "2023-12-25", location: "Sapporo, Nhật Bản", tags: ["du lịch", "trải nghiệm", "thể thao"], mood: "excited", content: "Ngã lên ngã xuống nhưng cực kỳ vui. Một trải nghiệm không thể nào quên.", photos: [], favorite: false, createdAt: new Date().toISOString(), updatedAt: new  Date().toISOString() },
        { id: 'mem_6', title: "Ngày nhận nuôi Miu", date: "2022-09-01", location: "Tại nhà", tags: ["thú cưng", "gia đình"], mood: "loved", content: "Chào mừng thành viên mới của gia đình. Miu bé nhỏ và đáng yêu.", photos: [], favorite: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    ];
}

function handleImageUpload(files) {
    [...files].forEach(file => {
        if (!file.type.startsWith('image/')) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const MAX_WIDTH = 1024;
                const MAX_HEIGHT = 1024;
                let width = img.width;
                let height = img.height;

                if (width > height) {
                    if (width > MAX_WIDTH) {
                        height *= MAX_WIDTH / width;
                        width = MAX_WIDTH;
                    }
                } else {
                    if (height > MAX_HEIGHT) {
                        width *= MAX_HEIGHT / height;
                        height = MAX_HEIGHT;
                    }
                }
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                // Get compressed data URL
                const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
                photoCache.push(dataUrl);
                renderImagePreviews();
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    });
}

function renderImagePreviews() {
    const container = $('#image-previews');
    container.innerHTML = photoCache.map((src, index) => `
        <div class="img-preview-container">
            <img src="${src}" class="img-preview">
            <button type="button" class="img-preview-delete" data-index="${index}">&times;</button>
        </div>
    `).join('');
}

// --- EVENT LISTENERS ---
function setupEventListeners() {
    // Navigation
    mainNav.addEventListener('click', (e) => {
        if (e.target.matches('.nav-link')) {
            e.preventDefault();
            state.currentView = e.target.dataset.view;
            $$('.nav-link').forEach(l => l.classList.remove('active'));
            e.target.classList.add('active');
            $$('.view').forEach(v => v.classList.remove('active'));
            $('#' + state.currentView).classList.add('active');
            render();
        }
    });

    // Add Memory buttons
    $('#add-memory-btn').addEventListener('click', () => openMemoryForm());
    $('#home-cta').addEventListener('click', () => {
        // Quick navigate to timeline and open form
         $('a[data-view="timeline-view"]').click();
         setTimeout(() => openMemoryForm(), 50);
    });

    // Form submission
    memoryForm.addEventListener('submit', handleFormSubmit);

    // Delete Memory
    $('#delete-btn').addEventListener('click', () => {
        if (state.editingMemoryId && confirm(t('confirmDelete'))) {
            state.memories = state.memories.filter(m => m.id !== state.editingMemoryId);
            saveMemories();
            render();
            memoryModal.close();
        }
    });

    // Filtering
    $('#search-input, #date-filter, #tag-filter, #favorite-filter').addEventListener('input', (e) => {
        state.activeFilters.searchTerm = $('#search-input').value;
        state.activeFilters.date = $('#date-filter').value;
        state.activeFilters.tag = $('#tag-filter').value;
        state.activeFilters.favorite = $('#favorite-filter').checked;
        renderTimeline();
    });
    $('#gallery-search-input').addEventListener('input', renderGallery);

    // View/Edit from timeline/gallery
    $('#timeline-container, #gallery-container').addEventListener('click', (e) => {
        const card = e.target.closest('[data-id]');
        if (card) {
            showDetailModal(card.dataset.id);
        }
    });
    $('#edit-from-detail-btn').addEventListener('click', (e) => {
        detailModal.close();
        openMemoryForm(e.target.dataset.id);
    });

    // Theme toggle
    $('#theme-toggle').addEventListener('click', () => {
        const currentTheme = document.documentElement.dataset.theme;
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.dataset.theme = newTheme;
        localStorage.setItem('theme', newTheme);
    });

    // Lang switcher
    $('#lang-switcher').addEventListener('change', (e) => {
        state.currentLang = e.target.value;
        render(); // Re-render all UI strings
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.key.toLowerCase() === 'n' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
            e.preventDefault();
            openMemoryForm();
        }
        if (e.key === '/' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
            e.preventDefault();
            if(state.currentView !== 'timeline-view') {
                $('a[data-view="timeline-view"]').click();
            }
            $('#search-input').focus();
        }
    });

    // Image Drag & Drop
    const dropZone = $('#image-drop-zone');
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        handleImageUpload(e.dataTransfer.files);
    });
    $('#photo-input').addEventListener('change', (e) => handleImageUpload(e.target.files));

    $('#image-previews').addEventListener('click', (e) => {
        if (e.target.matches('.img-preview-delete')) {
            const index = parseInt(e.target.dataset.index, 10);
            photoCache.splice(index, 1);
            renderImagePreviews();
        }
    });

     // Import/Export
    $('#export-btn').addEventListener('click', () => {
        const dataStr = JSON.stringify(state.memories, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `memory_keeper_export_${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
    });
    $('#import-btn').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const importedMemories = JSON.parse(event.target.result);
                    if (Array.isArray(importedMemories)) {
                        state.memories = importedMemories;
                        saveMemories();
                        render();
                        alert('Import successful!');
                    }
                } catch (error) {
                    alert('Invalid JSON file.');
                }
            };
            reader.readAsText(file);
        }
    });

}


// --- INITIALIZATION ---
function init() {
    // Set initial theme
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (savedTheme) {
        document.documentElement.dataset.theme = savedTheme;
    } else if (prefersDark) {
        document.documentElement.dataset.theme = 'dark';
    }

    loadMemories();
    setupEventListeners();
    render();
}

// Start the application
document.addEventListener('DOMContentLoaded', init);