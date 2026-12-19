# Antigravity Memory Bank — Comprehensive User Guide 📘

Welcome to the **Antigravity Memory Bank User Guide**—the complete operational handbook for installing, managing, and scaling autonomous AI pair programming across single repositories, linked Git worktrees, and multi-project fleets with **Google Antigravity (AGY)** and **NotebookLM**.

---

## 🧭 Guide Navigation (3 Core Pillars)

| Part | Topic | What You Will Master |
| :---: | :--- | :--- |
| **1** | **[Installation & Use with AGY Projects](user-guide/01-installation-and-setup.md)** | One-time AGY setup, `init` / `upgrade` / `fleet`, 3-Tier Memory Hierarchy, defeating Antigravity's 3 native rule-discovery traps, pre-authenticated MCPs, worktrees, `FEAT-156` non-intrusiveness, and `export` / `uninstall`. |
| **2** | **[Project Management Infrastructure](user-guide/02-project-management-infrastructure.md)** | Zero-token backlog (`docs/backlog.json`), interactive Review Pane Kanban (`backlog.html` & port `4199` bridge), UX/UI `.zip` attachments, 4-Pillar Living Docs (`docs/INDEX.md`), Behavioral & Warm `N → N+1` testing gates, Hexagonal Bricks, trickle-up harvesting, and CI sync. |
| **3** | **[AI Workflows, Brain Compression & NotebookLM](user-guide/03-ai-workflows-and-notebooklm.md)** | `/start` & `/start-all` non-destructive brain compression (`0.0 KB` active delta), `/backlog-plan` 3-Artifact lifecycle & blue **Proceed** invariant, `/backlog-start` `≤ 8`-turn execution, live 19-variant AGY model roster & Two-Stage Split Routing, and selectable NotebookLM `S1–S5` proactivity. |

> **Deep-Reference Companion Guides**: [Backlog Guide](BACKLOG_GUIDE.md) · [Planning Mode Guide](PLANNING_GUIDE.md) · [Credits & Model ROI CheatSheet](CREDITS_CHEATSHEET.md) · [Hexagonal Brick Guide](BRICK_ARCHITECTURE_GUIDE.md) · Living Docs Index (`docs/INDEX.md` via `npm run docs:sync`)

---

## 🏛️ The 4-Tier Zero-Bloat Knowledge Architecture

```mermaid
flowchart TD
  T1["Tier 1: Global Developer Policies\n~/.gemini/GEMINI.md (< 50 lines)"] --> ROOT["Lean Root Entrypoint\nAGENTS.md (< 50 lines · 0 inline @-bloat)"]
  ROOT --> T2["Tier 2: Progressive Disclosure Rules\n.agents/rules/*.md (trigger: model_decision)"]
  T2 --> T3["Tier 3: Passive Project Memory\nmemory-bank/*.md (< 150 lines/file)"]
  T3 --> T4["Tier 4: Grounded Deep Corpus (NotebookLM)\nHeavy Specs (> 150L), PDFs, Playbooks & Drive (S1–S5)"]
  T3 -. "Read-Only Context" .-> PM["Project Management & Planning Engine\ndocs/backlog.json · backlog.html (:4199) · docs/planning/*"]
  S5["S5 Proactive Advisor (0 Tokens)\nscripts/notebooklm-advisor.mjs"] -. "Read-Only Suggestions\n(/start, /backlog-plan, CLI)" .-> T4
```

---

## ⚡ The 60-Second Daily Developer Loop

Follow this repeatable loop on every feature or bug to maximize engineering quality while cutting AI credit burn by **55%–95%**:

1. **Capture Offline (`0` AI Tokens)**: Add ideas, target files, and UX `.zip` bundles without opening an AI turn:
   ```bash
   npm run backlog add "Add dark mode contrast audit" --priority high --components "src/theme.ts"
   ```
