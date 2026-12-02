# 💰 Antigravity Credits CheatSheet — AGY 3-Family Model & Quality-to-Credit ROI Guide

> **Mission (Job-To-Be-Done):** Save Antigravity credits while maximizing your **Quality-to-Used-Credits Ratio (`Q/C ROI`)** on every ticket — synchronized with all **19 live deployed AGY model/effort variants** across **Google Gemini**, **External Partner Models**, and **Google Orchestrators** *(updated after AGY retired `Gemini 3.8 Flash`, `Gemini 4 Argon`, `GPT-OSS 120B`, and `Orchestrator (Argon)`)*.
>
> **Living Maintenance Rule:** Whenever Antigravity (AGY) deploys, renames, or retires models, update this **Credits CheatSheet** (`docs/CREDITS_CHEATSHEET.md` & `templates/docs/CREDITS_CHEATSHEET.md`), `scripts/lint-memory.mjs`, and `scripts/backlog.mjs`, then run `upgrade` to sync every installed Memory Bank project automatically.

---

## 🧭 1. 4-Column Kanban Credit-Saving Flowchart (`To-Do` → `Ready` → `In Progress` → `Done`)

```mermaid
flowchart LR
  A["1. To-Do / Backlog\n(Unplanned · 0 AI Credits)\nbacklog.html or npm run backlog add"] --> C{"Needs Thinking\nor Planning?"}

  C -- "No (1–2 files · Copy / CSS / CRUD)" --> R1["📐 Mark READY Directly\n(Skip paid /plan — Saves ~50%)\nExecute on Hydrogen (Low/Med) or Neon (Med)"]
  C -- "Yes (3+ files · Schema / OAuth / P0)" --> P1["🧠 Stage A: /effort high /backlog-plan\nGemini 4 Carbon (High) or Claude Opus 5.5\n(1–2 turns -> Auto-moves ticket to READY)"]
  P1 --> R2["2. Ready (Planned) Column\n🎯 Blueprint Locked!\nSWITCH MODEL DOWN NOW:\nGemini 4 Neon (Med) or Claude Sonnet 5.5 (Med)\n(Saves 55%–80% Execution Credits!)"]
  C -- "5+ Parallel Modules / Swarm" --> T4["🎛️ Orchestrator Swarm\nOrchestrator (Neon / Carbon)\nPin workers to Hydrogen/Neon · Switch BACK after!"]

  R1 & R2 & T4 --> IP["3. In Progress / QA\n/backlog-start <ID> on Workhorse Model"]
  IP --> Z["4. Done -> Run /start Reset\n(0.0 KB active delta · 100% archive kept)"]
```

---

## ⚖️ 2. Live AGY 3-Family Model Reference & Dual Quota-Pool Balancing

> [!TIP]
> **Dual Quota-Pool Secret (Two Independent 4-Hour Reset Clocks):**
> - **Quota Pool 1 (Google):** All **Google Gemini 4** models (`Hydrogen`, `Neon`, `Carbon`) + **Google Orchestrators** (`Neon`, `Carbon`) share one quota clock.
> - **Quota Pool 2 (External):** **Claude Sonnet 5.5** and **Claude Opus 5.5** share a *separate* quota clock.
> - **Pro Move:** If Pool 1 drops below `30%`, shift daily work to **Claude Sonnet 5.5 (Low/Med)** instead of hitting a wall or enabling paid overage!

### 🔵 Family 1 — Google Gemini 4 Models *(Quota Pool 1: Google · 11 Variants)*

| Model & Effort Variants | Credit Burn | Sweet Spot & Best Tickets | Avoid Using For |
| :--- | :---: | :--- | :--- |
| **Gemini 4 Hydrogen** *(Low / Medium / High / **XHigh**)* | **`1.0x–1.8x`** *(Baseline / Agile)* | **Lowest-burn baseline** for micro-edits, CSS, copy tweaks, docs formatting, unit test runs, simple CRUD, and fast coding; **`XHigh`** gives deep reasoning bursts on single-module algorithms | Large cross-repo migrations |
| **Gemini 4 Neon** *(Low / Medium / High / **XHigh**)* | **`2.0x–3.0x`** *(Best Daily ROI)* | **Premier daily-driver sweet spot for 80% of feature & bug tickets** and executing approved `/backlog-plan` sub-tickets | Trivial 1-line copy tweaks (use Hydrogen Low) |
| **Gemini 4 Carbon** *(Low / Medium / High)* | **`3.5x–4.5x`** *(Google Frontier / Deep Systems)* | **Top Google architect & systems model** — **reserve `(High)` for 1–2 turn `/backlog-plan`**, cross-repo contracts, backend/DB/OAuth systems, and P0 root-cause diagnosis | Leaving active for routine CSS/docs or 10+ test-fix turns |

---

