# 💰 Antigravity Credits CheatSheet — AGY 3-Family Model & Quality-to-Credit ROI Guide

> **Mission (Job-To-Be-Done):** Save Antigravity credits while maximizing your **Quality-to-Used-Credits Ratio (`Q/C ROI`)** on every ticket — synchronized with all **23 live consumer/Pro/Ultra AGY model/effort variants** across **Google Gemini** (`Hydrogen`, **`Helium`**, `Neon`, `Carbon`), **External Partner Models** (`Claude Sonnet 5.5`, `Claude Opus 5.5`), and **Google Orchestrators** (`Orchestrator Neon / Carbon` with custom Planner/Executor pairing). *(Legacy `Gemini Argon`, `Gemini 3.8/3.7/3.6 Flash`, and `Gemini 3.1 Pro` are Enterprise-only.)*
>
> **Living Maintenance Rule:** Whenever Antigravity (AGY) deploys, renames, or retires models, verify against `https://antigravity.google/docs/models.md`, update this **Credits CheatSheet** (`docs/CREDITS_CHEATSHEET.md` & `templates/docs/CREDITS_CHEATSHEET.md`), `docs/user-guide/03-ai-workflows-and-notebooklm.md`, `scripts/lint-memory.mjs`, and `scripts/backlog.mjs`, then run `fleet upgrade` to sync every installed Memory Bank project automatically.

---

## 🧭 1. 4-Column Kanban Credit-Saving Flowchart (`To-Do` → `Ready` → `In Progress` → `Done`)

```mermaid
flowchart LR
  A["1. To-Do / Backlog\n(Unplanned · 0 AI Credits)\nbacklog.html or npm run backlog add"] --> C{"Needs Thinking\nor Planning?"}

  C -- "No (1–2 files · Copy / CSS / CRUD)" --> R1["📐 Mark READY Directly\n(Skip paid /plan — Saves ~50%)\nExecute on Helium / Hydrogen (Low/Med) or Neon (Med)"]
  C -- "Yes (3+ files · Schema / OAuth / P0)" --> P1["🧠 Stage A: /effort high /backlog-plan\nGemini Carbon (High) or Claude Opus 5.5\n(1–2 turns -> Auto-moves ticket to READY)"]
  P1 --> R2["2. Ready (Planned) Column\n🎯 Blueprint Locked!\nSWITCH MODEL DOWN NOW:\nGemini Neon (Med) · Gemini Helium (High) · Sonnet 5.5 (Med)\n(Saves 55%–80% Execution Credits!)"]
  C -- "Planner + Executor / Swarm" --> T4["🎛️ Orchestrator\nOrchestrator (Neon / Carbon)\nPlanner (Carbon/Neon) + Executor (Helium/Hydrogen/Neon)"]

  R1 & R2 & T4 --> IP["3. In Progress / QA\n/backlog-start <ID> on Workhorse Model"]
  IP --> Z["4. Done -> Run /start Reset\n(0.0 KB active delta · 100% archive kept)"]
```

---

## ⚖️ 2. Live AGY 3-Family Model Reference & Dual Quota-Pool Balancing

> [!TIP]
> **Dual Quota-Pool Secret (Two Independent Reset Clocks) + Personal BYOK:**
> - **Quota Pool 1 (Google):** All **Google Gemini** models (**`Hydrogen`**, **`Helium`**, **`Neon`**, **`Carbon`**) + **Google Orchestrators** (`Neon`, `Carbon`) share Pool 1.
> - **Quota Pool 2 (External):** **Claude Sonnet 5.5 (thinking)** and **Claude Opus 5.5 (thinking)** share a *separate* quota clock (paid Google AI Pro non-trial, Ultra & Enterprise).
> - **Pro Move:** If Pool 1 drops below `30%`, shift daily work to **Claude Sonnet 5.5 (Low/Med)** — or on personal Google Accounts in Antigravity App `v2.38.0+`, configure **Bring Your Own Gemini API Key** (`Settings > Models > API Keys`) instead of enabling paid overage!

