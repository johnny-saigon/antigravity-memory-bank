# Part 3: AI Workflows, Brain Compression & NotebookLM Proactivity 🧠

> **Navigation**: [📘 User Guide Home](../USER_GUIDE.md) · [← Part 1: Installation & Setup](01-installation-and-setup.md) · [← Part 2: Project Management](02-project-management-infrastructure.md) · **Part 3: AI & NotebookLM**

This chapter covers how to get frontier-grade output from **Google Antigravity** and **NotebookLM** while keeping token consumption flat, preventing context rot, and automating grounded research across your entire project fleet.

---

## 1. Session Bootstrapping & Non-Destructive Brain Compression (`/start` & `/start-all`)

Long coding sessions accumulate `50k–150k+` tokens of old logs and diffs that get re-billed on **every** subsequent turn. `/start` solves this without ever deleting your history:

### What `/start` Executes Automatically
```bash
node scripts/sync-memory-context.mjs --quiet \
  && node scripts/backlog.mjs render \
  && node scripts/lint-memory.mjs --clear \
  && (node scripts/notebooklm-advisor.mjs --compact || true) \
  && git status -s && git log -n 3 --oneline && npm run backlog list
```

1. **Disk State Checkpoint**: Distills recent commits, backlog state, and customizations into `memory-bank/*.md` and `docs/backlog.json`.
2. **Non-Destructive Delta Watermark Reset (`compaction_watermark.json`)**: Keeps **100%** of `.system_generated/logs/transcript.jsonl` intact on disk while resetting your active session delta to **`0.0 KB` (`~0` tokens/turn)**.
3. **Compaction Zone Guardrails**:
   - **🟢 Optimal (`< 25k` active delta tokens/turn)**: Work normally.
   - **🟡 Caution (`25k–75k` tokens/turn)**: Run `/start` after finishing the current sub-task.
   - **🔴 Credit Bleed (`> 75k` tokens/turn)**: Run Antigravity's native `/compact` command (or `Cmd/Ctrl+N` → `/start`) immediately for a **`~95%`** per-turn cost drop.
4. **Compact `S5` NotebookLM Banner (`0` Tokens)**: If heavy unindexed specs or stale SHA-256 sources exist, `/start` prints a single read-only suggestion line.

### Global Fleet Bootstrap (`/start-all`)
Run `/start-all` (or `npx antigravity-memory-bank fleet start`) to run the non-intrusive pre-flight across **every** Memory Bank repo and linked Git worktree on your machine, producing a unified matrix of Git status, `WIP/RDY/TODO/DONE` counts, top priorities, and `[📚N]` NotebookLM suggestion counters.

---

## 2. Correlated 3-Artifact Planning & Frugal Execution

### 2.1 The 3-Artifact Lifecycle (`/backlog-plan` → `/backlog-start` → `/update-memory`)
Every complex ticket flows through three correlated artifacts mirrored between `<brainDir>/` and `docs/planning/`:
1. **`task.md`**: 4-group live checklist correlated 1-to-1 with `docs/backlog.json`.
2. **`implementation_plan.md`**: 4-section architectural blueprint (**1. Goal Description**, **2. User Review Required**, **3. Proposed Changes**, **4. Verification Plan**). Review it in the Artifact pane and leave Google Docs-style inline comments before any code is touched.
3. **`walkthrough.md`**: Final verification proof, test counts, and commit recap written upon closure.

### 2.2 The Blue `Proceed` Button Invariant
Antigravity renders the interactive blue **Proceed** button on `implementation_plan.md` **only when zero non-artifact workspace files are modified during the planning turn** (`modifiedFileUris.length === 0`).
- During `/backlog-plan`, the agent writes **only** to `<brainDir>/implementation_plan.md` (`RequestFeedback: true`) and `<brainDir>/task.md` (the background `PostToolUse` hook mirrors them to `docs/planning/`).
- Once you click **Proceed**, Turn 1 Step 0 runs `node scripts/backlog.mjs proceed <ID>` (`READY` → `IN PROGRESS`) before editing a single file.

