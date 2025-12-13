# Quickstart: SpeechCoach Core MVP

**Feature Branch**: `001-speech-coach-core`

## Prerequisites

- Python 3.9+
- Modern Web Browser (Chrome/Safari recommended)
- Microphone

## Setup & Run

### 1. Start the Backend (WhisperLiveKit)

In terminal window 1:

```bash
# Install dependencies (if not already installed)
pip install .

# Run the server
whisperlivekit-server --port 8000
```

### 2. Start the Frontend (SpeechCoach)

In terminal window 2:

```bash
# Run a simple HTTP server from the repository root
python -m http.server 8080
```

### 3. Access the App

Open your browser to: [http://localhost:8080/speechcoach/index.html](http://localhost:8080/speechcoach/index.html)

## Usage

1. **Connect**: Click the "Connect" button to establish WebSocket connection to the backend.
2. **Input Text**: Paste your reference text into the text area.
3. **Start**: Click "Start" and grant microphone permissions.
4. **Speak**: Read the text aloud. The text should highlight green as you proceed.
5. **Stop**: Click "Stop" to finish the session and save it to History.