### 🔵 Family 1 — Google Gemini Models *(Quota Pool 1: Google · 15 Variants)*

| Model & Effort Variants | Plan Availability | Credit Burn | Sweet Spot & Best Tickets | Avoid Using For |
| :--- | :--- | :---: | :--- | :--- |
| **Gemini Hydrogen** *(Low / Medium / High / **Extra `xhigh`**)* | Free, Plus, Pro, Ultra, Enterprise | **`1.0x–1.5x`** *(Lowest Baseline)* | **Lowest-burn baseline** for micro-edits, CSS, copy tweaks, docs formatting, unit test runs, quick scripts, and fast maintenance | Multi-repo architecture or deep cross-layer migrations |
| **Gemini Helium** *(Low / Medium / **High [default]** / **Extra `xhigh`**)* | Free, Plus, Pro, Ultra, Enterprise | **`1.2x–2.0x`** *(Fast Everyday Coding)* | **NEW! Fast everyday coding & maintenance** (defaults to `High`, supports `Extra`/`xhigh`): package upgrades, boilerplate scaffolding, unit tests, docs, scripts, and ideal **Orchestrator Executor** | Complex distributed systems from scratch (use Neon/Carbon) |
| **Gemini Neon** *(Low / Medium / High / **Extra `xhigh`**)* | Paid Pro, Ultra, Enterprise | **`2.0x–3.0x`** *(Best Daily ROI)* | **Premier daily-driver flagship for 80% of feature & bug tickets** and executing approved `/backlog-plan` sub-tickets; `Extra (xhigh)` for deep single-module reasoning | Trivial 1-line copy tweaks (use Hydrogen/Helium) |
| **Gemini Carbon** *(Low / Medium / High)* | Paid Pro, Ultra, Enterprise | **`3.5x–4.5x`** *(Google Frontier / Deep Systems)* | **Top Google architect & systems model** — **reserve `(High)` for 1–2 turn `/backlog-plan`**, distributed systems, DB/OAuth adapters, concurrency races, and P0 root-cause diagnosis | Leaving active for routine CSS/docs or 10+ test-fix turns |

---

### 🟠 Family 2 — External Partner Models *(Quota Pool 2: Independent Reset Clock · 6 Variants)*

| Model & Effort Variants | Plan Availability | Credit Burn | Sweet Spot & Best Tickets | Avoid Using For |
| :--- | :--- | :---: | :--- | :--- |
| **Claude Sonnet 5.5 (thinking)** *(Low / Medium / High)* | Paid Pro (non-trial), Ultra, Enterprise | **`2.5x–4.0x`** *(Surgical Code)* | Surgical TypeScript/React/UI component implementation, multi-file refactoring, and External Pool daily-driver *(twin of Gemini Neon / Carbon)* | Running bulk repetitive lint/docs commands |
| **Claude Opus 5.5 (thinking)** *(Low / Medium / High)* | Paid Pro (non-trial), Ultra, Enterprise | **`6.0x–9.0x`** *(Heavyweight Frontier)* | Strictly for **1-turn `/backlog-plan` blueprints**, adversarial security audits, or stubborn P0 bugs | **Never** leave active for routine iterative test-fix loops! |

---

### 🟣 Family 3 — Google Orchestrators *(Quota Pool 1: Planner + Executor Handoff · 2 Presets + Custom Pairing)*

| Orchestrator Variant | Model ID | Planner → Executor Pairing | Credit Profile | Best Use Case |
| :--- | :--- | :--- | :---: | :--- |
| **Orchestrator (Neon)** | `gemini-pro-orchestrator-neon` | Planner: `Gemini Neon` → Executor: `Helium` / `Hydrogen` / `Neon` | **`2.5x–4.0x`** | Day-to-day feature work, bug fixes & refactoring where a planner reviews while a faster executor implements |
| **Orchestrator (Carbon)** | `gemini-pro-orchestrator` | Planner: `Gemini Carbon` → Executor: `Helium` / `Hydrogen` / `Neon` / `Sonnet 5.5` *(Enterprise: Carbon High → Hydrogen High)* | **`3.5x–5.5x`** | Multi-file debugging, cross-layer refactors & complex feature pipelines *(note: standalone `/effort` does not apply to Orchestrator; set planner/executor effort inside `/model`)* |

