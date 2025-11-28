import { GoogleGenerativeAI } from "https://esm.run/@google/generative-ai";

// State
const state = {
    moments: [],
    filteredMoments: [],
    eras: [],
    selectedEra: 'ALL_ERAS',
    searchTerm: '',
    apiKey: sessionStorage.getItem('gemini_api_key') || '',
    theme: localStorage.getItem('retro_theme') || 'cyan',
    view: 'grid', // 'grid' or 'map'
    isSpeaking: false,
    clockInterval: null
};

// DOM Elements
const elements = {
    grid: document.getElementById('moments-grid'),
    mapContainer: document.getElementById('moments-map'),
    tacticalMap: document.getElementById('tactical-map'),
    btnViewGrid: document.getElementById('btn-view-grid'),
    btnViewMap: document.getElementById('btn-view-map'),

    filters: document.getElementById('era-filters'),
    searchInput: document.getElementById('search-input'),
    clock: document.getElementById('clock'),
    modal: document.getElementById('detail-modal'),
    settingsModal: document.getElementById('settings-modal'),
    btnSettings: document.getElementById('btn-settings'),
    btnCloseModal: document.getElementById('btn-close-modal'),
    btnCloseSettings: document.getElementById('btn-close-settings'),
    btnSaveSettings: document.getElementById('btn-save-settings'),
    apiKeyInput: document.getElementById('api-key-input'),

    // Modal Elements
    modalTitle: document.getElementById('modal-title'),
    modalDate: document.getElementById('modal-date'),
    modalLocation: document.getElementById('modal-location'),
    modalEra: document.getElementById('modal-era'),
    modalDesc: document.getElementById('modal-description'),

    // AI Elements
    aiInitial: document.getElementById('ai-initial'),
    aiLoading: document.getElementById('ai-loading'),
    aiResult: document.getElementById('ai-result'),
    btnGenerate: document.getElementById('btn-generate'),
    aiNarrative: document.getElementById('ai-narrative'),
    aiPrompt: document.getElementById('ai-prompt'),
    aiError: document.getElementById('ai-error'),

    // Pro Tools
    btnAudio: document.getElementById('btn-audio'),
    btnExport: document.getElementById('btn-export'),
    audioViz: document.getElementById('audio-visualizer')
};

// --- Initialization ---
async function init() {
    applyTheme(state.theme);
    startClock();
    setupEventListeners();
    lucide.createIcons();
    await loadData();
}

