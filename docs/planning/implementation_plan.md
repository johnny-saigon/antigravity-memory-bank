# Implementation Plan — `[FEAT-161]` Comprehensive 3-Part Memory Bank User Guide

## 1. Goal Description
Over 60+ sprints (`FEAT-101` → `FEAT-160`), **Antigravity Memory Bank** has evolved into a full-stack agentic engineering operating system combining a **4-Tier Progressive-Disclosure Memory Hierarchy**, a **Zero-Token Decoupled Project Management & Living-Docs Infrastructure**, and **Credit-Frugal AI + NotebookLM (`S1–S5`) Workflows**. Currently, documentation is spread across a large `861`-line `README.md` and four specialized feature reference files (`BACKLOG_GUIDE.md`, `PLANNING_GUIDE.md`, `CREDITS_CHEATSHEET.md`, `BRICK_ARCHITECTURE_GUIDE.md`).

`[FEAT-161]` creates a cohesive, human-first **User Guide** organized into a **Master Index (`docs/USER_GUIDE.md`)** and **three dedicated topic chapters (`docs/user-guide/01..03.md`)** mapped 1-to-1 to your three pillars:

```mermaid
flowchart LR
  UG["📘 docs/USER_GUIDE.md\nMaster Index, Quick-Start & Decision Map"] --> C1["1️⃣ 01-installation-and-setup.md\nAGY Project Setup, 3-Tier Memory,\nWorktrees, Fleet & Non-Intrusiveness"]
  UG --> C2["2️⃣ 02-project-management-infrastructure.md\n0-Token Backlog, Port 4199 Kanban,\n4-Pillar Living Docs, Testing Gates & Bricks"]
  UG --> C3["3️⃣ 03-ai-workflows-and-notebooklm.md\n/start Brain Compression, /backlog-plan,\n19-Model Split Routing & NotebookLM S1–S5"]
```

---

## 2. User Review Required

> [!IMPORTANT]
> - **Modular Master + 3-Chapter Layout (Confirmed)**:
>   - `docs/USER_GUIDE.md` serves as the scannable master handbook index (with a 60-second Quick-Start, Command & Slash-Command Cheat Matrix, and symptom-based troubleshooting router) linking directly into the 3 deep-dive chapters under `docs/user-guide/`.
> - **Fresh-`init` Packaging & `FEAT-156` Non-Intrusiveness Guarantee (Confirmed)**:
>   - All 4 files are mirrored into `templates/docs/` (`23/23` byte-parity pairs verified by `lint-memory.mjs`) and installed automatically on **fresh `npx antigravity-memory-bank init`** projects.
>   - During `upgrade` or `fleet upgrade`, `bin/cli.mjs` checks `!isUpgrade || fsSync.existsSync(gDest)` so **existing fleet repositories never have `docs/USER_GUIDE.md` or `docs/user-guide/*` scaffolded uninvited** (`FEAT-156`).
>   - `scripts/sync-living-docs.mjs` will link `USER_GUIDE.md` inside `docs/INDEX.md` **only when `docs/USER_GUIDE.md` exists on disk**, guaranteeing `0` broken links in existing upgraded repositories' CI (`lint-memory.mjs`).

---

## 3. Proposed Changes