> [!WARNING]
> **Orchestrator vs. Parallel Agents Guardrail:**
> - **Orchestrator** pairs a planner and faster executor inside a *single* conversation turn (great for multi-file features, unnecessary for 1-file copy/CSS tweaks — switch back to **Gemini Hydrogen** or **Gemini Helium** for micro-edits).
> - For true *parallel* multi-agent execution across independent modules, use subagents, `/swarm`, `/boost`, or `/teamwork`.

---

## 🔀 3. Backlog-First & Two-Stage Split Routing (Save `55%–80%` Credits)

1. **Always Create a Backlog Ticket Offline First (`0 AI Tokens`)**:
   - Use the Review pane (`backlog.html` → **➕ Quick Capture Task**) or CLI (`npm run backlog add "<Title>" --components "<files>"`).
   - Pre-defining target files and `.zip`/spec attachments offline eliminates `2–4` exploratory chat turns (**`~15k–30k` tokens saved immediately**).
2. **Use the `Ready (Planned)` Column to Trigger Your Model Downgrade (`55%–80%` Credit Savings)**:
   - **Column 1 (`To-Do / Backlog` — Unplanned)**: Holds raw ideas and tickets that still need architectural thinking. For `1–2` file low-ambiguity tasks, skip a paid `/plan` turn and start directly on **`Gemini Helium`**, **`Gemini Hydrogen`**, or **`Gemini Neon`**.
   - **Column 2 (`Ready (Planned)` — Blueprint Locked)**: Running `/backlog-plan <ID>`, `npm run backlog plan <ID>`, or `npm run backlog split` automatically promotes planned tickets here. Whenever you pick up a ticket from **`Ready (Planned)`**, **Stage A planning is already paid for** — immediately **switch your AGY model picker DOWN** (from `Gemini Carbon (High)` / `Claude Opus 5.5` to **`Gemini Neon (Medium)`**, **`Gemini Helium (High)`**, or **`Claude Sonnet 5.5 (Medium)`**) before running `/backlog-start <ID>`!

---

## 🧠 4. `/effort` Slash Command vs. Model Thinking Effort (Two Different Knobs)

Antigravity gives you **two independent effort controls**. Understanding how they differ — and pairing them intentionally — eliminates wasted credits without sacrificing engineering quality.

1. **Model Thinking Effort *(Inference-Level Parameter — AGY Model Picker: `(Low)` / `(Medium)` / `(High)` / `(Extra / xhigh)`)*:**
   - **What it controls:** The model's **internal reasoning token budget** computed *before* emitting the first visible token (`Gemini Neon`, `Gemini Helium`, and `Gemini Hydrogen` all support `Extra` / `xhigh`, e.g., `--model gemini-helium-xhigh`).
   - **Scope:** Applies to each **individual model call**. *(For Orchestrator, configure planner & executor effort levels inside `/model`.)*

2. **Antigravity `/effort [low|medium|high|xhigh]` *(Agent Workflow & Governance Control — `.agents/skills/effort/SKILL.md` & `scripts/lint-memory.mjs --effort`)*:**
   - **What it controls:** **Agent behavior across the full ticket lifecycle** — hard tool-turn budgets (`≤ 4` / `≤ 6` / `≤ 8` turns), whether a separate `/backlog-plan` gate is required before editing files, diagnostic breadth, and model-routing prescriptions across Google, External, and Orchestrator pools.

### 🎯 Recommended Knob Pairings (Model Picker + `/effort`)

