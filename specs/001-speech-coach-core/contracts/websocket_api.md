# WebSocket API Contract

**Service**: WhisperLiveKit ASR Server
**URL**: `ws://localhost:8000/asr` (Default)

## Protocol

### Client -> Server

1. **Audio Data**: Binary frames (PCM or WebM).
   - If using AudioWorklet: Float32Array buffer (PCM).
   - If using MediaRecorder: Blob (audio/webm).

### Server -> Client

The server sends JSON messages.

#### 1. Config Message
Sent immediately upon connection.

```json
{
  "type": "config",
  "useAudioWorklet": boolean
}
```

#### 2. Transcription Update
Sent periodically during speech.

```json
{
  "type": "results", 
  "lines": [
    {
      "speaker": number, // 0=diarizing, -2=silence, >0=speaker_id
      "text": "string",
      "start": number,
      "end": number,
      "detected_language": "string"
    }
  ],
  "buffer_transcription": "string", // Partial current line
  "buffer_diarization": "string",
  "remaining_time_transcription": number,
  "status": "active_transcription" | "no_audio_detected"
}
```

#### 3. Ready to Stop
Sent after client sends empty audio blob to signal end of stream.

```json
{
  "type": "ready_to_stop"
}
```
