# Data Model: SpeechCoach Core MVP

**Feature Branch**: `001-speech-coach-core`

## Storage Schema

### `localStorage`

Used for lightweight settings and persistent UI state.

| Key | Type | Description |
|---|---|---|
| `speechcoach_settings` | JSON Object | User preferences |
| `speechcoach_session_index` | JSON Array | List of session metadata (lightweight) |

#### `speechcoach_settings`

```json
{
  "theme": "light" | "dark" | "system",
  "microphoneId": "string (deviceId)",
  "websocketUrl": "ws://localhost:9090/asr",
  "language": "en" | "zh" | "auto"
}
```

### `IndexedDB`

Database Name: `speechcoach_db`
Version: `1`

#### Store: `sessions`

Used for storing full session details including reference text and audio.

| Field | Type | Description |
|---|---|---|
| `id` | string (UUID) | Primary Key |
| `timestamp` | number (Date.now()) | Start time of session |
| `duration` | number (seconds) | Duration of practice |
| `referenceText` | string | Full text used for practice |
| `referenceTokens` | Array<Token> | Tokenized representation of text |
| `coverage` | Array<number> | Array of indices of covered tokens |
| `audioBlob` | Blob | Recorded audio file (audio/webm) |
| `metrics` | Object | Summary stats (e.g., coverage %) |

**Token Structure**:
```json
{
  "text": "Hello",
  "index": 0,
  "startOffset": 0,
  "endOffset": 5
}
```

## Entities

### Session
- **Purpose**: Represents a completed practice run.
- **Lifecycle**: Created on "Start", updated during stream, finalized on "Stop".
- **Validation**: Must have non-empty `referenceText`.

### Settings
- **Purpose**: Global application configuration.
- **Defaults**:
  - Theme: System
  - WebSocket: `ws://localhost:9090`
  - Language: `auto`
