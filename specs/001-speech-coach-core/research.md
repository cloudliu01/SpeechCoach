# Research: SpeechCoach Core MVP

**Feature Branch**: `001-speech-coach-core`
**Date**: 2025-12-13

## Decisions

### 1. Architecture: Decoupled Frontend
- **Decision**: Build SpeechCoach as a standalone static web application served via a simple HTTP server, connecting to the unmodified `whisperlivekit-server` via WebSocket.
- **Rationale**:
  - The requirement specifies "The backend is treated as a black box and not modified".
  - `whisperlivekit-server` does not serve arbitrary static files by default (only an inlined demo page).
  - Enables independent development and testing of the frontend.
  - Matches the "Local-First" and "Minimalism" constitution principles.
- **Alternatives Considered**:
  - *Modifying `basic_server.py`*: Rejected due to "black box" constraint.
  - *Inlining everything into one HTML file*: Possible, but harder to maintain and breaks separation of concerns for a complex app.

### 2. Audio Capture Strategy
- **Decision**: Port the `AudioWorklet` and `MediaRecorder` logic from `whisperlivekit/web/live_transcription.js` into a clean `AudioController` class.
- **Rationale**:
  - Reusing the demo logic ensures compatibility with the backend's expected audio format (PCM/WebM).
  - Refactoring into a class improves code organization over the existing global-scope script.

### 3. Alignment Algorithm
- **Decision**: Implement the "Online Windowed Banded Edit Distance" in JavaScript.
- **Rationale**:
  - As specified in the input text.
  - Necessary for handling streaming, partial results, and ensuring monotonicity.
  - Lightweight enough for the main thread or a Web Worker.

### 4. Storage Strategy
- **Decision**:
  - `localStorage`: Settings, Session Index (lightweight metadata).
  - `IndexedDB`: Full session data (Reference Text snapshot) and Audio Blobs.
- **Rationale**:
  - `localStorage` has size limits (usually 5MB) insufficient for audio or many long texts.
  - `IndexedDB` is standard for large binary data in browsers.
  - No external database required (Local-First).

## Technical Context Resolved

- **Language**: Python 3.9+ (Backend), ES6+ JavaScript (Frontend).
- **Backend**: WhisperLiveKit (v0.2.17+).
- **Frontend Stack**: Vanilla JS, CSS variables for theming, no build step (direct ES modules if needed, or simple script tags).
- **Server**: `python -m http.server` for frontend, `whisperlivekit-server` for backend.
