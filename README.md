# SpeechCoach

A real-time speech practice application that tracks your reading progress against a reference text.

## Features

*   **Real-time Alignment**: Paste your text and see it highlight as you speak.
*   **Privacy-First**: Audio is processed locally (using WhisperLiveKit backend).
*   **History**: Review past sessions and listen to your recordings.
*   **Customizable**: Choose your microphone, theme (Light/Dark), and recognition language.

## Getting Started

### Prerequisites

*   Python 3.9+
*   Node.js (optional, for development tooling)

### Installation

1.  **Clone the repository** (if you haven't already).
2.  **Install Backend Dependencies**:
    ```bash
    pip install -e .
    ```
    *(Note: This installs `whisperlivekit` and its dependencies)*

### Running the Application

1.  **Start the Backend Server**:
    ```bash
    python3 -m whisperlivekit.basic_server
    ```
    This starts the WebSocket server on `ws://localhost:9090`.

2.  **Serve the Frontend**:
    In a separate terminal, serve the project directory:
    ```bash
    python3 -m http.server 8000
    ```

3.  **Open in Browser**:
    Navigate to [http://localhost:8000/speechcoach/index.html](http://localhost:8000/speechcoach/index.html)

## Usage Guide

1.  **Practice**:
    *   Go to the "Practice" tab.
    *   Paste your speech text into the "Reference Text" box.
    *   Click "Start Practice".
    *   Read aloud! The text will turn green as you cover it.
    *   Click "Stop" when finished.

2.  **History**:
    *   Go to the "History" tab to see your past sessions.
    *   Click a session to view details and play back the audio.

3.  **Settings**:
    *   Configure your Microphone, Theme, or recognition Language in the "Settings" tab.

## Troubleshooting

*   **"WebSocket connection failed"**: Ensure the backend server is running (`python3 -m whisperlivekit.basic_server`).
*   **"Microphone access denied"**: Check your browser permissions. Note that some browsers block mic access on `0.0.0.0`; use `localhost` instead.

## License

MIT

---

## WhisperLiveKit Info

(This project uses WhisperLiveKit as its backend. See original documentation below)

[Original README Content Omitted for Brevity - See previous versions if needed]