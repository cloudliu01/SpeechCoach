# Implementation Plan: [FEATURE]

**Branch**: `[###-feature-name]` | **Date**: [DATE] | **Spec**: [link]
**Input**: Feature specification from `/specs/[###-feature-name]/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Implement the core MVP of SpeechCoach, a real-time speech practice application. The system will feature a "Reference-First" interface where the user's speech is aligned in real-time to a provided text. Technical approach involves a decoupled vanilla JavaScript frontend (`speechcoach/`) communicating with the existing WhisperLiveKit backend via WebSocket. State management will use `IndexedDB` for sessions and `localStorage` for settings. The core alignment logic will use an online windowed banded edit distance algorithm running in the browser.

## Technical Context

**Language/Version**: Python 3.9+ (Backend), HTML5/ES6+ JavaScript (Frontend)
**Primary Dependencies**: WhisperLiveKit (Backend), None (Frontend)
**Storage**: IndexedDB (Audio/Sessions), localStorage (Settings)
**Testing**: Manual Acceptance Tests (Frontend), optional Playwright (future)
**Target Platform**: Desktop browsers on macOS (Chrome/Safari/Firefox)
**Project Type**: Web application (Decoupled Frontend + API Backend)
**Performance Goals**: <500ms visual latency for alignment
**Constraints**: Local-first, no external cloud, "Black Box" backend
**Scale/Scope**: Single user, local storage only

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **Reference-First**: UI designed around reference text. (Pass)
- **Real-Time**: Using WhisperLiveKit streaming. (Pass)
- **Monotonic**: Algorithm enforced in frontend. (Pass)
- **Local-First**: IndexedDB/localStorage, local ASR. (Pass)
- **Minimalism**: Vanilla JS, no build tools. (Pass)

## Project Structure

### Documentation (this feature)

```text
specs/001-speech-coach-core/
├── plan.md              # This file
├── research.md          # Architecture decisions
├── data-model.md        # Session/Settings schema
├── quickstart.md        # Run instructions
├── contracts/           # WebSocket API doc
└── tasks.md             # Implementation tasks
```

### Source Code (repository root)

```text
speechcoach/
├── index.html           # Main entry point
├── style.css           # Global styles
├── app.js              # Application logic
├── audio.js            # Audio capture (ported from WLK)
├── alignment.js        # Core alignment algorithm
├── storage.js          # IndexedDB/localStorage wrapper
├── pcm_worklet.js      # Copied from WLK
└── recorder_worker.js  # Copied from WLK

whisperlivekit/         # Existing backend (Unmodified)
```

**Structure Decision**: Create a dedicated `speechcoach/` directory for the frontend application to maintain separation from the library code while keeping the "black box" backend constraint. Frontend will be served via a simple static file server.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| [e.g., 4th project] | [current need] | [why 3 projects insufficient] |
| [e.g., Repository pattern] | [specific problem] | [why direct DB access insufficient] |
