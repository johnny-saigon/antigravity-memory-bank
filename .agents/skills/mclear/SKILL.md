---
name: mclear
description: Persist session state to memory-bank/*.md and docs/backlog.json and reset active context tracking (/mclear) before clearing or compacting chat history. Use right after completing a task or whenever conversation context grows heavy (>25k tokens).
license: MIT
compatibility: Requires Node.js >= 18 for bundled scripts. Compatible with Claude Code, Cursor, GitHub Copilot, Codex, Antigravity, and any Agent Skills client.
metadata:
  author: johnny-saigon
  version: "2.1.0"
  category: context-optimization
  tags: context-reset,token-frugality,checkpoint,clear
---

# Session State Checkpoint & Context Reset (`/mclear`)

Safely persist disk state (`memory-bank/*.md`, `docs/backlog.json`, `docs/planning/`) before clearing or compacting your coding agent's chat thread so zero engineering context is lost.

> **Bundled Script Location**: Locate `<skill_dir>` (the directory containing this `SKILL.md`) and run `node "<skill_dir>/scripts/mclear.mjs"` from the target project root.

---

## Execution Steps
1. Run the zero-token checkpoint and delta watermark reset:
   ```bash
   node "<skill_dir>/scripts/mclear.mjs"
   ```
2. Output a concise **Session Checkpointed & Ready to Clear** confirmation:
   - Confirm `memory-bank/activeContext.md`, `memory-bank/progress.md`, and `docs/backlog.json` are synced on disk (zero history or context lost).
   - Provide the exact native chat reset action for the user's current agent harness:
     - **Claude Code / Codex**: Type `/clear` then run `/mstart`.
     - **Antigravity**: Run `/compact` or open a new conversation (`Cmd/Ctrl + N`) -> `/mstart`.
     - **Cursor / Windsurf / Copilot**: Start a new Agent/Composer thread and run `/mstart`.
