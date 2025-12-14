# SpeechCoach

**A real-time, privacy-first speech practice assistant designed to help you rehearse and master your scripts.**

SpeechCoach is a web application that helps public speakers, students, and language learners practice reading aloud. By pasting your speech text, the app listens to your voice and visually highlights your progress in real-time, allowing you to stay focused on your delivery without losing your place.

Unlike cloud-based tools, SpeechCoach processes your audio locally—giving you the freedom to practice sensitive presentations privately.

## Core Functionality

*   **Reference-First Practice**: Paste any text you need to rehearse. As you speak, the words turn green in real-time, tracking your position instantly.
*   **Local-First & Private**: Powered by **WhisperLiveKit**, all speech recognition happens on your machine. No audio is ever sent to the cloud.
*   **Dual Engine Support**: Choose between the powerful local Whisper model (high accuracy) or your browser’s native speech engine (zero-setup, lower resource usage).
*   **Session History & Playback**: Automatically saves your practice sessions. Replay your recordings with synchronized text highlighting to review your pacing and fluency.

## Key Features

*   **Real-time Visual Alignment**: Immediate visual feedback as you read.
*   **History Review**: Listen back to your sessions with karaoke-style text highlighting.
*   **Customizable**: Supports Light/Dark themes, microphone selection, and multiple languages.
*   **Text Formatting**: Automatically cleans up and formats your pasted text for easier reading.
*   **Flexible Setup**: Run it fully locally with Python or use the browser-only mode for quick tests.

## Intended Audience

*   **Public Speakers**: Rehearse keynote speeches and presentations.
*   **Students**: Practice reading assignments or prepare for oral exams.
*   **Actors**: Memorize lines and work on timing.
*   **Language Learners**: Improve reading fluency and pronunciation by tracking alignment accuracy.

## Getting Started

### Prerequisites

*   Python 3.9+
*   Node.js (optional, for development tooling)

### Installation

1.  **Clone the repository**:
    ```bash
    git clone https://github.com/your-username/speechcoach.git
    cd speechcoach
    ```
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
    *   Click a session to view details and play back the audio with synchronized text.

3.  **Settings**:
    *   **Engine**: Switch between "Whisper (Local Backend)" for privacy/accuracy or "Browser Native" for convenience.
    *   **Microphone**: Select your preferred input device (Whisper mode only).
    *   **Theme**: Toggle between Light, Dark, or System theme.

## License

MIT

---

## Acknowledgements

This project uses [WhisperLiveKit](https://github.com/QuentinFuxa/WhisperLiveKit) as its powerful local speech-to-text backend.
