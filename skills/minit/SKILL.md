---
name: minit
description: Bootstrap, upgrade, export, or cleanly uninstall the Three-Tier Memory Bank across Claude Code, Cursor, GitHub Copilot, Codex, and Antigravity. Use when initializing project memory, scraping git/doc history into memory-bank/, upgrading templates non-destructively, exporting backups, or uninstalling Memory Bank files.
license: MIT
compatibility: Requires Node.js >= 18 for bundled scripts. Compatible with Claude Code, Cursor, GitHub Copilot, Codex, Antigravity, and any Agent Skills client.
metadata:
  author: johnny-saigon
  version: "2.1.0"
  category: memory-management
  tags: memory-bank,bootstrap,fleet,trickle-up,claude-code,cursor,copilot,agents-md
---

# Three-Tier Memory Bank Lifecycle (`/minit`)

Bootstrap, non-destructively upgrade, export, or cleanly uninstall the **Three-Tier Memory Bank** (`AGENTS.md` <= 50 lines + cross-agent progressive rules + `memory-bank/*.md` < 150 lines + `docs/INDEX.md` + `docs/backlog.json`).

> **Bundled Script Location**: Locate `<skill_dir>` (the directory containing this `SKILL.md`) and run `node "<skill_dir>/scripts/minit.mjs" ...` from the target project root.

---

## Commands & Workflows

### 1. Initialize New or Existing Project (`init`)
Scaffolds `memory-bank/*.md` (< 150 lines each), lean root `AGENTS.md` (<= 50 lines), cross-agent progressive-disclosure bridges (`.agents/rules/`, `.claude/rules/`, `.cursor/rules/`, `.github/instructions/`), `docs/backlog.json`, `docs/INDEX.md` (10-doc living hierarchy), and scrapes git commits, docs, `.env*` keys (secrets masked), and MCP configs:
```bash
node "<skill_dir>/scripts/minit.mjs" init -y
# Optional: pass --commit to auto-commit, or --no-organize to skip root reorganization
```

### 2. Non-Destructive In-Place Upgrade (`upgrade`)
Upgrades root `AGENTS.md`, rules, hooks, scripts, and living docs while preserving **100%** of custom domain files in `memory-bank/*.md`:
```bash
node "<skill_dir>/scripts/minit.mjs" upgrade -y
```

### 3. Export Context Snapshot (`export`)
Creates a consolidated `.md` snapshot and `.tar.gz` archive in `./memory-backups/`:
```bash
node "<skill_dir>/scripts/minit.mjs" export
```

### 4. Zero-Loss Deinstallation (`uninstall`)
Exports `./memory-backups/` first, then cleanly removes Memory Bank files while preserving unrelated project rules/skills:
```bash
node "<skill_dir>/scripts/minit.mjs" uninstall -y
```

### 5. Worktree-Aware Fleet Reporting & Batch Upgrade (`fleet`)
Discovers all colocated Main repositories and linked Git worktrees, reports their installation status, or upgrades the entire fleet in one command (while preserving isolated worktree backlogs):
```bash
node "<skill_dir>/scripts/minit.mjs" fleet status
node "<skill_dir>/scripts/minit.mjs" fleet upgrade
```

### 6. Trickle-Up Fix Harvester & Archive (`trickle-up`)
Scans a downstream repository or linked worktree for improvements to shared Memory Bank scripts/skills/rules (`TRICKLE_UP_FILE_MAP`). Auto-accepts fixes authored by the owner (`johnny-saigon`) or opens a Main `TO DO` review ticket for external contributors, and **archives every accepted fix as a timestamped unified `.patch` + `.meta.json` in `docs/trickle-up/archive/`**:
```bash
node "<skill_dir>/scripts/minit.mjs" trickle-up --dir <downstream-repo>
node "<skill_dir>/scripts/minit.mjs" trickle-up --accept <TICKET_ID>
node "<skill_dir>/scripts/minit.mjs" trickle-up --archive-list
```

---

## Core Architectural Invariants
1. **Lean Root Directives (`<= 50 lines`)**: Keep `AGENTS.md` (and `CLAUDE.md` if present) under 50 lines with standard markdown links — never inline-expand `memory-bank/*.md` on every turn.
2. **Passive Observer Invariant (`< 150 lines`)**: Keep every file in `memory-bank/*.md` under 150 lines as read-only architectural context; active tasks belong in `docs/backlog.json`.
3. **Secret Safety**: Never commit raw `.env` secret literals or credentials into `memory-bank/` or Git.