| Ticket Profile | AGY Model Picker *(Thinking Effort)* | Workspace Command | Why This Pairing Wins |
| :--- | :--- | :--- | :--- |
| **Micro-tasks, CSS, copy, docs, scripts** | `Gemini Hydrogen (Low/Med)` · `Gemini Helium (Med/High)` | `/effort low` | Skips paid `/plan` (`≤ 4` turns) and keeps per-turn reasoning cost at `1.0x–1.8x` (available on all plans including Free/Plus) |
| **Standard features & single-component bugs** | `Gemini Neon (Medium)` · `Gemini Helium (High)` · `Claude Sonnet 5.5 (Medium)` | `/effort medium` | Best daily `Q/C ROI` (`≤ 6` turns); balanced internal reasoning without frontier overhead |
| **Stage A: Multi-file / Schema / OAuth / P0 Plan** | `Gemini Carbon (High)` · `Claude Opus 5.5 (Med/High)` | `/effort high /backlog-plan <ID>` | Concentrates frontier thinking tokens into `1–2` planning turns to lock `implementation_plan.md` |
| **Stage B: Execute Approved Plan** | **Switch DOWN** → `Gemini Neon (Med)` · `Gemini Helium (High)` · `Claude Sonnet 5.5 (Med)` | `/effort medium /backlog-start <ID>` | Plan is already paid for; cuts execution credit burn by **`55%–80%`** |
| **Deep single-module algorithm / state math** | `Gemini Neon (Extra/XHigh)` · `Gemini Helium (Extra/XHigh)` · `Gemini Hydrogen (Extra/XHigh)` | `/effort xhigh` | Maximum per-turn reasoning depth on one focused module without full Opus rates |
| **Multi-file Planner + Executor handoff** | `Orchestrator (Neon / Carbon)` *(Executor: Helium / Hydrogen / Neon)* | `/model` → Orchestrator | Pairs top-tier planning with fast Helium/Hydrogen execution inside every turn |

---

## 🏆 5. Credit & Quality Best Practices (The 10 Golden Rules)

1. **Align Both Knobs — Never Over-Pay or Under-Power**: Never leave `Carbon (High)` or `Opus (High)` selected for CSS/docs/boilerplate, and never force `Hydrogen (Low)` to architect a multi-file OAuth/DB migration.
2. **Always Separate Planning Credits from Execution Credits (Two-Stage Split)**: For any `3+` file feature, schema migration, or P0 bug, run `/effort high /backlog-plan <ID>` on `Gemini Carbon (High)` or `Claude Opus 5.5 (High)` for `1–2` turns, approve the blueprint, then **immediately switch the model picker down** to `Gemini Neon (Medium)`, `Gemini Helium (High)`, or `Claude Sonnet 5.5 (Medium)` for `/backlog-start` (`55%–80%` savings).
3. **Capture Tickets & Context Offline First (`0` AI Tokens)**: Log scope, target files (`--components`), and spec/mockup attachments in `backlog.html` or `npm run backlog add` *before* starting chat — eliminates `2–4` exploratory discovery turns (`~15k–30k` tokens saved upfront).
4. **Reset Context Immediately After Every Ticket (`/start`)**: Run `/start` (auto-runs `/clear` & `/compact` pre-flight) the moment a ticket closes so `50k+` token build/test logs are never re-billed on every turn of your next task (`~95%` per-turn cost reduction).
5. **Batch Tool Calls & Honor the Hard Turn Budget (`≤ 4/6/8` Turns)**: Batch independent file reads into `1` turn, edits into `1–2` turns, and verification/deploy commands into `1–2` chained shell calls (`&&`).
6. **Work Memory-First — Never Re-Discover Recorded State**: Check `memory-bank/activeContext.md` and `docs/backlog.json` before grepping or running diagnostics; offload heavy specs (`> 150` lines) to NotebookLM (`S2`/`S5`).
7. **Balance Dual Quota Pools Proactively (or Use Personal BYOK)**: Google Gemini (`Hydrogen` / `Helium` / `Neon` / `Carbon`) + Orchestrators (**Pool 1**) and Claude 5.5 (**Pool 2**) run on independent reset clocks. Shift routine coding to `Claude Sonnet 5.5 (Low/Med)` whenever Pool 1 drops below `30%`.
8. **Use `Gemini Helium` as Your Fast Everyday Workhorse & Orchestrator Executor**: Available on all plans (including Free/Plus) with `High` default and `Extra (xhigh)` support—ideal for boilerplate, tests, docs, scripts, and fast Orchestrator execution.
9. **Keep Progressive Disclosure Lean (`/context`)**: Keep root `AGENTS.md` `< 50` lines (no `@[...]` inline expansion), `memory-bank/*.md` `< 150` lines, and `.agents/rules/*.md` on `trigger: model_decision`.
10. **Keep Overage `OFF` & Audit Regularly**: Leave Google One / Antigravity **"Toggle for overage"** disabled for a hard stop at your baseline limit, and run `npm run backlog advise [ID]`, `/credits`, or `/usage` anytime.

