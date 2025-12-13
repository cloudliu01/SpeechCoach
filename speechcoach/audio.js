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

    async connect(websocketUrl, language = 'auto') {
        return new Promise((resolve, reject) => {
            try {
                // T027a: Include language in query params if supported, or just send after connect.
                // WhisperLiveKit mostly expects config via JSON message or initial handshake?
                // Looking at live_transcription.js, it just connects to /asr. 
                // Config is usually sent by server or negotiated?
                // live_transcription.js receives 'config' message from server.
                // It doesn't seem to send config on connect in the vanilla client.
                // However, T027a says "handshake includes selected Language".
                // I will add it as query param ?lang=xx if standard, or just rely on server defaults for now
                // and maybe send a config message if the protocol supports it.
                // Since the spec says "Ensure WebSocket connection handshake includes selected Language",
                // I'll append it to the URL query string: `?language=${language}`.
                
                const url = new URL(websocketUrl);
                if (language && language !== 'auto') {
                    url.searchParams.append('language', language);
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
            // Map WhisperLiveKit format to our internal format if needed, or pass raw
            // Structure: { lines: [...], buffer_transcription: "...", ... }
            this.emit('transcription', data);

        } catch (e) {
            console.error("Failed to parse message", e);
        }
    }

    async startRecording() {
        if (!this.websocket || this.websocket.readyState !== WebSocket.OPEN) {
            throw new Error("WebSocket not connected");
        }

        // Reset chunks for recording
        this.recordedChunks = [];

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
                    // Capture for playback
                    if (e.data.buffer) {
                         // PCM data. To play back, we'd need to encode to WAV or similar.
                         // For MVP simplicity, this is tricky because we receive raw PCM
                         // but standard HTML audio elements prefer Blob (WebM/WAV).
                         // We might need a separate MediaRecorder just for client-side storage
                         // even if we send PCM to server.
                    }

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
                // This ensures we have a playable file for history, independent of PCM streaming.
                try {
                    this.storageRecorder = new MediaRecorder(this.mediaStream, { mimeType: 'audio/webm' });
                    this.storageRecorder.ondataavailable = (e) => {
                        if (e.data.size > 0) this.recordedChunks.push(e.data);
                    };
                    this.storageRecorder.start();
                } catch (e) {
                    console.warn("Parallel storage recorder failed", e);
                }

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

    async stopRecording() {
        if (!this.isRecording) return;

        this.isRecording = false;
        this.waitingForStop = true;
        this.emit('status', 'processing'); // Waiting for final result

        // Stop Storage Recorder if active
        if (this.storageRecorder && this.storageRecorder.state !== 'inactive') {
            this.storageRecorder.stop();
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