### 🟠 Family 2 — External Partner Models *(Quota Pool 2: Independent Reset Clock · 6 Variants)*

| Model & Effort Variants | Credit Burn | Sweet Spot & Best Tickets | Avoid Using For |
| :--- | :---: | :--- | :--- |
| **Claude Sonnet 5.5** *(Low / Medium / High)* | **`2.5x–4.0x`** *(Surgical Code)* | Surgical TypeScript/React/UI component implementation, multi-file refactoring, and External Pool daily-driver *(twin of Gemini 4 Neon / Carbon)* | Running bulk repetitive lint/docs commands |
| **Claude Opus 5.5** *(Low / Medium / High)* | **`6.0x–9.0x`** *(Heavyweight Frontier)* | Strictly for **1-turn `/backlog-plan` blueprints**, adversarial security audits, or stubborn P0 bugs | **Never** leave active for routine iterative test-fix loops! |

---

### 🟣 Family 3 — Google Orchestrators *(Quota Pool 1: Multi-Agent / Swarm Coordinators · 2 Variants)*

| Orchestrator Variant | Model ID | Credit Multiplier | Best Use Case |
| :--- | :--- | :---: | :--- |
| **Orchestrator (Neon)** | `gemini-pro-orchestrator-neon` | **`3.0x–4.5x`** | Coordinator for lightweight `2–3` worker parallel tasks (`swarm` / `/teamwork`) |
| **Orchestrator (Carbon)** | `gemini-pro-orchestrator` | **`4.5x–6.5x`** | Top coordinator for multi-module feature pipelines, cross-layer refactors, and parallel swarms |

> [!WARNING]
> **Explicit Orchestrator Credit Warning (`3x–6.5x` Fan-Out Multiplier):**
> Orchestrators spawn and coordinate multiple turns and subagent workers automatically. **NEVER leave an Orchestrator selected for single-agent ticket execution (1–3 file tasks)** — always switch back to **Gemini 4 Neon** or **Gemini 4 Hydrogen** as soon as your swarm finishes!

---

## 🔀 3. Backlog-First & Two-Stage Split Routing (Save `55%–80%` Credits)

1. **Always Create a Backlog Ticket Offline First (`0 AI Tokens`)**:
   - Use the Review pane (`backlog.html` → **➕ Quick Capture Task**) or CLI (`npm run backlog add "<Title>" --components "<files>"`).
   - Pre-defining target files and `.zip`/spec attachments offline eliminates `2–4` exploratory chat turns (**`~15k–30k` tokens saved immediately**).
2. **Use the `Ready (Planned)` Column to Trigger Your Model Downgrade (`55%–80%` Credit Savings)**:
   - **Column 1 (`To-Do / Backlog` — Unplanned)**: Holds raw ideas and tickets that still need architectural thinking. For `1–2` file low-ambiguity tasks, skip a paid `/plan` turn and click `📐` (`npm run backlog ready <ID>`) or start directly on `Gemini 4 Hydrogen` / `Gemini 4 Neon`.
   - **Column 2 (`Ready (Planned)` — Blueprint Locked)**: Running `/backlog-plan <ID>`, `npm run backlog plan <ID>`, or `npm run backlog split` automatically promotes planned tickets here. Whenever you pick up a ticket from **`Ready (Planned)`**, **Stage A planning is already paid for** — immediately **switch your AGY model picker DOWN** (from Carbon High / Opus 5.5 to **Gemini 4 Neon (Medium)**, **Gemini 4 Hydrogen (Medium)**, or **Claude Sonnet 5.5 (Medium)**) before running `/backlog-start <ID>`!

---

## 🧠 4. `/effort` Slash Command vs. Model Thinking Effort (Two Different Knobs)

Antigravity gives you **two independent effort controls**. Understanding how they differ — and pairing them intentionally — is one of the fastest ways to eliminate wasted credits without sacrificing engineering quality.

1. **Model Thinking Effort *(Inference-Level Parameter — AGY Model Picker: `(Low)` / `(Medium)` / `(High)` / `(XHigh)`)*:**
   - **What it controls:** The neural network's **internal reasoning token budget** (the private chain-of-thought scratchpad computed *before* emitting the first visible token — e.g., Gemini thinking budget, Claude `thinking.budget_tokens`).
   - **Behavior:** `Low` caps internal reasoning tokens for fast, low-cost turns; `High` / `XHigh` unlocks deep multi-step simulation, constraint checking, and internal self-correction at higher latency and per-turn token cost.
   - **Scope:** Applies to each **individual model call**.

