---
name: mstart
description: Session bootstrap workflow that checkpoints state, resets context delta watermarks, batch-reads memory-bank/*.md, inspects docs/backlog.json, and checks git/service health. Use at the start of every coding session or right after finishing a sub-task to re-anchor context cleanly.
license: MIT
compatibility: Requires Node.js >= 18 for bundled script (optional pure-markdown fallback available). Compatible with Claude Code, Cursor, GitHub Copilot, Codex, Antigravity, and any Agent Skills client.
metadata:
  author: johnny-saigon
  version: "2.1.0"
  category: workflow
  tags: session-start,memory-bank,context-reset,bootstrap
---

# Session Bootstrap (`/mstart`)

Execute at the beginning of a session or immediately after finishing a task to re-anchor on disk memory with minimal token burn.

> **Bundled Script Location**: Locate `<skill_dir>` (the directory containing this `SKILL.md`) and run `node "<skill_dir>/scripts/mstart.mjs"` from the target project root.

---

## Step-by-Step Execution

1. **Pre-Flight Checkpoint & Workspace Summary (1 Shell Call)**:
   ```bash
   node "<skill_dir>/scripts/mstart.mjs"
   ```
   This automatically:
   - Runs incremental memory/backlog sync and resets the context delta watermark (if installed in the repo or alongside `/msync` / `/mbacklog` / `/mcontext`), preserving 100% of disk history.
   - Prints git branch, recent commits, uncommitted files, `memory-bank/*.md` line counts, active `docs/backlog.json` tickets, and current effort tier.
2. **Batch-Read Core Memory (`1` Turn)**:
   - If `memory-bank/` exists, batch-read `memory-bank/activeContext.md`, `memory-bank/progress.md`, `memory-bank/integrationsAndCustomizations.md`, `memory-bank/systemPatterns.md`, `memory-bank/infrastructureInvariants.md`, `memory-bank/projectbrief.md`, and `memory-bank/productContext.md` in one parallel turn.
   - If `memory-bank/` does not exist yet, inspect `AGENTS.md` / `CLAUDE.md` / `README.md` / `docs/backlog.json` and suggest `/minit` if the user wants full Three-Tier Memory scaffolding.
3. **Optional Live Health Probe**:
   - If the project configures a local or staging health URL (e.g., `http://localhost:3000/health`), run a non-invasive `curl` check.
4. **Output Concise Status Banner**:
   - **Session Checkpoint**: Confirm disk memory and backlog are synchronized.
   - **Current Phase & Immediate Focus**: Top `in_progress` or `todo` item.
   - **Proposed Next Step**: Concrete action plus recommended reasoning effort (`low`, `medium`, or `high` + `/mplan` for multi-file changes).
