<!--
SYNC IMPACT REPORT
Version: 0.0.0 -> 1.0.0
- Status: Initial Ratification
- Modified Principles: N/A (New Constitution)
- Added Sections: Purpose, Core Vision, Guiding Principles, Non-Goals, Target Users, Experience Definition, Long-Term Direction, Governance
- Removed Sections: Template Placeholders
- Templates to Check: plan-template.md, spec-template.md, tasks-template.md
-->

# SpeechCoach – Product Constitution

## 1. Purpose

SpeechCoach is a **real-time speech and reading practice tool** designed to help users rehearse speeches, presentations, or reading passages by **speaking aloud while the system tracks progress directly against the original text**.

The product emphasizes *clarity, immediacy, and trust*: users should always understand what they have read, what remains, and how closely their speech follows the reference text.

---

## 2. Core Vision

SpeechCoach exists to solve one core problem:

> “When I practice speaking, I want to know—live—where I am in my script.”

To achieve this, SpeechCoach provides:

- A **single, continuous reference text** (not sentence-by-sentence drills).
- **Live speech recognition** displayed exactly as spoken.
- **Progressive visual alignment** that turns the reference text from grey to green as the user reads.
- A **local-first**, privacy-respecting workflow.

---

## 3. Guiding Principles

### 3.1 Reference-First Design

The original text is the source of truth.

- Progress is always measured **against the reference**, not the transcription.
- The UI never replaces the reference with recognized text.

### 3.2 Real-Time Feedback Without Judgment

SpeechCoach provides **progress indication**, not grading.

- No scores, penalties, or “mistakes”.
- Minor recognition errors should not block visible progress.

### 3.3 Monotonic Progress

Progress only moves forward.

- Once part of the reference text is marked as “covered,” it never reverts.
- This avoids visual jitter and builds user confidence.

### 3.4 Local-First & Privacy by Default

- Speech recognition runs locally via WhisperLiveKit.
- Sessions, recordings, and settings are stored locally in the browser.
- No cloud accounts, uploads, or analytics are required.

### 3.5 Minimalism Over Frameworks

- Use the **same frontend technology model as WhisperLiveKit**:
  - Single HTML page
  - Vanilla JavaScript
  - WebSocket streaming
- Avoid heavy frontend frameworks unless strictly necessary.

---

## 4. Explicit Non-Goals

SpeechCoach intentionally does **not** attempt to be:

- A language exam or scoring system
- A pronunciation grader
- A cloud-based collaboration platform
- A document editor or presentation builder
- A sentence-by-sentence drill tool

---

## 5. Target Users

- Speakers preparing presentations or talks
- Students practicing reading or recitation
- Language learners focused on fluency rather than accuracy
- Anyone who wants to rehearse long-form text aloud

---

## 6. Experience Definition

A successful SpeechCoach session feels like:

- Calm
- Predictable
- Transparent
- Encouraging

At any moment, the user should be able to answer:

- “What part have I already read?”
- “What am I currently reading?”
- “How far along am I overall?”

---

## 7. Long-Term Direction (Non-Binding)

Potential future extensions (not required for initial versions):

- Export annotated scripts
- Timeline-based playback visualization
- External display / teleprompter mode
- Desktop packaging (Electron / Tauri)

These must **never compromise** the core principles above.

---

## 8. Governance

This constitution serves as the foundational agreement for the SpeechCoach project.

- **Supremacy**: This document supersedes all other technical guidelines or unwritten practices.
- **Amendments**: Changes to these principles require a formal amendment process, including a rationale for the change and a version increment.
- **Compliance**: All feature specifications, pull requests, and architectural decisions must explicitly verify compliance with these principles.

**Version**: 1.0.0 | **Ratified**: 2025-12-13 | **Last Amended**: 2025-12-13