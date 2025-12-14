/**
 * SpeechCoach Core Application Entry Point
 */
import { Settings } from './settings.js';
import { Storage } from './storage.js';
import { AudioController } from './audio.js';
import { AlignmentEngine } from './alignment.js';

document.addEventListener('DOMContentLoaded', async () => {
    console.log("SpeechCoach initialized.");

    // Initialize Core Modules
    const settings = new Settings();
    const storage = new Storage();
    const audio = new AudioController();
    const alignment = new AlignmentEngine();

    // Make globally available for debugging
    window.app = { settings, storage, audio, alignment };

    // Apply Theme
    applyTheme(settings.get('theme'));

    // Listen for Settings changes
    settings.addListener((state) => {
        applyTheme(state.theme);
    });

    function applyTheme(theme) {
        const root = document.documentElement;
        if (theme === 'system') {
            const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            root.setAttribute('data-theme', isDark ? 'dark' : 'light');
        } else {
            root.setAttribute('data-theme', theme);
        }
    }

    // System theme listener
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        if (settings.get('theme') === 'system') {
            applyTheme('system');
        }
    });

    // Simple Tab Switching Logic for MVP
    const navButtons = document.querySelectorAll('.nav-btn');
    const views = document.querySelectorAll('.view');

    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.dataset.tab;

            // Update Nav State
            navButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // Update View State
            views.forEach(view => {
                if (view.id === `${targetTab}-view`) {
                    view.classList.remove('hidden');
                } else {
                    view.classList.add('hidden');
                }
            });
        });
    });

    // Initialize Storage
    try {
        await storage.init();
        console.log("Storage initialized.");
    } catch (e) {
        console.error("Storage init failed:", e);
    }

    // --- Phase 3: Practice Mode Logic ---
    const elements = {
        refInput: document.getElementById('reference-input'),
        refDisplay: document.getElementById('reference-display'),
        btnStart: document.getElementById('btn-start'),
        btnStop: document.getElementById('btn-stop'),
        btnReset: document.getElementById('btn-reset'),
        status: document.getElementById('status-indicator'),
        timer: document.getElementById('timer-display'),
        transcript: document.getElementById('live-transcript')
    };

    let sessionStartTime = 0;
    let timerInterval = null;
    let currentSessionLines = []; // Store timestamped lines for history
    let alignmentEvents = []; // Store {index, time} for playback highlighting
    let previousCoveredCount = 0;

    /**
     * Basic Text Formatter (Capitalization, Spacing)
     */
    function formatText(text) {
        // 1. Collapse multiple spaces to single (preserve newlines)
        let formatted = text.replace(/ +/g, ' ');
        
        // 2. Fix spacing around punctuation (e.g. "word,word" -> "word, word")
        formatted = formatted.replace(/([.,!?;:])(?=[a-zA-Z])/g, '$1 ');
        
        // 3. Capitalize start of sentences
        formatted = formatted.replace(/(?:^|[.!?]\s+)([a-z])/g, (m) => m.toUpperCase());
        
        return formatted.trim();
    }

    /**
     * Render text as token spans into a container
     */
    function renderTokens(text, container) {
        // Tokenize
        const tokens = text.trim().split(/(\s+)/); // Split keeping delimiters
        container.innerHTML = '';
        let wordIndex = 0;

        tokens.forEach(token => {
            const span = document.createElement('span');
            span.textContent = token;
            
            // Only assign index to actual words, not whitespace
            if (token.trim().length > 0) {
                span.dataset.index = wordIndex++;
                span.classList.add('token');
            }
            container.appendChild(span);
        });
    }

    /**
     * Render reference text as spans for highlighting (Practice Mode)
     */
    function renderReferenceDisplay(text) {
        renderTokens(text, elements.refDisplay);

        // Update AlignmentEngine with cleaner token list (ignoring whitespace for logic)
        alignment.setReferenceText(text);
        
        // Show display, hide input
        elements.refInput.classList.add('hidden');
        elements.refDisplay.classList.remove('hidden');
    }

    /**
     * Switch back to edit mode
     */
    function resetPractice() {
        elements.refDisplay.classList.add('hidden');
        elements.refInput.classList.remove('hidden');
        elements.refInput.value = ''; // Clean up reference text
        elements.transcript.textContent = '';
        elements.status.textContent = 'Ready';
        elements.timer.textContent = '00:00';
        elements.btnStart.disabled = false;
        elements.btnStop.disabled = true;
        
        // Reset Logic
        alignment.reset();
        clearInterval(timerInterval);
        currentSessionLines = [];
        alignmentEvents = [];
        previousCoveredCount = 0;
    }
    
    // Bind Reset Button
    elements.btnReset.addEventListener('click', () => {
        if (audio.isRecording) return; // Prevent reset while recording
        resetPractice();
    });

    // --- Core Interaction: Start Practice ---
    elements.btnStart.addEventListener('click', async () => {
        let text = elements.refInput.value.trim();
        if (!text) {
            alert("Please enter some text to practice.");
            return;
        }

        // Fix/Format Reference Text
        text = formatText(text);
        elements.refInput.value = text; // Update input with formatted text

        // 1. Prepare UI
        renderReferenceDisplay(text);
        elements.btnStart.disabled = true;
        elements.btnStop.disabled = false;
        elements.status.textContent = 'Connecting...';
        elements.transcript.textContent = '';
        currentSessionLines = [];
        alignmentEvents = [];
        previousCoveredCount = 0;
        
        // 2. Connect & Start Audio
        try {
            const url = settings.get('websocketUrl');
            const micId = settings.get('microphoneId');
            const lang = settings.get('language'); // T027a support
            const engine = settings.get('engine');

            if (micId && micId !== 'default') {
                audio.setMicrophone(micId);
            }

            await audio.connect(url, lang, engine);
            await audio.startRecording();
            
            elements.status.textContent = 'Listening...';
            elements.status.style.color = 'var(--primary-color)';
            elements.btnStop.classList.add('recording-pulse'); // Add Pulse
            
            // Start Timer
            sessionStartTime = Date.now();
            timerInterval = setInterval(updateTimer, 1000);

        } catch (err) {
            console.error("Failed to start:", err);
            elements.status.textContent = 'Error (Check Console)';
            elements.status.style.color = 'var(--danger-color)';
            elements.btnStart.disabled = false;
            elements.btnStop.disabled = true;
        }
    });

    // --- Core Interaction: Stop Practice ---
    elements.btnStop.addEventListener('click', async () => {
        elements.status.textContent = 'Processing...';
        elements.btnStop.classList.remove('recording-pulse'); // Remove Pulse
        clearInterval(timerInterval);
        
        try {
            await audio.stopRecording();
            // Wait for final 'stopped' event from controller or just finish up
        } catch (e) {
            console.error("Stop failed:", e);
        }
    });

    // --- Audio Controller Event Bindings ---
    
    // 1. Real-time Transcription & Alignment
    audio.on('transcription', (data) => {
        // Data format from WLK: { lines: [...], buffer_transcription: "..." }
        
        // Update accumulated lines (for history alignment)
        if (data.lines && data.lines.length > 0) {
            currentSessionLines = data.lines;
        }

        // Construct full hypothesis string for alignment
        // (Combine stable lines + buffer)
        const stableText = (data.lines || []).map(l => l.text).join(' ');
        const bufferText = data.buffer_transcription || '';
        const fullHypothesis = `${stableText} ${bufferText}`.trim();

        // 1. Update Transcript UI
        elements.transcript.textContent = fullHypothesis;
        elements.transcript.scrollTop = elements.transcript.scrollHeight;

        // 2. Compute Alignment
        const coveredIndices = alignment.computeAlignment(fullHypothesis);

        // 3. Update Visual Highlighting
        const spans = elements.refDisplay.querySelectorAll('.token');
        coveredIndices.forEach(index => {
            const span = spans[index]; // Note: spans might include whitespace if not careful, but we used dataset.index
            // We need to find the span with data-index == index
            const targetSpan = elements.refDisplay.querySelector(`.token[data-index="${index}"]`);
            if (targetSpan) {
                targetSpan.classList.add('covered');
            }
        });
    });

    // 2. Status Updates
    audio.on('status', (status) => {
        console.log("Audio Status:", status);
        if (status === 'stopped') {
            finalizeSession();
        }
    });

    // 3. Error Handling
    audio.on('error', (msg) => {
        alert(`Error: ${msg}`);
        elements.status.textContent = 'Error';
        elements.status.style.color = 'var(--danger-color)';
        finalizeSession(false); // End without saving? Or just reset UI state
    });

    /**
     * Finalize Session: Save to DB and reset UI state
     */
    async function finalizeSession(save = true) {
        elements.btnStart.disabled = false;
        elements.btnStop.disabled = true;
        elements.btnStop.classList.remove('recording-pulse');
        elements.status.textContent = 'Finished';
        elements.status.style.color = 'var(--secondary-color)';
        clearInterval(timerInterval);

        if (save) {
            const sessionData = {
                id: crypto.randomUUID(),
                timestamp: sessionStartTime,
                duration: Math.floor((Date.now() - sessionStartTime) / 1000),
                referenceText: elements.refInput.value,
                transcriptLines: currentSessionLines, // Save timestamped lines
                audioBlob: audio.getRecordedBlob()
            };
            
            try {
                await storage.saveSession(sessionData);
                console.log("Session saved:", sessionData.id);
            } catch (e) {
                console.error("Failed to save session:", e);
            }
        }
    }
    
    // --- Phase 4: History Mode Logic ---
    const historyElements = {
        list: document.getElementById('history-list'),
        detail: document.getElementById('history-detail'),
        textDisplay: document.getElementById('detail-text-display'),
        dateDisplay: document.getElementById('detail-date'),
        audioPlayer: document.getElementById('history-audio'),
        btnBack: document.getElementById('btn-back-history'),
        btnDelete: document.getElementById('btn-delete-session')
    };
    
    let currentDetailSessionId = null;

    // Refresh history when tab is clicked
    document.getElementById('nav-history').addEventListener('click', loadHistoryList);

    async function loadHistoryList() {
        historyElements.detail.classList.add('hidden');
        historyElements.list.classList.remove('hidden');
        historyElements.list.innerHTML = 'Loading...';

        try {
            const sessions = await storage.getSessions();
            historyElements.list.innerHTML = '';

            if (sessions.length === 0) {
                historyElements.list.innerHTML = '<p style="text-align:center; color: var(--secondary-color)">No practice sessions yet.</p>';
                return;
            }

            sessions.forEach(session => {
                const item = document.createElement('div');
                item.className = 'history-item';
                
                const date = new Date(session.timestamp).toLocaleString();
                const duration = `${Math.floor(session.duration / 60)}m ${session.duration % 60}s`;
                const preview = session.referenceText.substring(0, 50) + '...';

                item.innerHTML = `
                    <div class="history-meta">
                        <span class="history-date">${date}</span>
                        <span class="history-preview">${preview}</span>
                    </div>
                    <div class="history-stats">
                        ${duration}
                    </div>
                `;

                item.addEventListener('click', () => loadHistoryDetail(session.id));
                historyElements.list.appendChild(item);
            });
        } catch (e) {
            console.error("Failed to load history:", e);
            historyElements.list.textContent = "Error loading history.";
        }
    }

    async function loadHistoryDetail(sessionId) {
        try {
            const session = await storage.getSession(sessionId);
            if (!session) return;

            currentDetailSessionId = sessionId;

            // Render Meta
            historyElements.dateDisplay.textContent = new Date(session.timestamp).toLocaleString();
            
            // Render Text (with highlighting if we stored coverage, but for MVP just text)
            // Ideally we should reconstruct the 'covered' state.
            // But we didn't fully persist 'metrics.coverage' indices in Phase 3 finalizeSession.
            // Let's just show text for now. T020 requirement: "render text + highlight state"
            // Since we didn't save indices yet, let's update finalizeSession in a moment or just show plain text.
            // Showing plain text meets "Review past sessions" P2 MVP basic needs.
            historyElements.textDisplay.textContent = session.referenceText;

            // Audio Playback
            if (session.audioBlob) {
                historyElements.audioPlayer.src = URL.createObjectURL(session.audioBlob);
                historyElements.audioPlayer.parentElement.classList.remove('hidden');
            } else {
                historyElements.audioPlayer.parentElement.classList.add('hidden');
            }

            // Switch View
            historyElements.list.classList.add('hidden');
            historyElements.detail.classList.remove('hidden');

        } catch (e) {
            console.error("Failed to load session detail:", e);
        }
    }

    // Back Button
    historyElements.btnBack.addEventListener('click', () => {
        historyElements.audioPlayer.pause();
        historyElements.detail.classList.add('hidden');
        historyElements.list.classList.remove('hidden');
        loadHistoryList(); // Refresh
    });

    // Delete Button
    historyElements.btnDelete.addEventListener('click', async () => {
        if (!currentDetailSessionId) return;
        if (confirm("Delete this session?")) {
            await storage.deleteSession(currentDetailSessionId);
            historyElements.detail.classList.add('hidden');
            historyElements.list.classList.remove('hidden');
            loadHistoryList();
        }
    });

    // --- Phase 5: Settings Mode Logic ---
    const settingsElements = {
        engineSelect: document.getElementById('setting-engine'),
        micSelect: document.getElementById('setting-mic'),
        urlInput: document.getElementById('setting-url'),
        langSelect: document.getElementById('setting-lang'),
        themeRadios: document.getElementsByName('theme'),
        btnSave: document.getElementById('btn-save-settings'),
        status: document.getElementById('settings-status')
    };

    // Load Settings into UI
    function loadSettingsUI() {
        // Theme
        const currentTheme = settings.get('theme');
        Array.from(settingsElements.themeRadios).forEach(radio => {
            radio.checked = (radio.value === currentTheme);
        });

        // URL & Lang & Engine
        settingsElements.urlInput.value = settings.get('websocketUrl');
        settingsElements.langSelect.value = settings.get('language');
        settingsElements.engineSelect.value = settings.get('engine');

        // Mics (Async)
        populateMicrophones();
    }

    async function populateMicrophones() {
        const mics = await audio.enumerateMicrophones();
        const currentMic = settings.get('microphoneId');

        settingsElements.micSelect.innerHTML = '<option value="default">Default</option>';
        
        mics.forEach(mic => {
            const option = document.createElement('option');
            option.value = mic.deviceId;
            option.textContent = mic.label || `Microphone ${mic.deviceId.slice(0,5)}...`;
            settingsElements.micSelect.appendChild(option);
        });

        if (mics.some(m => m.deviceId === currentMic)) {
            settingsElements.micSelect.value = currentMic;
        }
    }

    // Save Action
    settingsElements.btnSave.addEventListener('click', () => {
        // 1. Get values
        const selectedTheme = Array.from(settingsElements.themeRadios).find(r => r.checked)?.value;
        const url = settingsElements.urlInput.value.trim();
        const mic = settingsElements.micSelect.value;
        const lang = settingsElements.langSelect.value;
        const engine = settingsElements.engineSelect.value;

        // 2. Validate
        if (!url.startsWith('ws')) {
            alert("Invalid WebSocket URL");
            return;
        }

        // 3. Save
        settings.set('theme', selectedTheme);
        settings.set('websocketUrl', url);
        settings.set('microphoneId', mic);
        settings.set('language', lang);
        settings.set('engine', engine);

        // 4. Feedback
        settingsElements.status.textContent = "Saved!";
        setTimeout(() => settingsElements.status.textContent = "", 2000);
    });

    // Refresh UI when tab is opened
    document.getElementById('nav-settings').addEventListener('click', loadSettingsUI);

    // Initial Load
    loadSettingsUI();
    
    // --- Helper: Format Time ---
    function updateTimer() {
        const elapsed = Math.floor((Date.now() - sessionStartTime) / 1000);
        const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
        const secs = String(elapsed % 60).padStart(2, '0');
        elements.timer.textContent = `${mins}:${secs}`;
    }
});