2. **Antigravity `/effort [low|medium|high|xhigh]` *(Agent Workflow & Governance Control — `.agents/skills/effort/SKILL.md` & `scripts/lint-memory.mjs --effort`)*:**
   - **What it controls:** **Agent behavior across the full ticket lifecycle** — hard tool-turn budgets (`≤ 4` / `≤ 6` / `≤ 8` turns), whether a separate `/backlog-plan` gate is required before editing files, diagnostic/exploration rigor, and model-routing prescriptions across Google, External, and Orchestrator pools.
   - **Important:** Typing `/effort low` or `/effort high` does **not** automatically change the AGY model dropdown — it governs how the agent plans, explores, batches tools, and advises you to shift your model picker.

| Dimension | Model Thinking Effort *(Inference Knob)* | Antigravity `/effort` *(Agent Skill & Workflow Rule)* |
| :--- | :--- | :--- |
| **Layer** | LLM provider decoding / reasoning loop | Workspace orchestration & prompt governance |
| **Primary Metric** | Internal chain-of-thought token budget | Tool turns, file-read breadth, planning gates & verification depth |
| **Scope** | Single generation turn | End-to-end ticket lifecycle across multiple tool turns |
| **Configured Via** | AGY Model Picker dropdown *(e.g., `Gemini 4 Neon (Medium)`)* | Chat slash command (`/effort low \| medium \| high \| xhigh`) |
| **Credit Impact** | Scales token consumption per model call | Prevents credit bleed by capping diagnostic loops & enforcing model matching |

### 🎯 Recommended Knob Pairings (Model Picker + `/effort`)

| Ticket Profile | AGY Model Picker *(Thinking Effort)* | Workspace Command | Why This Pairing Wins |
| :--- | :--- | :--- | :--- |
| **Micro-tasks, CSS, copy, docs, unit tests** | `Gemini 4 Hydrogen (Low/Med)` · `Claude Sonnet 5.5 (Low)` | `/effort low` | Skips paid `/plan` (`≤ 4` turns) and keeps per-turn reasoning cost at baseline `1.0x–1.5x` |
| **Standard features & single-component bugs** | `Gemini 4 Neon (Medium)` · `Claude Sonnet 5.5 (Medium)` | `/effort medium` | Best daily `Q/C ROI` (`≤ 6` turns); balanced internal reasoning without frontier overhead |
| **Stage A: Multi-file / Schema / OAuth / P0 Plan** | `Gemini 4 Carbon (High)` · `Claude Opus 5.5 (Med/High)` | `/effort high /backlog-plan <ID>` | Concentrates frontier thinking tokens into `1–2` planning turns to lock `implementation_plan.md` |
| **Stage B: Execute Approved Plan** | **Switch DOWN** → `Gemini 4 Neon (Med/High)` · `Claude Sonnet 5.5 (Med)` | `/effort medium /backlog-start <ID>` | Plan is already paid for; cuts execution credit burn by **`55%–80%`** |
| **Deep single-module algorithm / state math** | `Gemini 4 Neon (XHigh)` · `Gemini 4 Hydrogen (XHigh)` | `/effort xhigh` | Maximum per-turn reasoning depth on one focused module without full Opus rates |
| **Parallel multi-subsystem swarms (`5+` modules)** | `Orchestrator (Neon / Carbon)` *(workers on Hydrogen/Neon)* | `/effort xhigh` | High-leverage fan-out only when modules are independent — **switch model picker down immediately after** |

---

## 🏆 5. Credit & Quality Best Practices (The 10 Golden Rules)