### 2.3 Hard Turn Budget (`≤ 8` Tool Turns per Fix) & Continuous Cycling
During `/backlog-start <ID>`, Antigravity enforces strict execution discipline:
- **Memory-First Lookup**: Reads `activeContext.md` and `docs/backlog.json` first; never scrapes `transcript.jsonl` or sibling repositories.
- **Batched Turns**: `1` turn for all reads → `1–2` turns for all edits → `1–2` chained shell calls for verification & deployment.
- **Continuous 2-Phase `/update-memory`**: Closes and commits the milestone (Phase 1), then immediately re-anchors context and outputs the next session banner (Phase 2).

---

## 3. AGY Live 23-Variant Model Roster, Two-Stage Split Routing & `/effort`

Antigravity gives you **3 model families** across **2 independent quota pools** (Google Quota Pool vs. External Quota Pool), plus personal **Bring Your Own Gemini API Key** (`Settings > Models > API Keys` in Antigravity App `v2.38.0+`). Pair `/effort [low|medium|high|xhigh]` (agent workflow rigor & turn budget) with the AGY Model Picker's thinking depth (`Low`, `Medium`, `High`, and **`Extra`/`xhigh`** on `Neon`, `Helium`, and `Hydrogen`):

| Task Complexity | Planning Strategy | Recommended AGY Model (Google Pool) | External Pool Alternative | `/effort` |
| :--- | :--- | :--- | :--- | :---: |
| **Micro / Boilerplate / Docs / Tests** (`1` file, CSS, copy, scripts) | **Skip `/plan`** (saves `~50%`) | **Gemini Hydrogen (Low/Med)** (`1.0x–1.5x`) · **Gemini Helium (Med/High [default])** (`1.2x–2.0x` — *all plans incl. Free/Plus*) | **Claude Sonnet 5.5 (Low)** (`2.5x`) | `low` (`≤ 4` turns) |
| **Standard Feature / Bug** (`1–2` files, clear spec) | Ticket-first (`0` tokens), optional `/plan` | **Gemini Neon (Medium/High)** (`2.0x–3.0x`) · **Gemini Helium (High/Extra)** | **Claude Sonnet 5.5 (Medium)** (`2.5x–4.0x`) | `medium` (`≤ 6` turns) |
| **Complex / Multi-File / P0** (`>= 3` files, OAuth, DB) | **Two-Stage Split Routing** (saves `55%–80%`): Stage A `/backlog-plan` → **Switch DOWN** for Stage B `/backlog-start` | Stage A: **Gemini Carbon (High)** (`3.5x–4.5x`)<br>Stage B: **Gemini Neon (Medium)** or **Gemini Helium (High)** | Stage A: **Claude Opus 5.5 (Med/High)** (`6x–9x`)<br>Stage B: **Claude Sonnet 5.5 (Medium)** (`2.5x–4x`) | `high` → `medium` |
| **Planner + Executor Handoff** (Multi-file features & refactors) | Configure Planner & Executor inside `/model` *(standalone `/effort` doesn't apply)* | **Orchestrator (Neon / Carbon)** pairing Planner (`Neon`/`Carbon`) with Executor (**`Helium`**/`Hydrogen`/`Neon`) | Planner: `Opus 5.5` → Executor: `Sonnet 5.5` | `/model` |

> **Inspect Anytime**: Run **`/context`** (loaded rules & token footprint), **`/credits`** (pool drain & Two-Stage ROI), **`/usage`** (session telemetry), or **`npm run backlog advise [ID]`**.

---

## 4. NotebookLM × Antigravity Grounded Knowledge & Proactive Engine (`S1–S5`)

Reading a `40 KB` `DESIGN_SYSTEM.md` + `30 KB` API spec directly into a coding thread injects `~17,500` tokens that get re-billed across 8 turns (`~140,000` cumulative tokens). Offloading heavy reference corpora into **Tier 4 (NotebookLM)** via `notebooklm-mcp` and `nlm` returns citation-grounded answers in `~800` tokens (**`~94%` Turn-1 savings**) with `0` hallucination outside your sources.

### The 5 Selectable Per-Project Strategies (`.agents/notebooklm.json`)

| ID | Strategy | What It Does | How to Trigger |
| :---: | :--- | :--- | :--- |
| **`S1`** | **Autonomous Deep Research & Dynamic Sourcing** | Discovers `10–40` web/Drive sources via `research_start` → `research_import` into `<project>-research-<slug>`. | `/notebooklm research <topic-or-ID>` |
| **`S2`** | **Zero-Bloat Institutional Knowledge & SOP Offload** | Keeps heavy specs in NotebookLM and auto-generates `.agents/rules/memory-notebooklm.md` (`trigger: model_decision`) when notebooks are bound. | `npm run notebooklm -- bind <alias> <id>` |
| **`S3`** | **Pre-Plan Decision, ADR Drift & Gap Analysis** | Automatically queries bound project notebooks (and cross-fleet `tags="fleet,architecture"`) during `/backlog-plan` to catch spec drift before **Proceed**. | `/backlog-plan <ID>` or `/notebooklm gap-check` |
| **`S4`** | **Programmatic Studio Artifact Factory** | Generates Briefing Docs, Mind Maps, Slide Decks, or Audio/Video Overviews from bound notebooks (strictly `confirm=true` gated). | `/notebooklm studio <type>` |
| **`S5`** | **Proactive Notebook & Source Suggestion Engine** *(Primary Accent)* | Zero-token read-only scanner (`< 80ms`) detecting 5 high-ROI opportunities + **SHA-256 stale-source drift** during `/start`, `/start-all`, `/backlog-plan`, and CLI. | `/notebooklm suggest` or `npm run notebooklm:suggest` |

### How `S5` Proactive Detection & Confirmation Works
`scripts/notebooklm-advisor.mjs` runs **5 zero-token read-only detectors** without ever uploading or creating external notebooks unapproved:
1. **`heavy_markdown_spec`**: Flags root & `docs/**` `.md`/`.txt`/`.yaml`/`.json` files `> 150` lines or `> 12 KB` with exact Turn-1 token-savings ROI.
2. **`binary_media_asset`**: Flags `.pdf`, `.docx`, `.pptx`, `.csv`, `.epub`, diagrams, and media in `docs/` & `docs/attachments/<ID>/`.
3. **`backlog_external_urls`**: Extracts external documentation, Substack, YouTube, and Google Drive links from open `docs/backlog.json` tickets.
4. **`stale_ingested_source`**: Compares current local file SHA-256 hashes against `ingestedSources` in `.agents/notebooklm.json` and flags **`🔄 Stale Source Refresh`** when edited.
5. **`notebook_cluster_bootstrap`**: Proposes domain-clustered notebooks (`<slug>-architecture`, `<slug>-design`, `<slug>-research-<id>`) tagged `fleet,<slug>,<role>` for cross-fleet queries.

### Essential NotebookLM CLI & Chat Commands
```bash
# Inspect active strategies, bound notebooks & pending suggestions (read-only, 0 tokens):
npm run notebooklm:status
npm run notebooklm:suggest
node scripts/notebooklm-advisor.mjs suggest --ticket FEAT-101

# Toggle strategies per project (persisted in .agents/notebooklm.json):
node scripts/notebooklm-advisor.mjs disable S4
node scripts/notebooklm-advisor.mjs enable S1,S2,S3,S5

# Bind an existing notebook (auto-generates .agents/rules/memory-notebooklm.md):
node scripts/notebooklm-advisor.mjs bind my-app-arch <notebook-uuid> --role architecture --title "My App Architecture"

# Record an uploaded source for SHA-256 staleness tracking, or mute a suggestion:
node scripts/notebooklm-advisor.mjs record-source DESIGN_SYSTEM.md my-app-design --source-id <src-id> --type file
node scripts/notebooklm-advisor.mjs dismiss "docs/legacy-notes.md"

# Apply approved suggestions explicitly (add --dry-run to preview) or install reusable nlm pipelines:
node scripts/notebooklm-advisor.mjs apply --id SRC-1 --dry-run
node scripts/notebooklm-advisor.mjs pipelines --install
```

> **Guarantee**: Heavy project files (`DESIGN_SYSTEM.md`, `PROMPT_PLAYBOOK.md`, PDFs) always remain **100% untouched in place on disk** (`FEAT-156`)—NotebookLM acts purely as your grounded Tier 4 RAG accelerator.
