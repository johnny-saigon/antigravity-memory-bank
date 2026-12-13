---
name: backlog-plan
description: Structured Antigravity Planning Mode workflow (/backlog-plan FEAT-101 or /backlog-plan) correlated with docs/backlog.json and the Memory Bank. Executes Explore -> Plan -> Review -> Execute across the 3-Artifact Lifecycle (task.md, implementation_plan.md, walkthrough.md).
---

# Backlog-Correlated Planning Mode (`/backlog-plan`)

Triggered when the user invokes `/backlog-plan [TICKET_IDS or "<new ticket idea>"] [--model <model_id>] [optional_attachments]` (e.g., `/backlog-plan FEAT-101 --model gemini-4-carbon-high`, `/backlog-plan "Add multi-account OAuth"`, or via the **`📐 Plan`** button / **Drag `TO DO` → `READY`** on the Kanban board).

Transforms the agent into an autonomous software architect that selects the best credit-optimized AGY Planning Model, explores the codebase, drafts `implementation_plan.md` & `task.md`, and places the ticket(s) into the **`READY (Planned)`** column (`status: "ready"`).

> **Strict State-Machine Invariant (`TO DO` → `READY` · Never Auto-`IN PROGRESS`)**:
> - `/backlog-plan` creates (if new) or promotes existing `TO DO` tickets into the **`READY (Planned)`** column (`status: "ready"`).
> - **NEVER** transition a ticket to `in_progress` automatically during `/backlog-plan`. A ticket only enters `IN PROGRESS` when the user explicitly triggers coding (`/backlog-start <ID>`, pushing **`💻 Code`** on a `READY` card, or dragging **`READY` → `IN PROGRESS`**).

---

## Phase 0: Credit-Optimal AGY Planning Model Selection (`--model` or `ask_question`)

