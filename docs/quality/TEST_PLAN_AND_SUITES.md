<!-- antigravity-doc-sync -->
# 🧪 antigravity-memory-bank — Test Plan & Verification Suites (`docs/quality/TEST_PLAN_AND_SUITES.md`)

> **Index**: [`docs/INDEX.md`](../INDEX.md) · **Bug Records**: [`docs/quality/BUG_FIX_RECORDS.md`](BUG_FIX_RECORDS.md)

## 1. Verification Mandates & Quality Gates
1. **Deterministic Verification Before Completion**: Run `npm test` and `npm run lint:memory` before closing any backlog ticket.
2. **Mandatory Dual-Test Invariant for Every Bug Fix (`BUG-*`)**: Every bug fix MUST include both a dedicated **Unit/Component Non-Regression Test** and an **End-to-End (E2E) Test** verifying the integrated flow.
3. **Strict Live End-to-End Verification Before Closure (Mandate #6)**: Tickets involving OAuth providers or external APIs remain `in_progress` until live server credentials and end-to-end provider HTTP requests pass.

---

## 2. Discovered Automated Test Suites

<!-- ag-section:test-suites:start -->
| Suite File | Verification Tier | Relative Path |
| :--- | :--- | :--- |
| **`contract.spec.ts`** | Hexagonal Contract | `bricks/user-profile/testing/contract.spec.ts` |
| **`cli-e2e.test.mjs`** | End-to-End (E2E) | `tests/cli-e2e.test.mjs` |
<!-- ag-section:test-suites:end -->

---

## 3. Consolidated Project Specifications

<!-- ag-section:legacy-tests:start -->
<!-- harvested-repo-context:start -->
### Harvested Repository & Memory-Bank Context

- **From [`README.md`](../../README.md) (## 🗂️ 6. AI-Native Repository Blueprint & Automatic Root Reorganization (`organize`))**:
  Modern software development with autonomous AI coding agents works best when the repository root is kept strictly limited to entrypoints (`AGENTS.md`, `README.md`, `package.json`, `.gitignore`, and compiler/framework configs), while passive memory, operational backlogs, planning artifacts, and living specifications each live in dedicated, predictable directories.
  Every time you run `init`, `upgrade`, or `organize`, `antigravity-memory-bank` automatically enforces this **Best-Practices AI-Native Repository Structure**—both as a fresh scaffold on a new project and as a non-destructive adapter on an existing codebase:
  ### How It Works on Fresh Installs vs. Existing Projects
  1. **Adaptive Archetype Detection (`detectRepoArchetype`)**:
     Automatically classifies the project into one of 5 archetypes:
     - **`monorepo`** (`apps/*`, `packages/*`, or `workspaces` in `package.json`, e.g., `SnapCal`)
     - **`fullstack-hybrid`** (`src/` + `server/`, e.g., `RemoveBackGround`, `Binaryday`)
     - **`cli-library`** (`bin/` + `lib/`, e.g., `antigravity-memory-bank`)
<!-- harvested-repo-context:end -->

---

<!-- merged-source:docs/video/SUBSTACK_YOUTUBE_VIDEO_SCRIPT.md:start -->
### Consolidated from `docs/video/SUBSTACK_YOUTUBE_VIDEO_SCRIPT.md` (Archived at [`docs/archive/SUBSTACK_YOUTUBE_VIDEO_SCRIPT.md`](../archive/SUBSTACK_YOUTUBE_VIDEO_SCRIPT.md))

# Antigravity Memory Bank — Substack & YouTube Video Production Script & Digital Twin Guide 🎬

> **Format**: `16:9` (1920×1080 / 4K, 30fps) · **Target Runtime**: `~6 min 30 sec` · **Platforms**: Substack Video & YouTube
> **Interactive Studio**: [`docs/video/memory-bank-showcase-studio.html`](memory-bank-showcase-studio.html) (`npm run video:studio`) · **invideo Timeline Script**: [`docs/video/invideo-assemble.sh`](invideo-assemble.sh)

---

## 1. Best Models for Video Creation + Your Digital Twin (`invideo` & Antigravity)

A great technical tutorial separates **two visual layers** so you never get garbled AI text on IDE screens while still delivering broadcast-grade presenter presence:

| Production Layer | Recommended Model / Tool | Why & How to Use It |
| :--- | :--- | :--- |
| **1. Digital Twin Presenter (Face + Voice + Your Background)** | • **Self-Recorded Video (`.mp4`)** *or*<br>• **`seedance_2_5.r2v`** (inside `invideo` plugin)<br>• **HeyGen Avatar IV** + **ElevenLabs Voice Clone** | • **Fastest (100% Authentic)**: Record yourself speaking against your background and load the `.mp4` directly into the Studio's **Digital Twin PiP Dock** (or `invideo` Track V2).<br>• **AI Digital Twin via `seedance_2_5.r2v`**: Pass 3–6 high-res reference frames of yourself (`>=1024px`, front + left/right 3/4 views, face filling 30–50% of frame) as `@Image1..@Image3` or `@Video1`, put spoken dialogue in double quotes (`"<12 words>"`) for lip-sync, and close with `Preserve: presenter identity, background, and framing`. |
| **2. Crisp 4K IDE, Kanban Drag-and-Drop, Terminal & Test Results (90% of Screen Time)** | • **Programmatic HTML5 Broadcast Studio (`memory-bank-showcase-studio.html`)** → **`invideo` Timeline** (`/hyperframes-to-invideo`) | Diffusion video models hallucinate code and UI text. Our HTML5 Broadcast Studio renders **100% real, razor-sharp DOM animations** (real 4-column Kanban drag-and-drop `TO DO` → `READY` → `IN PROGRESS` → `DONE`, real `implementation_plan.md` test plans, and real `walkthrough.md` test outputs) and exports directly to `.webm`/`.mp4` for `invideo` Track V1. |
| **3. Voice-Over, Tactile UI SFX & Music** | • **ElevenLabs TTS** (`invideo` voiceover)<br>• **`elevenlabs_sfx`** (click, whoosh, chime, impact — 1 frame early)<br>• **ElevenLabs Music** (instrumental, ducked under speech) | Generate voiceover first (`invideo gen run`), read its exact duration (`invideo media metadata`), then lock scene cuts and music ducking to the voice. |
| **4. Diagrams, Title Stills & Vector Icons** | • **`gpt-image` (`reasoning_effort: high`)** (verbatim UI/text diagrams)<br>• **`nanobanana_pro`** (photoreal B-roll)<br>• **`recraft_v41.*`** (editable vectors) | Quote exact on-screen text and add `"Render verbatim. No extra words."` |

### 🎥 How to Record Your 2-Minute Digital Twin Seed Video (With Your Background)
1. **Framing & Background**: Sit chest-up in front of your real desk/studio background (`16:9`, 1080p/4K, 30fps). Keep your face occupying **30%–50% of the frame** with soft front lighting and a clean background separation.
2. **Delivery**: Speak naturally as if explaining to one senior engineer friend (calm, brisk, conversational — never an excited announcer). Pause 1 second between acts so `invideo` can cut cleanly.
3. **Reference Frames (If Using `seedance_2_5.r2v`)**: Export 3–6 still frames (front, slight left 3/4, slight right 3/4; no sunglasses, no filters, no second person) at `>=1024px` on the short edge.

---

## 2. 6-Act Timecoded Teleprompter Script & Visual Choreography

> **invideo Craft Rules Applied**:
> - Open on the product already moving (zero static agenda slide).
> - Never repeat the full narration on screen: voice carries the sentence; screen shows the real UI + 2–3 key highlight words.
> - Cut when an action completes, with tactile UI sound effects landing 1 frame early.

### Act 1 (`0:00 – 0:55`) — Cold Open & One-Command Installation (`init` / `upgrade`)
- **Digital Twin Layout**: **Hero Split-Screen** (Presenter left/right, live terminal moving immediately).
- **On-Screen Visual**: Terminal executes `npx github:johnny-saigon/antigravity-memory-bank init -y --commit` (and `node bin/cli.mjs upgrade -y` inside a git worktree). The **10-Point Mandatory Baseline Ingestion Checklist** lights up `10/10 PASSED`.
- **SFX**: Soft mechanical keystroke burst → crisp chime (`-1f`) on `10/10 Passed`.
- **Teleprompter Voiceover**:
  > "Every time you open a fresh AI coding session, your agent forgets your architecture, burns 150,000 tokens re-reading your repo, and skips your test suite. Watch what happens when you run one command: `npx github:johnny-saigon/antigravity-memory-bank init`. In seconds — with zero IDE restart, even inside a Git worktree — it auto-detects your stack, scrapes your git history, indexes your pre-authenticated MCP servers without leaking a single secret, and passes a 10-point baseline ingestion checklist."

### Act 2 (`0:55 – 2:00`) — The Document Hierarchy (Three-Tier Memory + `docs/INDEX.md` 4 Pillars)
- **Digital Twin Layout**: **Bottom-Right Picture-in-Picture (PiP)** over animated architecture & file-tree explorer.
- **On-Screen Visual**: Zooms through the two-layer Document Hierarchy:
  1. **Three-Tier Memory Bank**:
     - **Tier 1 (`~/.gemini/GEMINI.md`, `< 50 lines`)**: Global developer standards & `≤ 8` tool turns frugality.
     - **Tier 2 (`.agents/rules/*.md`, `trigger: model_decision`)**: On-demand progressive disclosure (`infra.md`, `negative-constraints.md`, `docs-living-specs.md`, `memory-*.md`) — eliminating the *Silent Discard*, *Broken Frontmatter*, and *Token Bloat* traps.
     - **Tier 3 (`AGENTS.md` `< 50 lines` + `memory-bank/*.md` `< 150 lines`)**: Strictly a **Passive Observer** baseline (~8k tokens/turn instead of ~150k).
  2. **Canonical Living Documentation Hierarchy (`docs/INDEX.md` + 4 Pillars)**:
     - `docs/architecture/` (`LOGICAL_ARCHITECTURE.md`, `TECHNICAL_ARCHITECTURE.md`, `SECURITY_AND_COMPLIANCE.md`)
     - `docs/design/` (`DESIGN.md`, `UX_BRIEF.md`, `BRAND_BOOK.md`)
     - `docs/quality/` (`TEST_PLAN_AND_SUITES.md`, `BUG_FIX_RECORDS.md`)
     - `docs/operations/` (`MIGRATION_AND_RELEASE_LOG.md`)
- **Teleprompter Voiceover**:
  > "Most memory setups fail because they dump everything into one giant prompt file. Memory Bank splits context into a strict Document Hierarchy. Tier 1 holds global policies under 50 lines. Tier 2 uses Antigravity's native `model_decision` rules so domain knowledge loads only when needed. Tier 3 keeps every `memory-bank/*.md` file under 150 lines as a passive observer — while deep specs live in `docs/INDEX.md` across four auto-harvested pillars: Architecture, Design, Quality, and Operations. You cut per-turn token burn by 95% without losing a single invariant."

### Act 3 (`2:00 – 3:15`) — Adding Ideas (`0 AI Tokens`) & 4-Column Kanban Drag-and-Drop
- **Digital Twin Layout**: **Bottom-Right PiP** over live 4-Column Kanban (`backlog.html`).
- **On-Screen Visual**:
  - Cursor clicks **`➕ Quick Capture Task`** in `backlog.html` (and shows `npm run backlog add` CLI equivalent) — badge flashes **`0 AI TOKENS`**.
  - Card **`FEAT-135`** appears in **`To-Do / Backlog`** with its live **Save Credits & AGY Model ROI pill**.
  - **Live Drag-and-Drop Choreography**: Cursor grabs the card and drags it smoothly from **`To-Do / Backlog`** → **`Ready (Planned)`** → **`In Progress / QA`**, showing live column counts, per-column Oldest/Newest sort, and the Two-Stage Model Switch banner lighting up on `READY`.
- **SFX**: Subtle card pick-up click → smooth whoosh → tactile drop thud (`-1f`) per column.
- **Teleprompter Voiceover**:
  > "Capturing a feature idea in chat normally wastes 20,000 tokens. Here, you add ideas offline in the Review pane Kanban — or via `npm run backlog add` — for literally zero AI tokens. Watch the four-column workflow: ideas start in **To-Do**, move via drag-and-drop or `/backlog-plan` into **Ready (Planned)**, then slide into **In Progress** when you code, and finally **Done**. Every card automatically calculates your best Quality-to-Credit model routing."

### Act 4 (`3:15 – 4:30`) — Planning (`/backlog-plan`), `implementation_plan.md` & The 4 Project Testing Imperatives
- **Digital Twin Layout**: **Bottom-Right PiP** over split screen of `implementation_plan.md` & `docs/quality/TEST_PLAN_AND_SUITES.md`.
- **On-Screen Visual**:
  - Clicks **`📐 Plan`** (`/backlog-plan`), opening the 4-section **`implementation_plan.md`** (**1. Goal Description**, **2. User Review Required**, **3. Proposed Changes**, **4. Verification Plan**).
  - Zooms into **Section 4: Verification Plan**, highlighting the **4 Non-Negotiable Testing Imperatives** enforced across every project:
    1. **Deterministic Verification Gate**: `npm test`, `tsc --noEmit`, `npm run lint:memory` (`< 150 lines`), and `npm run docs:lint`.
    2. **Mandatory Dual-Test Invariant for Every `BUG-*`**: Both a dedicated **Unit/Component Non-Regression Test** AND an **Integrated E2E Test**, logged in `docs/quality/BUG_FIX_RECORDS.md`.
    3. **Strict Live E2E Verification Before Closure (Mandate #6)**: OAuth & third-party integration tickets stay `in_progress` until live server credentials and real HTTP probes (`curl`) pass.
    4. **Template Byte-Parity & Hexagonal Contract Suites**: `scripts/backlog.mjs` === `templates/scripts/backlog.mjs` + `bricks/user-profile/testing/contract.spec.ts`.
- **Teleprompter Voiceover**:
  > "Before touching a single line of production code, we run `/backlog-plan`. Antigravity drafts a 4-section `implementation_plan.md` and pauses for your review with a blue Proceed button. Look at Section 4 — the Verification Plan. Every project enforces four non-negotiable testing imperatives: deterministic lint and typechecks, a mandatory dual-test invariant requiring both a unit non-regression test and an E2E test for every bug fix, live HTTP verification before closing any OAuth or third-party ticket, and template byte-parity plus hexagonal contract tests."

### Act 5 (`4:30 – 5:30`) — Two-Stage Model Switch & Coding (`/backlog-start`)
- **Digital Twin Layout**: **Bottom-Right PiP** over AGY Model Picker + live `task.md` checklist & code diff.
- **On-Screen Visual**:
  - Card is in **`Ready (Planned)`**. Model picker visibly switches DOWN from **`Gemini 4 Argon (High)`** (Stage A Planning) to **`Gemini 4 Neon (Medium)`** / **`Claude Sonnet 5.5 (Medium)`** (Stage B Execution) — badge flashes **`-55% to -80% CREDITS SAVED`**.
  - Runs `/backlog-start FEAT-135`; `task.md` checkboxes tick green `[x]` in real time within `≤ 8 tool turns`.
- **Teleprompter Voiceover**:
  > "Once the plan is approved and sitting in **Ready**, here is the credit-saving secret: switch your model picker down from a frontier architect like Gemini 4 Argon to a fast workhorse like Gemini 4 Neon or Claude Sonnet 5.5. Because the blueprint is already locked, you save 55 to 80 percent on execution credits while `/backlog-start` implements the exact diff and checks off `task.md` in real time."

### Act 6 (`5:30 – 6:30`) — Post-Coding `walkthrough.md`, Live Test Results Proof & Outro
- **Digital Twin Layout**: Starts **Bottom-Right PiP** on `walkthrough.md` test results, then expands to **Hero Split-Screen** for final call-to-action.
- **On-Screen Visual**:
  - Card moves to **`Completed (Done)`**.
  - Opens **`walkthrough.md`** showing the live green test runner output:
    - `npm run lint:memory` → `✅ 0 violations (<150 lines/file, <=50 lines AGENTS.md)`
    - `npm run docs:lint` → `✅ 10/10 canonical living docs verified`
    - `tests/cli-e2e.test.mjs` → `✅ 16/16 E2E tests passed (including Git Worktree & Video Studio)`
    - `bricks/user-profile/testing/contract.spec.ts` → `✅ 5/5 Hexagonal contract tests passed`
  - Runs `/start` (auto-runs `/clear` & `/compact` pre-flight → `0.0 KB` stale history).
  - End card holds calm with GitHub repo URL (`github.com/johnny-saigon/antigravity-memory-bank`) long enough to read twice.
- **Teleprompter Voiceover**:
  > "When coding finishes, Antigravity moves the ticket to **Done** and generates `walkthrough.md` — complete with live verification proof. Every single E2E test, hexagonal contract test, and memory line-budget check is green before closure. Then one `/start` command compacts and resets the thread for your next ticket. Try Antigravity Memory Bank today — link is right below."

---

## 3. Quick Production Checklist
1. Preview & rehearse in the interactive studio: `npm run video:studio` → open [`memory-bank-showcase-studio.html`](memory-bank-showcase-studio.html).
2. Load your recorded Digital Twin `.mp4` (or click **Live Camera**) inside the studio and click **`⏺ Record & Export (.webm)`**.
3. For full `invideo` multitrack polish (ElevenLabs voiceover, ducked music, tactile SFX, keyframed zooms, or `seedance_2_5.r2v` Digital Twin), run [`docs/video/invideo-assemble.sh`](invideo-assemble.sh).
<!-- merged-source:docs/video/SUBSTACK_YOUTUBE_VIDEO_SCRIPT.md:end -->
<!-- ag-section:legacy-tests:end -->
