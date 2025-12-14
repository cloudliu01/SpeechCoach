export class AudioController {
    constructor() {
        this.websocket = null;
        this.mediaStream = null;
        this.audioContext = null;
        this.workletNode = null;
        this.recorderWorker = null;
        this.microphoneSource = null;
        
        this.isRecording = false;
        this.waitingForStop = false;
        this.serverUseAudioWorklet = false;
        this.configReady = null;

        this.eventListeners = {
            'transcription': [], // Partial/Final results
            'status': [],        // Connection status, recording state
            'error': []
        };

        this.selectedMicrophoneId = null;
        this.availableMicrophones = [];
    }

    on(event, callback) {
        if (this.eventListeners[event]) {
            this.eventListeners[event].push(callback);
        }
    }

    emit(event, data) {
        if (this.eventListeners[event]) {
            this.eventListeners[event].forEach(cb => cb(data));
        }
    }

    async enumerateMicrophones() {
        try {
            // Request permission first to get labels
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            stream.getTracks().forEach(track => track.stop());

            const devices = await navigator.mediaDevices.enumerateDevices();
            this.availableMicrophones = devices.filter(device => device.kind === 'audioinput');
            return this.availableMicrophones;
        } catch (error) {
            console.error("Error enumerating microphones:", error);
            this.emit('error', "Microphone access denied or not available.");
            return [];
        }
    }

    setMicrophone(deviceId) {
        this.selectedMicrophoneId = deviceId;
    }

    async connect(websocketUrl, language = 'auto', engine = 'whisper') {
        this.engineType = engine;
        this.websocketUrl = websocketUrl;
        this.language = language;

        if (this.engineType === 'native') {
            return this.setupNativeSpeech();
        } else {
            return this.setupWhisperWebSocket();
        }
    }

    async setupWhisperWebSocket() {
        return new Promise((resolve, reject) => {
            try {
                const url = new URL(this.websocketUrl);
                if (this.language && this.language !== 'auto') {
                    url.searchParams.append('language', this.language);
                }

                this.websocket = new WebSocket(url.toString());
                
                // Reset config promise
                let configResolve;
                this.configReady = new Promise(r => configResolve = r);

                this.websocket.onopen = () => {
                    this.emit('status', 'connected');
                    resolve();
                };

                this.websocket.onerror = (error) => {
                    this.emit('error', 'WebSocket connection failed.');
                    reject(error);
                };

                this.websocket.onclose = () => {
                    this.emit('status', 'disconnected');
                    this.cleanup();
                };

                this.websocket.onmessage = (event) => {
                    this.handleMessage(event, configResolve);
                };

            } catch (error) {
                reject(error);
            }
        });
    }

    async setupNativeSpeech() {
        if (!('webkitSpeechRecognition' in window)) {
            this.emit('error', 'Web Speech API not supported in this browser.');
            throw new Error('Web Speech API not supported');
        }

        this.recognition = new webkitSpeechRecognition();
        this.recognition.continuous = true;
        this.recognition.interimResults = true;
        
        // Map language code if needed (e.g. 'auto' -> browser default)
        if (this.language && this.language !== 'auto') {
            this.recognition.lang = this.language;
        }

        this.recognition.onstart = () => {
            this.emit('status', 'recording');
            this.isRecording = true;
        };

        this.recognition.onerror = (event) => {
            console.error("Speech recognition error", event.error);
            this.emit('error', `Speech error: ${event.error}`);
        };

        this.recognition.onend = () => {
            this.isRecording = false;
            if (!this.waitingForStop) {
                // If stopped unexpectedly (e.g. silence timeout), maybe restart?
                // For now, treat as stop.
                this.emit('status', 'stopped');
            } else {
                this.emit('status', 'stopped');
            }
        };

        this.recognition.onresult = (event) => {
            let interim_transcript = '';
            let final_transcript = '';
            let lines = [];

            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                    final_transcript += event.results[i][0].transcript;
                    lines.push({
                        text: event.results[i][0].transcript,
                        start: Date.now() / 1000, // Native API doesn't give precise timestamps easily, approx
                        end: Date.now() / 1000
                    });
                } else {
                    interim_transcript += event.results[i][0].transcript;
                }
            }

            // Adapter: Convert to WhisperLiveKit format
            // WLK: { lines: [{text: "..."}], buffer_transcription: "..." }
            // Since native API accumulates results in session, we need to handle "lines" carefully.
            // If we push 'lines' every time, we might duplicate? 
            // Actually, `event.resultIndex` helps us only process new results.
            
            // However, our app.js expects `lines` to be the FULL history of stable lines + buffer.
            // WLK sends partial updates? No, WLK sends full state or delta?
            // Checking audio_processor.py: `lines` seems to be valid segments.
            // App.js appends: `currentSessionLines` is updated if `data.lines` has content.
            // App.js: `const stableText = (data.lines || []).map(l => l.text).join(' ');`
            // This implies `data.lines` in WLK event is the FULL stable transcript or just new ones?
            // Re-reading app.js:
            // `if (data.lines && data.lines.length > 0) { currentSessionLines = data.lines; }`
            // It OVERWRITES `currentSessionLines`. So `data.lines` must be the FULL ACCUMULATED stable text.
            
            // So for Native API, we need to accumulate final transcripts manually.
            if (!this.nativeAccumulatedLines) this.nativeAccumulatedLines = [];
            this.nativeAccumulatedLines.push(...lines);

            const payload = {
                lines: this.nativeAccumulatedLines,
                buffer_transcription: interim_transcript
            };
            
            this.emit('transcription', payload);
        };
        
        this.nativeAccumulatedLines = [];
        this.emit('status', 'connected'); // Native is "connected" immediately
        return Promise.resolve();
    }

    handleMessage(event, configResolve) {
        try {
            const data = JSON.parse(event.data);

            if (data.type === 'config') {
                this.serverUseAudioWorklet = !!data.useAudioWorklet;
                if (configResolve) configResolve();
                this.emit('status', 'ready');
                return;
            }

            if (data.type === 'ready_to_stop') {
                this.waitingForStop = false;
                this.emit('status', 'stopped');
                this.disconnect(); // Close connection after server acknowledges stop
                return;
            }

            // Standard transcription payload
            this.emit('transcription', data);

        } catch (e) {
            console.error("Failed to parse message", e);
        }
    }

    async startRecording() {
        // Reset chunks for recording
        this.recordedChunks = [];

        if (this.engineType === 'native') {
            try {
                // We also need to record audio for playback (History), 
                // even though Native Speech API doesn't need the stream.
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                this.startStorageRecorder(stream);
                
                this.recognition.start();
            } catch (e) {
                console.error("Native recording start failed", e);
                this.emit('error', "Could not start native recognition.");
            }
            return;
        }

        // --- Whisper WebSocket Logic ---
        if (!this.websocket || this.websocket.readyState !== WebSocket.OPEN) {
            throw new Error("WebSocket not connected");
        }

        // Wait for server config (audio format)
        await this.configReady;

        try {
            const constraints = {
                audio: this.selectedMicrophoneId 
                    ? { deviceId: { exact: this.selectedMicrophoneId } }
                    : true
            };

            this.mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
            
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.microphoneSource = this.audioContext.createMediaStreamSource(this.mediaStream);

            if (this.serverUseAudioWorklet) {
                // Use AudioWorklet (PCM)
                if (!this.audioContext.audioWorklet) {
                    throw new Error("AudioWorklet not supported");
                }

                // Load worklet from local path
                await this.audioContext.audioWorklet.addModule('pcm_worklet.js');
                
                this.workletNode = new AudioWorkletNode(this.audioContext, 'pcm-forwarder', {
                    numberOfInputs: 1,
                    numberOfOutputs: 0,
                    channelCount: 1
                });

                this.microphoneSource.connect(this.workletNode);

                // Initialize Worker for resampling/buffering
                this.recorderWorker = new Worker('recorder_worker.js');
                this.recorderWorker.postMessage({
                    command: 'init',
                    config: { sampleRate: this.audioContext.sampleRate }
                });

                // Worker -> WebSocket
                this.recorderWorker.onmessage = (e) => {
                    if (this.websocket && this.websocket.readyState === WebSocket.OPEN) {
                        this.websocket.send(e.data.buffer);
                    }
                };

                // Worklet -> Worker
                this.workletNode.port.onmessage = (e) => {
                    const data = e.data;
                    const ab = data instanceof ArrayBuffer ? data : data.buffer;
                    this.recorderWorker.postMessage({ command: 'record', buffer: ab }, [ab]);
                };

                // Parallel MediaRecorder for Playback/Storage (blob capture)
                this.startStorageRecorder(this.mediaStream);

            } else {
                // Fallback: MediaRecorder (WebM) - used for both stream and storage
                console.warn("Server requested MediaRecorder (WebM). Latency might be higher.");
                
                const options = { mimeType: 'audio/webm' };
                if (!MediaRecorder.isTypeSupported(options.mimeType)) {
                     delete options.mimeType;
                }
                
                const recorder = new MediaRecorder(this.mediaStream, options);
                recorder.ondataavailable = (e) => {
                    if (e.data.size > 0) {
                        this.recordedChunks.push(e.data); // Save for storage
                        if (this.websocket && this.websocket.readyState === WebSocket.OPEN) {
                            this.websocket.send(e.data);
                        }
                    }
                };
                recorder.start(100); // 100ms chunks
                this.recorder = recorder;
            }

            this.isRecording = true;
            this.emit('status', 'recording');

        } catch (error) {
            console.error("Start recording failed:", error);
            this.emit('error', "Could not start microphone.");
            this.disconnect();
            throw error;
        }
    }

    startStorageRecorder(stream) {
        try {
            this.storageRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
            this.storageRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) this.recordedChunks.push(e.data);
            };
            this.storageRecorder.start();
        } catch (e) {
            console.warn("Storage recorder failed", e);
        }
    }

    async stopRecording() {
        if (!this.isRecording) return;

        this.isRecording = false;
        this.waitingForStop = true;
        this.emit('status', 'processing'); // Waiting for final result

        // Stop Storage Recorder if active
        if (this.storageRecorder && this.storageRecorder.state !== 'inactive') {
            this.storageRecorder.stop();
        }

        if (this.engineType === 'native') {
            if (this.recognition) this.recognition.stop();
            // Stop media stream for storage recorder
            if (this.storageRecorder && this.storageRecorder.stream) {
                this.storageRecorder.stream.getTracks().forEach(t => t.stop());
            }
            // Emit stopped immediately since native doesn't need post-processing
            this.emit('status', 'stopped');
            return;
        }

        // Send empty blob to signal EOS to WhisperLiveKit
        if (this.websocket && this.websocket.readyState === WebSocket.OPEN) {
            this.websocket.send(new Blob([], { type: 'audio/webm' }));
        }

        // Cleanup audio resources immediately
        this.cleanupAudioResources();
    }

    getRecordedBlob() {
        return new Blob(this.recordedChunks, { type: 'audio/webm' });
    }

    cleanupAudioResources() {
        if (this.mediaStream) {
            this.mediaStream.getTracks().forEach(track => track.stop());
            this.mediaStream = null;
        }
        if (this.microphoneSource) {
            this.microphoneSource.disconnect();
            this.microphoneSource = null;
        }
        if (this.workletNode) {
            this.workletNode.disconnect();
            this.workletNode = null;
        }
        if (this.recorderWorker) {
            this.recorderWorker.terminate();
            this.recorderWorker = null;
        }
        if (this.recorder) { // If using MediaRecorder fallback
            this.recorder.stop();
            this.recorder = null;
        }
        if (this.audioContext) {
            this.audioContext.close();
            this.audioContext = null;
        }
        this.storageRecorder = null;
    }

    disconnect() {
        this.cleanupAudioResources();
        if (this.websocket) {
            this.websocket.close();
            this.websocket = null;
        }
        this.isRecording = false;
        this.waitingForStop = false;
    }

    cleanup() {
        this.cleanupAudioResources();
    }
}