2. **Bootstrap & Compress Context**: Start every session with `/start` (or `/start-all` across your entire fleet). It checkpoints disk state, resets your active transcript delta to `0.0 KB`, and surfaces zero-token `S5` NotebookLM suggestions.
3. **Plan Complex Work Separately (Stage A)**: For `>= 3` file features or P0 bugs, select **`Gemini 4 Carbon (High)`** (or **`Claude Opus 5.5`**) and run `/backlog-plan FEAT-101`. Review `implementation_plan.md` and leave inline comments—zero workspace files are edited until you approve.
4. **Switch Down & Execute (Stage B)**: Switch the AGY model picker down to **`Gemini 4 Neon (Medium)`** or **`Claude Sonnet 5.5 (Medium)`** and click **Proceed** (or run `/effort medium /backlog-start FEAT-101`).
5. **Verify & Reset**: After tests pass and the ticket moves to **`DONE`**, run `/start` immediately so the completed build transcript is never re-billed on your next task.

---

## 🗺️ Unified Command & Slash-Command Quick Reference

| Goal | Antigravity Chat Slash Command | Zero-Token Local CLI Command |
| :--- | :--- | :--- |
| **Bootstrap & compress session** | `/start` · `/start-all` (entire fleet) | `npm run memory:clear` · `npx antigravity-memory-bank fleet start` |
| **Capture a task or idea** | `/backlog-add <idea>` | `npm run backlog add "<title>" --priority high` |
| **Plan a ticket (`TO DO` → `READY`)** | `/backlog-plan <ID>` · `/plan` | `npm run backlog plan <ID>` |
| **Execute a ticket (`READY` → `IN PROGRESS`)** | `/backlog-start <ID>` (or click **Proceed**) | `npm run backlog start <ID>` · `npm run backlog done <ID>` |
| **Open interactive Kanban board** | Open `backlog.html` in Review pane | `npm run backlog serve` (`http://127.0.0.1:4199`) |
| **Audit rules, tokens & model ROI** | `/context` · `/effort <tier>` · `/credits` · `/usage` | `npm run lint:memory` · `npm run backlog advise [ID]` |
| **Proactive NotebookLM (`S1–S5`)** | `/notebooklm [suggest\|sync\|research\|gap-check\|studio\|config]` | `npm run notebooklm:suggest` · `npm run notebooklm:status` |
| **Sync living docs & memory** | `/update-memory` | `npm run memory:sync` · `npm run docs:sync` |
| **Install, upgrade or manage fleet** | — | `npx github:johnny-saigon/antigravity-memory-bank init\|upgrade\|fleet` |

---

## 🛟 Quick Troubleshooting Router

| Symptom | Where to Look |
| :--- | :--- |
| Antigravity ignores my `.agents/rules/` files or burns huge Turn-1 tokens | [Part 1 — The 3 Native Discovery Traps](user-guide/01-installation-and-setup.md#3-defeating-antigravitys-3-native-discovery-traps) |
| Blue **Proceed** button didn't appear on `implementation_plan.md` | [Part 3 — The Blue Proceed Invariant](user-guide/03-ai-workflows-and-notebooklm.md#22-the-blue-proceed-button-invariant) |
| Kanban card stuck as locked (`🔒 Planning...`) in `READY` | [Part 2 — Unlocking & Kanban State Machine](user-guide/02-project-management-infrastructure.md#2-interactive-review-pane-kanban-backloghtml--port-4199) |
| CI fails on `docs/INDEX.md` or memory line budgets (`> 150` lines) | [Part 2 — Living Docs & CI Sync](user-guide/02-project-management-infrastructure.md#4-canonical-4-pillar-living-documentation-hierarchy-docsindexmd) |
| Heavy specs (`DESIGN_SYSTEM.md`, PDFs) bloating every coding turn | [Part 3 — NotebookLM `S1–S5` Zero-Bloat Offload](user-guide/03-ai-workflows-and-notebooklm.md#4-notebooklm--antigravity-grounded-knowledge--proactive-engine-s1s5) |