---

## ⚡ 6. The 5 Kanban State-Machine Workflows & Quick-Reference Controls

| # | Workflow / Trigger | Model Selection Gate | Target Column | What Happens |
| :---: | :--- | :--- | :---: | :--- |
| **1** | **`/backlog-add <idea>`**<br>*(or Quick Capture in `backlog.html`)* | None (`0` plan/code credits) | **`TO DO`** | Auto-annotates `components`, `acceptanceCriteria` & Credit-ROI tier (`🏷️ Annotated`) in `TO DO` and **stops in `≤ 2` turns**. |
| **2** | **`/backlog-plan <new idea or ID>`**<br>*(Direct-to-`READY` from prompt)* | `ask_question` picker (or `--model`) selects **Planning Model** | **`READY`** | Creates/loads ticket, plans `implementation_plan.md` on selected model, places ticket in **`READY`**, and **stops** (never auto-enters `IN PROGRESS`). |
| **3** | **Drag `READY` → `IN PROGRESS`** | Opens **`💻 Select Coding Model`** Modal | **`IN PROGRESS`** | After model selection (`Neon`, `Helium`, `Hydrogen`, `Sonnet 5.5`, `Carbon`), moves ticket to `IN PROGRESS` and runs `/backlog-start` according to plan. |
| **4** | **Push `📐 Plan` (on `TO DO`)**<br>**Push `💻 Code` (on `READY`)** | Opens **`📐 Plan`** or **`💻 Code`** Model Selector Modal | **`READY`** (`Plan`)<br>**`IN PROGRESS`** (`Code`) | Pushing `📐 Plan` → select model → moves to `READY` & runs `/backlog-plan`. Pushing `💻 Code` → select model → moves to `IN PROGRESS` & runs `/backlog-start`. |
| **5** | **Drag `TO DO` → `READY`** | Opens **`📐 Select Planning Model`** Modal | **`READY`** | After model selection (`Carbon High`, `Opus 5.5`, `Neon`, `Orchestrator Carbon`), moves ticket to `READY` and executes `/backlog-plan`. |

| Command / Control | What It Does | When to Run It |
| :--- | :--- | :--- |
| **`npm run backlog advise [ID]`** | Prints verbose ticket-specific AGY model & Q/C ROI prescription | Before starting any ticket |
| **`/start`** · **`/start-all`** | Auto-runs `/clear` & `/compact` pre-flight (`0.0 KB` active delta, 100% archive kept) locally or across the fleet | Immediately after finishing **every** ticket |
| **`/effort [low\|medium\|high\|xhigh]`** | Sets agent workflow depth, turn cap (`≤ 4/6/8`), planning gate & model guide | Whenever task complexity shifts |
| **Model Picker `(Low\|Med\|High\|Extra)`** | Sets the LLM's actual internal reasoning token budget per generation turn | Pair with `/effort` (e.g., downgrade after `/backlog-plan`) |
| **`/credits`** · **`/usage`** · **`/context`** | Audits per-turn token drain, progressive disclosure savings & quota tips | Weekly or if responses feel slow/heavy |
| **Overage Toggle = `OFF`** | Enforces a hard stop at your baseline limit (zero surprise top-up burn) | Keep **OFF** in Google One / Antigravity Settings |
