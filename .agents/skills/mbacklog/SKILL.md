---
name: mbacklog
description: Zero-token local backlog engine and interactive HTML Kanban board (docs/backlog.json, docs/BACKLOG.md, backlog.html). Use when capturing, listing, prioritizing, reordering, attaching/unpacking UX .zip bundles, or serving the Kanban board without burning chat tokens.
license: MIT
compatibility: Requires Node.js >= 18 for bundled script. Compatible with Claude Code, Cursor, GitHub Copilot, Codex, Antigravity, and any Agent Skills client.
metadata:
  author: johnny-saigon
  version: "2.1.0"
  category: project-management
  tags: backlog,kanban,four-column,zero-token,attachments,triage
---

# Zero-Token Local Backlog Engine (`/mbacklog`)

Decouples **task capture and prioritization** (`0 AI tokens`) from **agent execution**, storing tasks in `docs/backlog.json`, syncing `docs/BACKLOG.md`, and rendering an interactive **Four-Column dark-mode Kanban board** (`TO-DO / BACKLOG`, `READY (PLANNED)`, `IN PROGRESS / QA`, `COMPLETED (DONE)`) with heuristic auto-annotation, interactive `PLAN`/`CODE` model selectors, and AGY 3-family Q/C ROI recommendations (`docs/backlog.html`).

> **Bundled Script Location**: Locate `<skill_dir>` (the directory containing this `SKILL.md`) and run `node "<skill_dir>/scripts/mbacklog.mjs" ...` from the target project root (or `npm run backlog ...` if configured). See [BACKLOG_GUIDE.md](references/BACKLOG_GUIDE.md) for full CLI details.

---

## Essential Commands

```bash
# List tasks (all | todo | ready | in_progress | done | high)
node "<skill_dir>/scripts/mbacklog.mjs" list

# Add a task offline (auto-annotates type, priority, components & model ROI)
node "<skill_dir>/scripts/mbacklog.mjs" add "<Title>" --type feature --priority high --desc "<Details>" --components "src/a.ts,src/b.ts" --attach "./mockup.zip"

# Retrieve children tickets of non-completed parent epics & inspect per-ticket Model/Credit ROI
node "<skill_dir>/scripts/mbacklog.mjs" children
node "<skill_dir>/scripts/mbacklog.mjs" advise [ID]

# Attach & unpack UX/UI .zip bundles, PDFs, or screenshots into docs/attachments/<ID>/extracted/
node "<skill_dir>/scripts/mbacklog.mjs" attach <ID> <file1> [file2...]
node "<skill_dir>/scripts/mbacklog.mjs" unpack <ID>

# Update 4-column status, reorder cards, or track waiting-on user/agent action items
node "<skill_dir>/scripts/mbacklog.mjs" status <ID> <todo|ready|in_progress|testing|done>
node "<skill_dir>/scripts/mbacklog.mjs" move <ID> <up|down|top|bottom>
node "<skill_dir>/scripts/mbacklog.mjs" sort <todo|ready|in_progress|done|all> <newest|oldest|custom>
node "<skill_dir>/scripts/mbacklog.mjs" actions <ID> --waiting "<Summary>" --add "<Action>" --owner user

# Render docs/BACKLOG.md, docs/backlog.html & docs/planning/* (or start local bridge server)
node "<skill_dir>/scripts/mbacklog.mjs" render
node "<skill_dir>/scripts/mbacklog.mjs" serve --port 4199
```

## Agent Usage Guidelines
1. When the user captures tasks, triages priorities, or drops UX/UI `.zip` files, execute the appropriate `mbacklog.mjs` subcommand directly rather than editing `docs/backlog.json` by hand.
2. Keep `memory-bank/*.md` purely as a passive observer — never duplicate task queues inside `memory-bank/`.
3. Hand off planning to `/mplan <ID>` and execution to `/msprint <ID>`.