1. **Align Both Knobs — Never Over-Pay or Under-Power**: Never leave `Carbon (High)` or `Opus (High)` selected for CSS/docs/boilerplate, and never force `Hydrogen (Low)` to architect a multi-file OAuth/DB migration (failed retry loops burn more credits than planning once cleanly).
2. **Always Separate Planning Credits from Execution Credits (Two-Stage Split)**: For any `3+` file feature, schema migration, or P0 bug, run `/effort high /backlog-plan <ID>` on `Gemini 4 Carbon (High)` or `Claude Opus 5.5 (High)` for `1–2` turns, approve the blueprint, then **immediately switch the model picker down** to `Gemini 4 Neon (Medium)` or `Claude Sonnet 5.5 (Medium)` for `/backlog-start` (`55%–80%` savings).
3. **Capture Tickets & Context Offline First (`0` AI Tokens)**: Log scope, target files (`--components`), and spec/mockup attachments in `backlog.html` or `npm run backlog add` *before* starting chat — eliminates `2–4` exploratory discovery turns (`~15k–30k` tokens saved upfront).
4. **Reset Context Immediately After Every Ticket (`/start`)**: Run `/start` (auto-runs `/clear` & `/compact` pre-flight) the moment a ticket closes so `50k+` token build/test logs are never re-billed on every turn of your next task (`~95%` per-turn cost reduction).
5. **Batch Tool Calls & Honor the Hard Turn Budget (`≤ 4/6/8` Turns)**: Every extra agent turn re-sends the entire conversation history. Batch independent file reads into `1` turn, edits into `1–2` turns, and verification/deploy commands into `1–2` chained shell calls (`&&`).
6. **Work Memory-First — Never Re-Discover Recorded State**: Check `memory-bank/activeContext.md` and `docs/backlog.json` before grepping or running diagnostics; never scrape `.system_generated/logs/transcript*.jsonl` or unrelated sibling repositories.
7. **Balance Dual Quota Pools Proactively**: Google Gemini 4 + Orchestrators (**Pool 1**) and Claude 5.5 (**Pool 2**) run on independent 4-hour reset clocks. Shift routine coding to `Claude Sonnet 5.5 (Low/Med)` whenever Pool 1 drops below `30%`.
8. **Switch Off Orchestrators Immediately After Swarms**: Google Orchestrators apply a `3x–6.5x` fan-out multiplier. Reserve them for `3–5+` independent parallel modules and switch your model picker back to `Neon` or `Hydrogen` as soon as the swarm wraps up.
9. **Keep Progressive Disclosure Lean (`/context`)**: Keep root `AGENTS.md` `< 50` lines (no `@[...]` inline expansion), `memory-bank/*.md` `< 150` lines, and `.agents/rules/*.md` on `trigger: model_decision` so idle rules never inflate your baseline token tax.
10. **Keep Overage `OFF` & Audit Regularly**: Leave Google One / Antigravity **"Toggle for overage"** disabled for a hard stop at your `20x` baseline limit, and run `npm run backlog advise [ID]`, `/credits`, or `/usage` whenever sessions feel slow or heavy.

---

## ⚡ 6. The 5 Kanban State-Machine Workflows & Quick-Reference Controls

| # | Workflow / Trigger | Model Selection Gate | Target Column | What Happens |
| :---: | :--- | :--- | :---: | :--- |
| **1** | **`/backlog-add <idea>`**<br>*(or Quick Capture in `backlog.html`)* | None (`0` plan/code credits) | **`TO DO`** | Auto-annotates `components`, `acceptanceCriteria` & Credit-ROI tier (`🏷️ Annotated`) in `TO DO` and **stops in `≤ 2` turns**. |
| **2** | **`/backlog-plan <new idea or ID>`**<br>*(Direct-to-`READY` from prompt)* | `ask_question` picker (or `--model`) selects **Planning Model** | **`READY`** | Creates/loads ticket, plans `implementation_plan.md` on selected model, places ticket in **`READY`**, and **stops** (never auto-enters `IN PROGRESS`). |
| **3** | **Drag `READY` → `IN PROGRESS`** | Opens **`💻 Select Coding Model`** Modal | **`IN PROGRESS`** | After model selection (`Neon`, `Hydrogen`, `Sonnet 5.5`, `Carbon`), moves ticket to `IN PROGRESS` and runs `/backlog-start` according to plan. |
| **4** | **Push `📐 Plan` (on `TO DO`)**<br>**Push `💻 Code` (on `READY`)** | Opens **`📐 Plan`** or **`💻 Code`** Model Selector Modal | **`READY`** (`Plan`)<br>**`IN PROGRESS`** (`Code`) | Pushing `📐 Plan` → select model → moves to `READY` & runs `/backlog-plan`. Pushing `💻 Code` → select model → moves to `IN PROGRESS` & runs `/backlog-start`. |
| **5** | **Drag `TO DO` → `READY`** | Opens **`📐 Select Planning Model`** Modal | **`READY`** | After model selection (`Carbon High`, `Opus 5.5`, `Neon`, `Orchestrator Carbon`), moves ticket to `READY` and executes `/backlog-plan`. |

| Command / Control | What It Does | When to Run It |
| :--- | :--- | :--- |
| **`npm run backlog advise [ID]`** | Prints verbose ticket-specific AGY model & Q/C ROI prescription | Before starting any ticket |
| **`/start`** · **`/start-all`** | Auto-runs `/clear` & `/compact` pre-flight (`0.0 KB` active delta, 100% archive kept) locally or across the fleet | Immediately after finishing **every** ticket |
| **`/effort [low\|medium\|high\|xhigh]`** | Sets agent workflow depth, turn cap (`≤ 4/6/8`), planning gate & model guide | Whenever task complexity shifts |
| **Model Picker `(Low\|Med\|High\|XHigh)`** | Sets the LLM's actual internal reasoning token budget per generation turn | Pair with `/effort` (e.g., downgrade after `/backlog-plan`) |
| **`/credits`** · **`/usage`** · **`/context`** | Audits per-turn token drain, progressive disclosure savings & quota tips | Weekly or if responses feel slow/heavy |
| **Overage Toggle = `OFF`** | Enforces a hard stop at your 20x baseline limit (zero surprise top-up burn) | Keep **OFF** in Google One / Antigravity Settings |
