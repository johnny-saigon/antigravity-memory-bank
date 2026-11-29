---
name: start-all
description: Global fleet session bootstrap (/start-all) that runs non-intrusive /clear & /compact pre-flight, watermark reset, and unified Fleet Status & Backlog Matrix reporting across all Memory Bank repositories and linked Git worktrees.
---

# Global Fleet Session Bootstrap (`/start-all`)

Whenever `/start-all` is invoked from **any** Antigravity workspace window, execute the global fleet pre-flight and bootstrap across every discovered Memory Bank repository and linked Git worktree in **1–2 tool turns**:

1. **Execute Global Fleet Pre-Flight & Current Workspace Bootstrap (Parallel Turn 1)**:
   - Run the non-intrusive global fleet starter (which executes `sync-memory-context.mjs --quiet`, `backlog.mjs render`, and `lint-memory.mjs --clear` across all discovered Main repositories and linked Git worktrees without ever moving, archiving, overwriting, or staging any project repository files — 100% compliant with the Immutable Project Repository Non-Intrusiveness Rule `FEAT-156`):
     ```bash
     if [ -f "$HOME/Documents/antigravity-memory-bank/bin/cli.mjs" ]; then
       node "$HOME/Documents/antigravity-memory-bank/bin/cli.mjs" fleet start
     else
       npx -y github:johnny-saigon/antigravity-memory-bank fleet start
     fi
     ```
   - In parallel, batch-read the **current workspace's** `memory-bank/activeContext.md`, `memory-bank/progress.md`, and `memory-bank/integrationsAndCustomizations.md` (if `memory-bank/` exists in the active workspace).
2. **Present the Unified Global Fleet `/start-all` Summary**:
   - **Global Fleet Status & Backlog Matrix**: Display the table of all discovered fleet repositories and linked Git worktrees (branch, latest commit / working-tree status, `IN PROGRESS / READY / TO DO / DONE` counts, top priority ticket, and `0.0 KB` active delta watermark confirmation).
   - **Active WIP & Top Priorities Across Fleet**: Highlight any repositories with active `IN PROGRESS` or `READY` tickets needing immediate attention.
   - **Current Workspace Focus & Credit/Model Prescription**: Summarize the active workspace's immediate next step and include the verbose AGY Model & Quality-to-Credit ROI `> [!TIP]` footer (backlog-first capture at `0` tokens, Two-Stage Split Model Routing between `/backlog-plan` and `/backlog-start`, and Dual Quota-Pool balancing).