function applyTheme(themeName) {
    document.body.setAttribute('data-theme', themeName);
    state.theme = themeName;
    localStorage.setItem('retro_theme', themeName);

    // Update active button state
    document.querySelectorAll('.theme-btn').forEach(btn => {
        if (btn.dataset.setTheme === themeName) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
}

function startClock() {
    const update = () => {
        const now = new Date();
        elements.clock.textContent = now.toLocaleTimeString('en-US', { hour12: false });
    };
    update();
    setInterval(update, 1000);
}

// --- Data Loading ---
async function loadData() {
    try {
        const response = await fetch('Turkish Historical Moments.csv');
        if (!response.ok) throw new Error('Failed to load data file');

        const csvText = await response.text();
        state.moments = parseCSV(csvText);

        // Extract Eras
        const eras = new Set(state.moments.map(m => m.Era));
        state.eras = ['ALL_ERAS', ...eras];

        renderFilters();
        filterData();
    } catch (error) {
        console.error(error);
        elements.grid.innerHTML = `<div class="error-msg">CRITICAL ERROR: DATA CORRUPTION DETECTED. <br> ${error.message}</div>`;
    }
}

function parseCSV(text) {
    const lines = text.split('\n').filter(l => l.trim());
    const headers = lines[0].split(',').map(h => h.trim());

    return lines.slice(1).map((line, index) => {
        // Handle quoted strings (e.g. "City, Country")
        const regex = /(".*?"|[^",\s]+)(?=\s*,|\s*$)/g;
        // Simple split doesn't work for quoted commas, using a more robust regex or simple state machine is better.
        // For this demo, we'll use a simple regex match for CSV parsing

        let row = [];
        let inQuote = false;
        let currentCell = '';

        for (let i = 0; i < line.length; i++) {
            const char = line[i];
            if (char === '"') {
                inQuote = !inQuote;
            } else if (char === ',' && !inQuote) {
                row.push(currentCell.trim());
                currentCell = '';
            } else {
                currentCell += char;
            }
        }
        row.push(currentCell.trim());

        // Map to object
        const obj = { id: index + 1 };
        // Mapping based on known CSV structure: Era,Date,Event,Location (Modern),Latitude,Longitude,Relevance
        if (row.length >= 7) {
            obj.Era = row[0];
            obj.Date = row[1];
            obj.Event = row[2];
            obj.Location = row[3].replace(/"/g, ''); // Remove quotes
            obj.Lat = row[4];
            obj.Lng = row[5];
            obj.Relevance = row[6].replace(/"/g, '');
        }
        return obj;
    }).filter(item => item.Event); // Filter empty rows
}

// --- Rendering ---
function renderFilters() {
    elements.filters.innerHTML = state.eras.map(era => `
        <button class="filter-btn ${era === state.selectedEra ? 'active' : ''}" data-era="${era}">
            ${era}
        </button>
    `).join('');
}

function renderGrid() {
    // Grid Render
    elements.grid.innerHTML = state.filteredMoments.map(moment => `
        <div class="grid-row" onclick="window.openMoment(${moment.id})">
            <div class="col-id">#${moment.id.toString().padStart(3, '0')}</div>
            <div class="col-date">${moment.Date}</div>
            <div class="col-event">${moment.Event}</div>
            <div class="col-loc">${moment.Location}</div>
        </div>
    `).join('');

    if (state.filteredMoments.length === 0) {
        elements.grid.innerHTML = '<div style="padding: 20px;">> NO_MATCHES_FOUND</div>';
    }

    // Map Render
    renderMap();
}

function renderMap() {
    // Simple projection: Map Lat/Lng to SVG Viewbox (0 0 1000 400)
    // Approx Bounds for Turkey: Lat 36-42, Lng 26-45
    const minLat = 35.5, maxLat = 42.5;
    const minLng = 25.5, maxLng = 45.0;

    const width = 1000;
    const height = 400;

    const pins = state.filteredMoments.map(moment => {
        const lat = parseFloat(moment.Lat);
        const lng = parseFloat(moment.Lng);

        if (isNaN(lat) || isNaN(lng)) return '';

        // Normalize
        const x = ((lng - minLng) / (maxLng - minLng)) * width;
        const y = height - ((lat - minLat) / (maxLat - minLat)) * height; // Invert Y

        return `
            <circle cx="${x}" cy="${y}" r="6" class="map-pin" 
                onclick="window.openMoment(${moment.id})"
                data-title="${moment.Event}">
                <title>${moment.Event} (${moment.Date})</title>
            </circle>
        `;
    }).join('');

    // Simplified Outline of Turkey (Rough Polygon)
    const mapPath = `
        <path d="M 50,150 L 200,120 L 350,80 L 800,80 L 950,150 L 950,250 L 800,320 L 600,350 L 300,350 L 100,300 Z" 
              fill="none" stroke="currentColor" stroke-width="2" opacity="0.3" />
    `;

    // Use a grid if no path, or just pins. Let's add a tactical grid background in CSS, here just pins.
    elements.tacticalMap.innerHTML = mapPath + pins;
}

// --- Logic ---
function filterData() {
    state.filteredMoments = state.moments.filter(m => {
        const matchesSearch = m.Event.toLowerCase().includes(state.searchTerm.toLowerCase()) ||
            m.Location.toLowerCase().includes(state.searchTerm.toLowerCase());
        const matchesEra = state.selectedEra === 'ALL_ERAS' || m.Era === state.selectedEra;
        return matchesSearch && matchesEra;
    });
    renderGrid();
}

// --- Interaction ---
function setupEventListeners() {
    // Search
    elements.searchInput.addEventListener('input', (e) => {
        state.searchTerm = e.target.value;
        filterData();
    });

    // Filters
    elements.filters.addEventListener('click', (e) => {
        if (e.target.classList.contains('filter-btn')) {
            state.selectedEra = e.target.dataset.era;
            renderFilters();
            filterData();
        }
    });

    // View Switching
    elements.btnViewGrid.addEventListener('click', () => switchView('grid'));
    elements.btnViewMap.addEventListener('click', () => switchView('map'));

    // Modals
    elements.btnSettings.addEventListener('click', () => {
        elements.apiKeyInput.value = state.apiKey;
        elements.settingsModal.classList.remove('hidden');
    });

    elements.btnCloseSettings.addEventListener('click', () => {
        elements.settingsModal.classList.add('hidden');
    });

    elements.btnCloseModal.addEventListener('click', () => {
        elements.modal.classList.add('hidden');
    });

    elements.btnSaveSettings.addEventListener('click', () => {
        state.apiKey = elements.apiKeyInput.value;
        sessionStorage.setItem('gemini_api_key', state.apiKey);
        elements.settingsModal.classList.add('hidden');
    });

    // Theme Switching
    document.querySelectorAll('.theme-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            applyTheme(e.target.dataset.setTheme);
        });
    });

    elements.btnGenerate.addEventListener('click', generateAIContent);

    // Pro Tools
    elements.btnAudio.addEventListener('click', toggleAudio);
    elements.btnExport.addEventListener('click', exportMissionLog);

    // Global expose for onclick
    window.openMoment = (id) => {
        const moment = state.moments.find(m => m.id === id);
        if (moment) openDetailModal(moment);
    };
}

function openDetailModal(moment) {
    state.currentMoment = moment;

    elements.modalTitle.textContent = moment.Event;
    elements.modalDate.textContent = moment.Date;
    elements.modalLocation.textContent = moment.Location;
    elements.modalEra.textContent = moment.Era;
    elements.modalDesc.textContent = moment.Relevance;

    // Reset AI state
    elements.aiInitial.classList.remove('hidden');
    elements.aiLoading.classList.add('hidden');
    elements.aiResult.classList.add('hidden');
    elements.aiError.classList.add('hidden');

    elements.modal.classList.remove('hidden');

    // Stop any playing audio
    stopAudio();
}

function switchView(viewName) {
    state.view = viewName;
    if (viewName === 'grid') {
        elements.grid.parentElement.classList.remove('hidden'); // Grid container
        elements.mapContainer.classList.add('hidden');
        elements.grid.classList.remove('hidden');
        elements.btnViewGrid.classList.add('active');
        elements.btnViewMap.classList.remove('active');
    } else {
        elements.grid.classList.add('hidden');
        elements.mapContainer.classList.remove('hidden');
        elements.btnViewGrid.classList.remove('active');
        elements.btnViewMap.classList.add('active');
        renderMap(); // Refresh map
    }
}

// --- Audio Module ---
function toggleAudio() {
    if (state.isSpeaking) {
        stopAudio();
    } else {
        const textToRead = elements.aiNarrative.textContent;
        if (!textToRead || textToRead === "DATA_CORRUPTED") {
            alert("NO_DATA_TO_READ");
            return;
        }
        speak(textToRead);
    }
}

function speak(text) {
    if (!window.speechSynthesis) return;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9; // Slightly slower for dramatic effect
    utterance.pitch = 0.8; // Deeper

    utterance.onstart = () => {
        state.isSpeaking = true;
        elements.btnAudio.classList.add('active');
        elements.audioViz.classList.remove('hidden');
    };

    utterance.onend = () => {
        stopAudio();
    };

    window.speechSynthesis.speak(utterance);
}

function stopAudio() {
    if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
    }
    state.isSpeaking = false;
    elements.btnAudio.classList.remove('active');
    elements.audioViz.classList.add('hidden');
}

// --- Export Module ---
function exportMissionLog() {
    const narrative = elements.aiNarrative.textContent;
    const prompt = elements.aiPrompt.textContent;

    if (!narrative && !prompt) return;

    const content = `
MISSION LOG: ${state.currentMoment.Event}
DATE: ${state.currentMoment.Date}
LOCATION: ${state.currentMoment.Location}
----------------------------------------
NARRATIVE:
${narrative}

VISUAL PROMPT:
${prompt}
----------------------------------------
GENERATED BY TIME CAPSULE TERMINAL
    `.trim();

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MISSION_LOG_${state.currentMoment.id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

async function generateAIContent() {
    if (!state.apiKey) {
        elements.aiError.textContent = '> ERROR: MISSING_API_KEY';
        elements.aiError.classList.remove('hidden');
        return;
    }

    elements.aiInitial.classList.add('hidden');
    elements.aiLoading.classList.remove('hidden');

    try {
        const genAI = new GoogleGenerativeAI(state.apiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-pro" });

        const prompt = `
            CONTEXT: Turkish History.
            EVENT: ${state.currentMoment.Event} (${state.currentMoment.Date})
            LOCATION: ${state.currentMoment.Location}
            DETAILS: ${state.currentMoment.Relevance}
            
            TASK:
            1. Write a short, immersive "Cyberpunk/Historical" narrative log entry (max 100 words).
            2. Write a visual prompt for an image generator (max 50 words).
            
            FORMAT:
            NARRATIVE: [Text]
            PROMPT: [Text]
        `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        // Simple parsing
        const narrativeMatch = text.match(/NARRATIVE:\s*([\s\S]*?)(?=PROMPT:|$)/i);
        const promptMatch = text.match(/PROMPT:\s*([\s\S]*?)$/i);

        elements.aiNarrative.textContent = narrativeMatch ? narrativeMatch[1].trim() : "DATA_CORRUPTED";
        elements.aiPrompt.textContent = promptMatch ? promptMatch[1].trim() : "DATA_CORRUPTED";

        elements.aiLoading.classList.add('hidden');
        elements.aiResult.classList.remove('hidden');

    } catch (error) {
        console.error(error);
        elements.aiLoading.classList.add('hidden');
        elements.aiInitial.classList.remove('hidden');
        elements.aiError.textContent = `> ERROR: CONNECTION_FAILED [${error.message}]`;
        elements.aiError.classList.remove('hidden');
    }
}

// Start
init();