### 3.1 Master Entrypoint & Navigation Hub (`[FEAT-161]`)
- **[NEW]** [docs/USER_GUIDE.md](file:///Users/jbb/Documents/antigravity-memory-bank/docs/USER_GUIDE.md) & **[NEW]** [templates/docs/USER_GUIDE.md](file:///Users/jbb/Documents/antigravity-memory-bank/templates/docs/USER_GUIDE.md)
  - **Contents**:
    1. **Executive Overview & 4-Tier Architecture Diagram**: How Tier 1 (`~/.gemini/GEMINI.md`), Tier 2 (`.agents/rules/*.md`), Tier 3 (`AGENTS.md` + `memory-bank/*.md`), Tier 4 (`NotebookLM` grounded corpus), and `docs/backlog.json` fit together.
    2. **60-Second Daily Developer Loop**: Capture (`0` tokens) → `/start` → `/backlog-plan` (Stage A) → Model Switch Down → `/backlog-start` (Stage B) → `/start` reset.
    3. **Chapter Directory** linking to Parts 1, 2, and 3 + cross-links to deep-reference cheat sheets.
    4. **Unified CLI & Slash-Command Quick Reference Table** (every `npm run ...`, `npx antigravity-memory-bank ...`, and `/...` slash command in one place).

### 3.2 Topic 1 — Installation & Use of the Memory Bank with AGY Projects (`[FEAT-161]`)
- **[NEW]** [docs/user-guide/01-installation-and-setup.md](file:///Users/jbb/Documents/antigravity-memory-bank/docs/user-guide/01-installation-and-setup.md) & **[NEW]** [templates/docs/user-guide/01-installation-and-setup.md](file:///Users/jbb/Documents/antigravity-memory-bank/templates/docs/user-guide/01-installation-and-setup.md)
  - **Contents**:
    1. **Prerequisites & One-Time Antigravity Setup**: Node `>= 18`, disabling the Google One / Antigravity **Overage Toggle**, and global Tier 1 `~/.gemini/GEMINI.md` (`< 50` lines).
    2. **Bootstrapping a New or Existing AGY Project (`init`)**: Interactive vs. headless (`-y --commit`), `--no-organize`, plugin mode (`--as-plugin`), and the **10-Point Baseline Ingestion Checklist**.
    3. **Generated Anatomy & The 3 Native AGY Discovery Traps Solved**:
       - Root `AGENTS.md` (`< 50` lines, `0` `@[...]` inline expansions — defeating the *Token Bloat Trap*).
       - `.agents/rules/*.md` with snake_case `trigger: model_decision` + `.agents/rules.json` (defeating the *Broken Frontmatter* and *Silent Discard* traps).
       - `memory-bank/*.md` (`< 150` lines per file, **Passive Observer Invariant**).
    4. **Zero-Manual-Step Auto-Sync & Pre-Authenticated Integrations**: How `.agents/hooks.json` (`SessionStart`, `PostToolUse`, `Stop`), `.git/hooks/post-commit`, and `memory-bank/integrationsAndCustomizations.md` (`✅ AUTHENTICATED` MCPs, host tokens & masked `.env*` keys) eliminate repetitive credential prompts.
    5. **Upgrading, Linked Git Worktrees & Multi-Repo Fleet Operations**:
       - Single-project `upgrade`, worktree auto-propagation (`listRepoWorktrees`), and `fleet status | upgrade | start`.
       - **Immutable Project Repository Non-Intrusiveness Rule (`FEAT-156`)**: Exact guarantees on what `upgrade` and `fleet upgrade` never touch (custom `AGENTS.md`, `DESIGN_SYSTEM.md`, root files, `docs/archive/`, Git staging index).
    6. **Safe Backup & Clean Deinstallation (`export` & `uninstall`)**: Consolidated Markdown + `.tar.gz` archiving into `memory-backups/` before clean removal.

### 3.3 Topic 2 — Project Management Infrastructure Guide (`[FEAT-161]`)
- **[NEW]** [docs/user-guide/02-project-management-infrastructure.md](file:///Users/jbb/Documents/antigravity-memory-bank/docs/user-guide/02-project-management-infrastructure.md) & **[NEW]** [templates/docs/user-guide/02-project-management-infrastructure.md](file:///Users/jbb/Documents/antigravity-memory-bank/templates/docs/user-guide/02-project-management-infrastructure.md)
  - **Contents**:
    1. **Zero-Token Decoupled Backlog (`docs/backlog.json` & `npm run backlog`)**:
       - Why offline task capture saves `15k–35k` tokens per idea; CLI commands (`list`, `add`, `split`, `children`, `actions`, `advise`, `status`, `start`, `done`, `render`, `serve`) and `/backlog-add`.
       - **Strict Kanban Lifecycle (`TO DO` → `READY` → `IN PROGRESS` → `DONE`)**: Planning locks (`🔒`), `stage-plan`, `awaiting_approval`, `proceed`, Action Items (`waitingOn`: `user` vs. `antigravity`), and residual child tickets (`FEAT-101a`, `FEAT-101b` via `done --residual "A|B"`).
    2. **Interactive Review Pane Kanban (`docs/backlog.html` & Port `4199` Sync Server)**:
       - Drag-and-drop columns, click-to-add TO DO modal, detail drawers, **`📐 Plan`** & **`💻 Code`** model-selector modals dispatching directly into Antigravity's ConversationService, `🔓 Unlock` escape hatch, and zero-CPU (`0.0%`) visibility-aware polling (`FEAT-155`).
    3. **UX/UI `.zip` Attachments & Design-Token Ingestion (`attach` & `unpack`)**: Attaching Stitch/Figma `.zip` archives, PDFs, or mockups into `docs/attachments/<ID>/extracted/`.
    4. **Canonical 4-Pillar Living Documentation Hierarchy (`docs/INDEX.md`)**:
       - Architecture (`LOGICAL`, `TECHNICAL`, `SECURITY_AND_COMPLIANCE`), Design (`DESIGN`, `UX_BRIEF`, `BRAND_BOOK`), Quality (`TEST_PLAN_AND_SUITES`, `BUG_FIX_RECORDS`), and Operations (`MIGRATION_AND_RELEASE_LOG`) + `npm run docs:sync` / `docs:lint` and optional `organize`.
    5. **Behavioral Testing Infrastructure & Non-Negotiable Quality Gates (`.agents/rules/testing-paradigm.md`)**:
       - **Zero "Grep-as-E2E"** (`lint-memory.mjs` `QA-782` detector), Red-First unit/state-machine non-regression tests, **Warm `N → N+1` sequential lifecycle tests**, real native toolchains (`swift test` / `cargo test` / `node --test`), live OAuth/third-party E2E closure guards, and Root Viewport (`html`/`body`) + compiled bundle proof for UI layout fixes.
    6. **Shared Hexagonal Bricks, Trickle-Up Harvesting & GitHub Actions CI**:
       - `npx antigravity-memory-bank brick list|install|upgrade|doctor` (3-tier Headless / Token-Themed / Slot-Overridable UI).
       - Upstream `trickle-up` fix harvesting (`80%` size guard, owner auto-accept vs. external `TO DO` review ticket) and concurrency-serialized `.github/workflows/memory-bank-sync.yml` (`FEAT-159`).

### 3.4 Topic 3 — AI Workflows, Brain Compression & NotebookLM Proactivity (`[FEAT-161]`)
- **[NEW]** [docs/user-guide/03-ai-workflows-and-notebooklm.md](file:///Users/jbb/Documents/antigravity-memory-bank/docs/user-guide/03-ai-workflows-and-notebooklm.md) & **[NEW]** [templates/docs/user-guide/03-ai-workflows-and-notebooklm.md](file:///Users/jbb/Documents/antigravity-memory-bank/templates/docs/user-guide/03-ai-workflows-and-notebooklm.md)
  - **Contents**:
    1. **Session Bootstrapping & Non-Destructive Brain Compression (`/start`, `/start-all`, `/clear`, `/compact`)**:
       - How `/start` runs `sync-memory-context.mjs`, `backlog.mjs render`, `lint-memory.mjs --clear` (advancing `compaction_watermark.json` to `0.0 KB` active delta while preserving `100%` of `transcript.jsonl` on disk), and compact `S5` NotebookLM checks.
       - Global multi-repo `/start-all` (`fleet start`) matrix and when to trigger Antigravity's chat `/compact` (`> 25k` Caution / `> 75k` Credit Bleed zones).
    2. **Correlated 3-Artifact Planning & Frugal Execution (`/backlog-plan` → `/backlog-start` → `/update-memory`)**:
       - How `task.md`, `implementation_plan.md` (4-section anatomy), and `walkthrough.md` stay synced between `<brainDir>/` and `docs/planning/`.
       - **The Blue `Proceed` Button Invariant** (`0` workspace file edits during `/plan`), the **`≤ 8` Tool-Turn Budget** (1-turn batch read, 1–2 turn batch edit, 1–2 turn chained verify), and 2-phase `/update-memory` continuous cycling.
    3. **AGY 19-Variant Model Roster, Two-Stage Split Routing & Effort Controls (`/effort`, `/context`, `/credits`, `/usage`)**:
       - Complete decision matrix across **Google Quota Pool** (`Gemini 4 Hydrogen`, `Neon`, `Carbon`), **External Quota Pool** (`Claude Sonnet 5.5`, `Claude Opus 5.5`), and **Google Orchestrators** (`Orchestrator Neon / Carbon`).
       - How **Two-Stage Split Model Routing** (Stage A `/backlog-plan` on `Carbon High` / `Opus 5.5` → switch down to `Neon Medium` / `Sonnet 5.5` for Stage B `/backlog-start`) saves `55%–80%` credits, plus pairing `/effort [low|medium|high|xhigh]` with the model picker's thinking depth.
    4. **NotebookLM × Antigravity Grounded Knowledge & Proactive Suggestion Engine (`FEAT-160` · `S1–S5`)**:
       - Breaking the **Context Wall** (`~94%` Turn-1 reference token savings via Tier 4 NotebookLM RAG).
       - Deep-dive playbook for all 5 selectable strategies in `.agents/notebooklm.json`: **`S1`** Autonomous Deep Research, **`S2`** Zero-Bloat Institutional Knowledge & `.agents/rules/memory-notebooklm.md` (`trigger: model_decision`), **`S3`** Pre-Plan ADR Drift & Cross-Fleet Gap Analysis (`--tags "fleet,architecture"`), **`S4`** Confirm-Gated Studio Artifact Factory, and **`S5`** Proactive 5-Detector Zero-Token Suggestion Engine + SHA-256 Stale-Source Tracking (`/notebooklm`, `npm run notebooklm:suggest`, `bind`, `record-source`, `enable`/`disable`, `dismiss`, `apply`, `pipelines --install`).

### 3.5 CLI Packaging, Entrypoint Links, Parity Linter & E2E Test (`[FEAT-161]`)
- **[MODIFY]** [bin/cli.mjs](file:///Users/jbb/Documents/antigravity-memory-bank/bin/cli.mjs)
  - Add `USER_GUIDE.md` and `user-guide/01..03.md` to `guideDocs` in `installSyncAndHooks()` (guarded by `!isUpgrade || fsSync.existsSync(gDest)` so fresh `init` receives them while `upgrade` / `fleet upgrade` leaves existing repos untouched) and to `candidatePaths` in `exportMemory()`.
- **[MODIFY]** [scripts/sync-living-docs.mjs](file:///Users/jbb/Documents/antigravity-memory-bank/scripts/sync-living-docs.mjs), [templates/scripts/sync-living-docs.mjs](file:///Users/jbb/Documents/antigravity-memory-bank/templates/scripts/sync-living-docs.mjs), [docs/INDEX.md](file:///Users/jbb/Documents/antigravity-memory-bank/docs/INDEX.md), [README.md](file:///Users/jbb/Documents/antigravity-memory-bank/README.md), & [AGENTS.md](file:///Users/jbb/Documents/antigravity-memory-bank/AGENTS.md)
  - Add prominent `[📘 Comprehensive 3-Part User Guide](docs/USER_GUIDE.md)` banner at the top of `README.md` and link in upstream `AGENTS.md` (`32/50` lines preserved).
  - Conditionally render the `USER_GUIDE.md` + 3-chapter bullet under `## 🛠️ 2. Operational & Workflow Guides` in `docs/INDEX.md` whenever `docs/USER_GUIDE.md` exists on disk.
- **[MODIFY]** [scripts/notebooklm-advisor.mjs](file:///Users/jbb/Documents/antigravity-memory-bank/scripts/notebooklm-advisor.mjs) & [templates/scripts/notebooklm-advisor.mjs](file:///Users/jbb/Documents/antigravity-memory-bank/templates/scripts/notebooklm-advisor.mjs)
  - Exclude built-in Memory Bank guide files (`docs/USER_GUIDE.md`, `docs/user-guide/*`) from `heavy_markdown_spec` suggestions in downstream consumer repos so fresh `init` apps only see suggestions for their own domain specs.
- **[MODIFY]** [scripts/lint-memory.mjs](file:///Users/jbb/Documents/antigravity-memory-bank/scripts/lint-memory.mjs) & [templates/scripts/lint-memory.mjs](file:///Users/jbb/Documents/antigravity-memory-bank/templates/scripts/lint-memory.mjs)
  - Add the 5 parity pairs (`templates/scripts/lint-memory.mjs` + `docs/USER_GUIDE.md` + `docs/user-guide/01..03.md` → `24/24` byte-identical template parity pairs) and validate relative markdown links inside `docs/USER_GUIDE.md` & `docs/user-guide/*.md` when present.
- **[MODIFY]** [tests/cli-e2e.test.mjs](file:///Users/jbb/Documents/antigravity-memory-bank/tests/cli-e2e.test.mjs)
  - Add test `3v. FEAT-161: 3-part User Guide (USER_GUIDE.md + docs/user-guide/01..03.md) installs on fresh init with 0 broken links and never scaffolds uninvited on upgrade (FEAT-156)`.

---

## 4. Verification Plan

1. **Line Budget, Internal Link Integrity & 24-Pair Template Parity Audit**:
   ```bash
   node scripts/lint-memory.mjs && npm run docs:lint
   ```
   - Must pass with **`0` violations** (`AGENTS.md` `< 50` lines, all `memory-bank/*.md` `< 150` lines, `24/24` byte-identical template parity pairs, and `0` broken relative links across `docs/INDEX.md`, `docs/USER_GUIDE.md`, and `docs/user-guide/01..03.md`).
2. **Full Unit, Contract & E2E Test Suite**:
   ```bash
   npm test
   ```
   - Must pass **`34/34` tests (`0` failures)**, proving both fresh `init` installation and `FEAT-156` non-intrusive `upgrade` preservation.
