---
name: msync
description: Two-phase milestone closure and incremental context synchronizer (/msync). Syncs git commits, secret-masked .env* keys, cross-agent MCP servers, rules, and skills into memory-bank/, enforces the 150-line budget, commits memory updates, and starts the next cycle.
license: MIT
compatibility: Requires Node.js >= 18 for bundled scripts. Compatible with Claude Code, Cursor, GitHub Copilot, Codex, Antigravity, and any Agent Skills client.
metadata:
  author: johnny-saigon
  version: "2.1.0"
  category: memory-management
  tags: memory-sync,git-hooks,mcp-inventory,milestone-closure
---

# 2-Phase Memory Sync & Milestone Closure (`/msync`)

Keep `memory-bank/` synchronized with git history, masked `.env*` contracts, cross-agent MCP configs (`.mcp.json`, `~/.claude.json`, `~/.cursor/mcp.json`, `~/.gemini/config/mcp_config.json`), and workspace rules/skills — then seamlessly initialize the next cycle.

> **Bundled Script Location**: Locate `<skill_dir>` (the directory containing this `SKILL.md`) and run `node "<skill_dir>/scripts/msync.mjs"` from the target project root (or `node scripts/sync-memory-context.mjs` if installed in repo).

---

## Phase 1: Close & Synchronize Current Session
1. Run the zero-token context & integrations synchronizer:
   ```bash
   node "<skill_dir>/scripts/msync.mjs"
   ```
   *(Pass `--commit` to auto-commit `memory-bank/` changes with `[skip ci]`, or `--quiet` for hook execution.)*
2. Review working branch changes (`git status -s` and `git diff --stat`).
3. Update `memory-bank/progress.md` and `memory-bank/activeContext.md` strictly as a **passive observer**:
   - Record completed milestones, architectural decisions, and test counts.
   - Cross-reference tickets in `docs/backlog.json` and RCAs in `docs/quality/BUG_FIX_RECORDS.md` — **never** track active ticket queues inside `memory-bank/*.md`.
4. Verify every `memory-bank/*.md` file remains strictly **under 150 lines**. Split overflowing sections into `memory-bank/<topic>.md`.
5. Commit and push memory updates with Conventional Commits (`docs(memory-bank): sync session state`).

## Phase 2: Seamless Next-Cycle Bootstrap
6. Re-read `memory-bank/activeContext.md` and `memory-bank/progress.md` to confirm the next priority ticket.
7. Check `git status -s`, recent commit head, and optional service health endpoint.
8. Output the new active cycle summary (`Current Phase`, `Immediate Focus`, `Proposed Next Action`, and reminder to run `/mclear` + `/mstart` to shed stale thread history).
