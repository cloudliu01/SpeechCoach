---
description: "Task list template for feature implementation"
---

# Tasks: SpeechCoach Core MVP

**Input**: Design documents from `/specs/001-speech-coach-core/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/
**Tests**: Tests are strictly optional as per Constitution (Minimalism) and spec. Testing is primarily manual acceptance.

**Organization**: Tasks are grouped by user story phases.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize project structure and static file serving.

- [x] T001 Create frontend project structure in `speechcoach/`
- [x] T002 Copy `pcm_worklet.js` and `recorder_worker.js` from `whisperlivekit/web/` to `speechcoach/`
- [x] T003 [P] Create `speechcoach/index.html` with basic layout (Header, Tabs, Content Area)
- [x] T004 [P] Create `speechcoach/style.css` with CSS variables for theming
- [x] T005 [P] Create `speechcoach/app.js` entry point

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core modules required for all user stories (Audio, Storage, Settings).

**⚠️ CRITICAL**: Must complete before User Stories.

- [x] T006 Implement `Settings` class in `speechcoach/settings.js` (wraps localStorage)
- [x] T007 Implement `Storage` class in `speechcoach/storage.js` (wraps IndexedDB for Sessions)
- [x] T007a [Edge Case] Implement storage quota management (purge oldest sessions > 10) in `speechcoach/storage.js`
- [x] T008 Implement `AudioController` class in `speechcoach/audio.js` (ports logic from `whisperlivekit`)
- [x] T009 Implement `AlignmentEngine` class skeleton in `speechcoach/alignment.js`
- [x] T010 [P] Integrate Settings (Theme toggle) into `speechcoach/app.js` and UI

**Checkpoint**: Application loads, Theme works, IndexedDB initializes, Audio permissions requested successfully.

---

## Phase 3: User Story 1 - Real-Time Practice Session (Priority: P1) 🎯 MVP

**Goal**: Users can practice reading text with real-time alignment.

**Independent Test**: Connect to backend, speak, see green highlight progress on reference text.

### Implementation for User Story 1

- [x] T011 [US1] Update `speechcoach/index.html` with Reference Text Panel, Control Panel, and Live Transcript Panel
- [x] T012 [US1] Implement text tokenization logic in `speechcoach/app.js` (Text -> Spans)
- [x] T013 [US1] Implement `AlignmentEngine.computeAlignment()` in `speechcoach/alignment.js` (Edit Distance logic)
- [x] T014 [US1] Connect `AudioController` WebSocket events to `AlignmentEngine` updates
- [x] T015 [US1] Implement visual highlighting logic (update Span classes) in `speechcoach/app.js`
- [x] T032 [US1] Implement Live Transcript rendering logic (partial/final results) in `speechcoach/app.js`
- [x] T016 [US1] Implement "Stop" workflow: Save Session to IndexedDB via `Storage` class
- [x] T017 [US1] Add error handling: connection status updates and auto-reconnect logic in `speechcoach/app.js`

**Checkpoint**: Full "Practice" loop works (Start -> Speak -> Highlight -> Stop -> Save).

---

## Phase 4: User Story 2 - Session History and Playback (Priority: P2)

**Goal**: Review past sessions and audio.

**Independent Test**: Open History tab, see sessions, click one, play audio.

### Implementation for User Story 2

- [x] T018 [US2] Update `speechcoach/index.html` with History Tab UI (List + Detail View)
- [x] T019 [US2] Implement "Load Session List" in `speechcoach/app.js` fetching from `Storage`
- [x] T020 [US2] Implement "Load Session Detail" (render text + highlight state)
- [x] T021 [US2] Implement Audio Playback controls in Detail View (using Blob from IndexedDB)
- [x] T022 [US2] [P] Implement Session deletion (optional but good for testing)

**Checkpoint**: History tab functional, audio plays back.

---

## Phase 5: User Story 3 - Configuration and Settings (Priority: P3)

**Goal**: Advanced configuration (Microphone selection, WebSocket URL).

**Independent Test**: Change Mic, start session, verify correct device used.

### Implementation for User Story 3

- [x] T023 [US3] Update `speechcoach/index.html` Settings Tab with Mic Select, URL Input, and Language Select
- [x] T024 [US3] Implement Microphone enumeration in `AudioController`
- [x] T025 [US3] Bind UI inputs to `Settings` class updates
- [x] T026 [US3] Ensure `AudioController` respects selected Microphone ID on next "Start"
- [x] T027 [US3] Ensure WebSocket connection uses URL from Settings
- [x] T027a [US3] Ensure WebSocket connection handshake includes selected Language

**Checkpoint**: All settings persist and affect application behavior.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Stability, UI refinement, and documentation.

- [x] T028 [P] Add visual feedback for "Listening" / "Processing" states
- [x] T029 Refine `AlignmentEngine` parameters for better latency/accuracy balance
- [x] T030 Add simple "How to Use" text or tooltip in UI
- [x] T031 Update `README.md` with usage instructions

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Immediate.
- **Foundational (Phase 2)**: Depends on Setup. Blocks all User Stories.
- **User Stories (Phase 3+)**:
  - US1 (P1) depends on Foundational.
  - US2 (P2) depends on US1 (needs saved sessions).
  - US3 (P3) depends on Foundational (can run parallel to US1/US2 if UI is ready).

### User Story Dependencies

- **US1 (P1)**: Core feature. Must be first.
- **US2 (P2)**: Needs data generated by US1.
- **US3 (P3)**: Mostly independent, but best done after core logic is stable.

### Parallel Opportunities

- T003 (HTML) and T004 (CSS) can run in parallel.
- T011 (UI) and T013 (Algorithm) can run in parallel (if interfaces defined).
- T018 (History UI) and T023 (Settings UI) can run in parallel.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Setup & Foundation.
2. Implement US1 (Practice Mode).
3. **VALIDATE**: Can I practice a speech and see it green?
4. If yes, proceed to History (US2).

### Incremental Delivery

1. **v0.1**: Setup + Foundation + Basic UI (No alignment, just echo).
2. **v0.2**: US1 (Alignment working).
3. **v0.3**: US2 (History).
4. **v1.0**: US3 + Polish.
