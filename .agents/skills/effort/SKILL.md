---
name: effort
description: Throttle or elevate reasoning effort (/effort low, /effort medium, /effort high, /effort xhigh) and output a verbose Quality-to-Credit ROI & AGY Model Picker guide across Google Gemini, External Partner models, and Google Orchestrators.
---

# Reasoning Effort, AGY Model Roster & Quality-to-Credit ROI Controller (`/effort`)

Triggered when the user invokes `/effort [low|medium|high|xhigh|auto]` (or `/effort` with no arguments to auto-recommend based on the active backlog ticket).

1. Persist and inspect the effort profile and verbose Quality-to-Credit ROI matrix in a single command:
   ```bash
   node scripts/lint-memory.mjs --effort <low|medium|high|xhigh|auto>
   ```
2. **Always provide a verbose, educational Quality-to-Credit (`Q/C ROI`) breakdown** synchronized with AGY's 3 deployed model families and 2 separate quota pools:
   - **`low` (`≤ 4 Tool Turns` · Micro-Tasks, CSS/Copy, Config, Docs, Simple CRUD)**:
     - **Planning Economics**: **Skip separate `/plan`** (saves ~50% credits vs. burning a full planning turn on a 2-turn fix). Still capture a 0-token ticket in `backlog.html` if you want release tracking, then run `/backlog-start <ID>` directly.
     - **Best AGY Models**: Google Pool → **Gemini Hydrogen (Low/Med)** or **Gemini Helium (Med/High)** *(all plans incl. Free/Plus)* · External Pool → **Claude Sonnet 5.5 (Low)**.
     - **Orchestrator Guardrail**: 🚫 Never use Orchestrator here for trivial 1-file copy/CSS tweaks.
   - **`medium` (`≤ 6 Tool Turns` · Standard Features & Single-Component Bugs — Best Daily Q/C ROI)**:
     - **Planning Economics**: **Create a 0-token backlog ticket first** (`backlog.html` or `npm run backlog add --components ...`) to save ~15k–30k exploratory discovery tokens, then execute directly with `/backlog-start <ID>`.
     - **Best AGY Models**: Google Pool → **Gemini Neon (Medium/High)** or **Gemini Helium (High)** · External Pool → **Claude Sonnet 5.5 (Medium)**.
   - **`high` (`≤ 8 Tool Turns` · Multi-File Features, Schema/OAuth/Infra & P0 Bugs — Two-Stage Split Routing)**:
     - **Planning Economics (Saves 55%–80% Credits)**: **NEVER jump straight into coding.** Spend 1–2 turns in `/backlog-plan <ID>` on a frontier architect model to lock `implementation_plan.md` and split into atomic sub-tickets (`npm run backlog split`), **THEN switch your model picker down** to a workhorse model for `/backlog-start <SUB_ID>`.
     - **Stage A (Plan) Models**: **Gemini Carbon (High)** · **Claude Opus 5.5 (Med/High)**.
     - **Stage B (Execute) Models**: **Gemini Neon (Med/High)** · **Gemini Helium (High)** · **Claude Sonnet 5.5 (Medium)**.
   - **`xhigh` (Deep Single-Module Burst or Multi-File Orchestrator)**:
     - **Single-Module Deep Math/State**: **Gemini Neon (Extra/XHigh)**, **Gemini Helium (Extra/XHigh)**, or **Gemini Hydrogen (Extra/XHigh)**.
     - **Planner + Executor Handoff**: **Orchestrator (Neon / Carbon)** pairing a top-tier planner (`Neon`/`Carbon`) with a fast executor (`Helium`/`Hydrogen`/`Neon`) inside `/model` *(standalone `/effort` doesn't apply to Orchestrator)*.
3. **Always Motivate Backlog-First Capture**: If no active ticket exists in `docs/backlog.json`, explicitly encourage the user to capture a 0-token ticket first before coding so the model never wastes turns grepping for scope.
4. **Distinguish `/effort` vs. Model Thinking Effort**: Remind the user when helpful that `/effort [low|medium|high|xhigh]` controls **agent workflow rigor, turn budgets (`≤ 4/6/8`), and planning gates**, whereas the AGY Model Picker's `(Low|Medium|High|XHigh)` setting controls the **LLM's runtime internal reasoning token budget** per call — pair both knobs intentionally (see `docs/CREDITS_CHEATSHEET.md` §4–5).