1. **If `--model <model_id>` Was Passed in the Prompt** (from selecting a model in `backlog.html`'s **`📐 Plan`** or **Drag `TO DO` → `READY`** modal):
   - Switch the active agent to the user's chosen planning model by calling `swarm({ action: "model", model: "<model_id>" })` (if supported by the active runtime) and proceed immediately to Phase 1 without re-asking.
2. **If `--model` Was Omitted** (user typed `/backlog-plan ...` directly in the prompt window):
   - First inspect the ticket's complexity (`node scripts/lint-memory.mjs --advise [TICKET_ID]`), then call **`ask_question`** to present the 4 ranked AGY Planning Model options so the user chooses their preferred credit/quality trade-off:
     - `(Recommended) Gemini 4 Carbon (High) [3.5–4.5x · Google Pool] — Best for 3+ file architecture, DB/OAuth & P0 root-cause planning`
     - `Claude Opus 5.5 (High) [6–9x · External Pool] — External quota pool frontier architect & security review`
     - `Gemini 4 Neon (High) [2–3x · Google Pool] — Balanced Q/C planning for 2–3 file feature tickets`
     - `Gemini 4 Neon (Medium) [2–2.5x · Google Pool] — Fast, lightweight plan for 1–2 file UI/feature tickets`
   - Once the user selects an option, call `swarm({ action: "model", model: "<selected_model_id>" })` and execute Phase 1!

---

## Phase 1: Context Discovery, Mandatory Ticket Creation/Splitting & `task.md` Synchronization

1. **Resolve, Create, or Split Target Backlog Ticket(s) & Attachments (Mandatory Transparency Rule)**:
   - **Every `/plan` or `implementation_plan.md` MUST Be Backed by Backlog Ticket(s)**:
     - Extract ticket ID(s) from the prompt. If the user invoked `/plan` or `/backlog-plan` for a new feature, bug fix, or follow-up enhancement that does not yet have an open ticket in `docs/backlog.json` (or if the referenced ticket is already `done`), **immediately create a new ticket** in `docs/backlog.json`:
       ```bash
       npm run backlog add "<Feature or Bug Title>" --type <feature|bug|refactor> --priority <high|medium|low> --desc "<Goal summary>" --components "<file1,file2>"
       ```
     - **Atomic Ticket Splitting (`split` / `--from-plan --split`)**: If the Implementation Plan covers multiple distinct deliverables, phases, or subsystems, **split it into atomic tickets** in `docs/backlog.json` so each deliverable is independently tracked and verifiable on the Review pane Kanban board (`backlog.html`):
       ```bash
       # Split a parent ticket into atomic child tickets:
       npm run backlog split <PARENT_ID> "<Phase 1 Title>" "<Phase 2 Title>"

       # Or auto-ingest & split tickets directly from implementation_plan.md:
       npm run backlog plan --from-plan --split
       ```
   - If any new context files (`.zip` UX/UI bundles, mockups, PDFs, specs) were passed inline, attach and unpack them:
     ```bash
     npm run backlog attach <TICKET_ID> <FILE_PATH>
     npm run backlog unpack <TICKET_ID>
     ```
   - Generate the baseline correlated planning artifacts for the target ticket(s):
     ```bash
     npm run backlog plan <TICKET_ID>
     ```
2. **Targeted Architectural Exploration (`Explore -> Plan`)**:
   - Ingest `AGENTS.md` and `memory-bank/*.md` (`projectbrief.md`, `systemPatterns.md`, `infrastructureInvariants.md`, `integrationsAndCustomizations.md`, `activeContext.md`).
   - Consult the Canonical Living Documentation Hierarchy (`docs/INDEX.md` and `docs/{architecture,design,quality,operations}/`) via `.agents/rules/docs-living-specs.md`.
   - **NotebookLM Proactive Source & Pre-Plan ADR Gap Check (`S5` & `S3`)**: If `scripts/notebooklm-advisor.mjs` exists, run `node scripts/notebooklm-advisor.mjs suggest --ticket <TICKET_ID>` (read-only, `0` tokens, zero unapproved uploads). Surface any suggested ticket URLs/attachments or heavy specs to the user, and if `S3` is enabled with bound project notebooks in `.agents/notebooklm.json`, run a grounded `notebook_query` gap-analysis check against the bound corpus to catch spec drift and edge cases before finalizing `implementation_plan.md`.
   - Inspect all existing files listed in `ticket.components`, connected callers, shared schemas, and any unpacked UX/UI assets in `docs/attachments/<TICKET_ID>/extracted/`.
3. **Update `task.md` Live Checklist**:
   - Update `<brainDir>/task.md` (ONLY in `<brainDir>/` via `write_file` — `PostToolUse` hook auto-mirrors to `docs/planning/task.md`) with granular sub-tasks grouped into:
     - **1. Context Discovery & Memory Bank Baseline** (`[x]`)
     - **2. Active Sprint & Planning Focus** (`[/]` Research & Architecture Alignment, `[ ]` Component Implementation, `[ ]` Deterministic & Live E2E Verification)
     - **3. Queued Backlog & Next Implementation Wave** (`[ ]`)
     - **4. Completed & Verified Engineering Tasks** (`[x]`)

---

## Phase 2: Drafting `implementation_plan.md` (4-Section Canonical Anatomy)

Draft or refine `<brainDir>/implementation_plan.md` (with `RequestFeedback: true`, `UserFacing: true`) ONLY in `<brainDir>/` via `write_file` (never call `write_file`/`edit_file` on `docs/planning/*` or workspace files during `/plan`, as `PostToolUse` auto-mirrors to `docs/planning/implementation_plan.md` while keeping `modifiedFileUris.length === 0`) using the mandatory 4-section structure:

1. **`## 1. Goal Description`**:
   - Concise summary of the problem, user journey, background context from `memory-bank/`, and what the ticket(s) accomplish.
2. **`## 2. User Review Required`**:
   - Highlighted with `> [!IMPORTANT]` or `> [!WARNING]` alerts.
   - Explicitly flag breaking changes, architectural trade-offs, Tier 2 cluster/port/DB invariants, unverified assumptions, or **Live End-to-End Verification credentials** needed before ticket closure.
3. **`## 3. Proposed Changes`**:
   - Group files logically by component/module (dependencies first), correlated to `[<TICKET_ID>]`.
   - Mark every file with `[NEW]`, `[MODIFY]`, or `[DELETE]` using clickable `[filename](file:///absolute/path)` links, plus targeted interface/schema signatures or diffs.
   - Check against scope creep and verify all required config/manifest files (e.g., `package.json`, `Info.plist`, `.env.example`, schema migrations) are included.
4. **`## 4. Verification Plan`**:
   - Concrete, deterministic terminal commands (executable unit/state-machine tests, warm `N → N+1` sequential lifecycle tests, native toolchain tests such as `swift test`, typechecks, linters, pre-release Simulator/Browser smoke gates like `gate:testflight`, and live health probes `curl`) — **never** relying on `readFileSync().toContain()` source-grep as E2E proof (per `.agents/rules/testing-paradigm.md`).

---

## Phase 3: Interactive Review, Iteration & Handoff to `/backlog-start`

1. **Request Review, Inline Comment Alignment & Two-Stage Split Model Switch Recommendation**:
   - Present the `implementation_plan.md` artifact to the user for review (supporting inline Google Docs-style comments or `/fork` for weighing alternative architectures).
   - **Verbose Two-Stage Model Switch Coaching (`To-Do` → `Ready (Planned)` Column)**: Running `npm run backlog plan <ID>` or `npm run backlog split` automatically promotes planned tickets into the **`Ready (Planned)`** column (`status: "ready"`). Explicitly remind the user that because planning credits were invested separately to move the ticket to `READY`, they should now **switch their AGY model picker down** before clicking **Proceed** or running `/backlog-start <ID>` (e.g., from `Gemini 4 Carbon (High)` / `Claude Opus 5.5 (High)` down to **`Gemini 4 Neon (Medium/High)`**, **`Gemini 4 Hydrogen (Medium/High)`**, or **`Claude Sonnet 5.5 (Medium)`** — saving **`55%–80%` execution credits** while preserving 100% blueprint fidelity). Only recommend **`Orchestrator (Neon/Carbon)`** if executing `3+` independent `READY` sub-tickets in parallel.
   - If the user leaves inline comments or requests adjustments, re-research the affected constraints and update `implementation_plan.md` and `task.md` in place.
2. **Execution & `walkthrough.md` Closure (Zero-Skip Live Kanban: `TO DO` → `READY` → `IN PROGRESS` → `DONE`)**:
   - **Stage 1 (`TO DO` + `🧠 Planning...`)**: At the start of `/plan` or `/backlog-plan` (before drafting), run `node scripts/backlog.mjs stage-plan "<Title>"` via CLI (zero `modifiedFileUris`, so the blue **Proceed** button still renders!) to display the ticket in **`TO DO`** with a pulsing `🧠 Planning...` badge.
   - **Stage 2 (`TO DO` → `READY` + `⏳ Awaiting Proceed`)**: Writing `<brainDir>/implementation_plan.md` (`RequestFeedback: true`, `0` workspace file edits) triggers the background `PostToolUse` hook to move the ticket to **`READY (Planned)`** (`status: "ready"`, `liveActivity: "awaiting_approval"`).
   - **Stage 3 (`READY` → `IN PROGRESS` + `⚡ Coding Live...`) — Mandatory Turn 1, Step 0 on `Proceed`**: The VERY FIRST tool call after the user clicks **Proceed** (before reading or editing any code!) MUST run `node scripts/backlog.mjs proceed` (also backed by the `git status` auto-proceed hook safety net) so the ticket visibly moves to **`IN PROGRESS`** (`⚡ Coding Live...`).
   - **Stage 4 (`IN PROGRESS` → `DONE`)**: Execute the approved plan following [`.agents/skills/backlog-start/SKILL.md`](../backlog-start/SKILL.md), check off `task.md`, update `walkthrough.md`, and run `npm run backlog done <TICKET_ID>` only after tests pass (or `--residual "A|B"` to keep parent collapsed in `IN PROGRESS` with `a/b` children).

> [!CRITICAL]
> **Antigravity UI "Proceed" Button Invariant (`modifiedFileUris.length === 0`)**:
> Antigravity's UI only renders the blue **Proceed** button on `implementation_plan.md` when **zero non-artifact workspace files** are modified via `write_file` or `edit_file` during the planning turn (`c.length === 0`).
> - In a `/plan` or `/backlog-plan` turn, ONLY call `write_file` / `edit_file` on files inside `<brainDir>/` (`implementation_plan.md` with `RequestFeedback: true, UserFacing: true` and `task.md`).
> - **NEVER** call `write_file` or `edit_file` on `docs/planning/*`, `docs/backlog.json`, or any workspace file in the same turn as `<brainDir>/implementation_plan.md`. (The `PostToolUse` hook in `scripts/sync-memory-context.mjs` automatically mirrors `<brainDir>/implementation_plan.md` into `docs/planning/` in the background without adding to `modifiedFileUris`).
