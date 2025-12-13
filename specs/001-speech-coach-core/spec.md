# Feature Specification: SpeechCoach Core MVP

**Feature Branch**: `001-speech-coach-core`  
**Created**: 2025-12-13  
**Status**: Draft  
**Input**: User description: "Initial SpeechCoach Core MVP"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Real-Time Practice Session (Priority: P1)

As a user, I want to paste my speech text and practice reading it aloud while seeing my progress tracked in real-time, so that I can rehearse without losing my place.

**Why this priority**: This is the core value proposition. Without real-time alignment and progress tracking, the application serves no purpose.

**Independent Test**: Can be tested by pasting text, connecting to the local backend, speaking, and verifying that the text highlights green in sync with speech.

**Acceptance Scenarios**:

1. **Given** the user is on the Practice tab with reference text loaded, **When** they click "Connect" and "Start", **Then** the microphone activates and the system indicates it is listening.
2. **Given** an active session, **When** the user speaks words matching the reference text, **Then** the corresponding words in the reference text turn green in real-time.
3. **Given** an active session, **When** the user skips a word or phrases, **Then** the alignment eventually catches up to the current position without clearing previous progress (monotonicity).
4. **Given** an active session, **When** the user clicks "Stop", **Then** the recording ends and the session is saved locally.

---

### User Story 2 - Session History and Playback (Priority: P2)

As a user, I want to review my past practice sessions and listen to the recordings, so that I can evaluate my performance over time.

**Why this priority**: Provides the "Coach" aspect by allowing self-reflection and tracking improvement.

**Independent Test**: Can be tested by completing a P1 session, navigating to History, and playing back the newly created session entry.

**Acceptance Scenarios**:

1. **Given** completed sessions exist, **When** the user opens the History tab, **Then** a list of sessions appears sorted by date (newest first).
2. **Given** the session list, **When** the user selects a session, **Then** the detail view shows the full reference text with the final coverage highlighted.
3. **Given** a session detail view, **When** the user clicks "Play", **Then** the audio recording of that session plays back.
4. **Given** audio is playing, **When** the user clicks "Pause" or seeks, **Then** the playback responds immediately.

---

### User Story 3 - Configuration and Settings (Priority: P3)

As a user, I want to configure my microphone, theme, and privacy settings, so that the environment suits my preferences and hardware.

**Why this priority**: Essential for usability across different environments and accessibility (dark mode, text size), but P1/P2 defaults can work for MVP.

**Independent Test**: Can be tested by changing a setting (e.g., Theme or Mic) and verifying the change persists and affects the application state.

**Acceptance Scenarios**:

1. **Given** the Settings tab, **When** the user toggles "Dark Mode", **Then** the application UI immediately switches to the dark color scheme.
2. **Given** the Settings tab, **When** the user selects a different microphone, **Then** the next practice session uses that input device.
3. **Given** the Settings tab, **When** the user disables "Session Persistence", **Then** new sessions are not saved to History.
4. **Given** modified settings, **When** the user reloads the page, **Then** the settings are remembered (persisted in localStorage).

---

### Edge Cases

- **ASR Failure**: What happens when the WebSocket connection drops? (System must attempt reconnect or notify user; recording should save).
- **Silence/Noise**: How does alignment handle long pauses or background noise? (Cursor should not move; no regression).
- **Empty/Short Text**: What happens if reference text is empty? (Start button disabled or immediate completion).
- **Storage Limits**: What happens when IndexedDB is full? (Oldest sessions should be purged or user warned).
- **Permissions Denied**: What happens if mic permission is blocked? (Clear error message and disabled controls).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow users to input and edit a single continuous reference text.
- **FR-002**: System MUST capture audio from the user's selected microphone via the browser.
- **FR-003**: System MUST stream audio to a local WhisperLiveKit backend via WebSocket.
- **FR-004**: System MUST display real-time speech recognition results from the backend.
- **FR-005**: System MUST align recognized speech to the reference text using an online, monotonic alignment algorithm.
- **FR-006**: System MUST visually highlight "covered" text in the reference panel (e.g., turning grey text to green).
- **FR-007**: System MUST strictly enforce monotonic progress (never un-highlight already covered text).
- **FR-008**: System MUST persist session data (text, coverage, timestamp, duration) locally using IndexedDB/localStorage.
- **FR-009**: System MUST record the session audio as a Blob and store it locally associated with the session.
- **FR-010**: System MUST provide a History view listing all saved sessions with summary metrics.
- **FR-011**: System MUST allow playback of session audio from the History view.
- **FR-012**: System MUST allow configuration of WebSocket URL, Recognition Language, and UI Theme.

### Key Entities

- **Session**: Represents a single practice attempt. Contains start/end time, reference text snapshot, final coverage index, and link to audio blob.
- **ReferenceText**: The target text for a session. Mapped to a sequence of tokens for alignment.
- **Recording**: The raw audio Blob captured during a session.
- **Settings**: User preferences (Mic ID, Theme, Backend URL) stored in localStorage.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: **Latency**: Visual feedback (highlighting) appears within 500ms of the user speaking the word (assuming standard backend latency).
- **SC-002**: **Monotonicity**: 100% of sessions strictly maintain forward progress; no "jitter" where text un-highlights.
- **SC-003**: **Retention**: System successfully stores and retrieves the last 10 practice sessions including audio on a standard desktop browser.
- **SC-004**: **Resilience**: System recovers from a temporary (5s) WebSocket disconnect without losing the current session state.