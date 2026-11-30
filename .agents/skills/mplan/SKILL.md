---
name: mplan
description: Structured Explore-Plan-Execute workflow (/mplan) correlated 1-to-1 with docs/backlog.json and 3-artifact planning (task.md, implementation_plan.md, walkthrough.md). Use before editing files on complex features or multi-file bugs to align on an architectural plan and split atomic tickets.
license: MIT
compatibility: Requires Node.js >= 18 for bundled scripts. Compatible with Claude Code, Cursor, GitHub Copilot, Codex, Antigravity, and any Agent Skills client.
metadata:
  author: johnny-saigon
  version: "2.1.0"
  category: architecture-planning
  tags: planning,architecture,backlog,four-column,plan-archive,task-splitting,design-doc
---

# Structured 3-Artifact Planning Mode (`/mplan`)

Explore the codebase, align on a formal architectural blueprint **before** modifying production files, and correlate `task.md`, `implementation_plan.md`, and `walkthrough.md` 1-to-1 with `docs/backlog.json`. See [PLANNING_GUIDE.md](references/PLANNING_GUIDE.md).

> **Bundled Script Location**: Locate `<skill_dir>` (the directory containing this `SKILL.md`) and run `node "<skill_dir>/scripts/mplan.mjs" ...` from the target project root (or `npm run backlog ...` if installed).

---

## Phase 1: Zero-Skip 4-State Staging, Plan Auto-Archival & Splitting (`TO DO -> READY`)
1. **Stage Plan & Auto-Archive Previous Snapshot**:
   - Running `stage-plan` automatically archives any existing `docs/planning/implementation_plan.md` into `docs/planning/archive/<YYYY-MM-DD_HH-mm-ss>_<SLUG>_implementation_plan.md` (skipping redundant duplicates) and stages the ticket in `TO DO (🧠 Planning...)`:
     ```bash
     node "<skill_dir>/scripts/mplan.mjs" stage-plan "<Feature or Bug Title>" --type feature --priority high
     # Or split multi-phase plans into atomic or residual child tickets (<ID>-a, <ID>-b):
     node "<skill_dir>/scripts/mplan.mjs" split <PARENT_ID> "<Phase 1>" "<Phase 2>"
     # Or ingest & split directly from implementation_plan.md:
     node "<skill_dir>/scripts/mplan.mjs" plan --from-plan --split
     ```
   - Unpack any attached UX/UI `.zip` bundles (`node "<skill_dir>/scripts/mplan.mjs" unpack <ID>`).
2. **Explore Codebase & Memory**:
   - Read `AGENTS.md` / `CLAUDE.md`, `memory-bank/*.md`, `docs/INDEX.md` (`docs/{architecture,design,quality,operations}/`), and files listed in `ticket.components`.

## Phase 2: Draft 4-Section `implementation_plan.md` & `task.md` (`-> READY`)
Draft the plan (`docs/planning/implementation_plan.md`, and `<brainDir>/implementation_plan.md` with `RequestFeedback: true, UserFacing: true` in Antigravity) using 4 mandatory sections (include a `Created / Stamped` date & time header):
1. **`## 1. Goal Description`**: Problem summary, memory context, and expected outcome.
2. **`## 2. User Review Required`**: Highlight breaking changes, cluster/DB invariants, or **Live E2E Verification credentials** needed before closure.
3. **`## 3. Proposed Changes`**: Logical component groups with `[NEW]`, `[MODIFY]`, `[DELETE]` tags, file links, and concrete diffs/signatures.
4. **`## 4. Verification Plan`**: Exact automated test commands, typechecks, linters, and live health probes.

> **Antigravity UI "Proceed" Button Rule**: When running inside Antigravity Planning Mode, write planning artifacts ONLY to `<brainDir>/` via artifact writes (never edit workspace files in the same planning turn) so the UI renders the **Proceed** button cleanly and promotes `TO DO` → **`READY`** (`⏳ Awaiting Proceed`).

## Phase 3: Proceed & Handoff to `/msprint` (`READY -> IN PROGRESS -> DONE`)
Once the user clicks **Proceed**, run `node "<skill_dir>/scripts/mplan.mjs" proceed` (`READY` → **`IN PROGRESS`** + `⚡ Coding Live...`) as Step 0 before editing files, then hand off execution to `/msprint <TICKET_ID>`, checking off `task.md` in real time and recording proof in `walkthrough.md`.
