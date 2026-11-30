---
name: morganize
description: AI-native repository root organizer (/morganize). Detects repo archetype, relocates loose root markdown specs into docs/ with git mv, rewrites links repo-wide, cleans clutter while preserving valid skills-lock.json and agent configs, hardens .gitignore, and installs CI checks.
license: MIT
compatibility: Requires Node.js >= 18 for bundled scripts. Compatible with Claude Code, Cursor, GitHub Copilot, Codex, Antigravity, and any Agent Skills client.
metadata:
  author: johnny-saigon
  version: "2.1.0"
  category: repository-hygiene
  tags: repo-organizer,gitignore,documentation,cleanup,ci
---

# AI-Native Repository & Root Organizer (`/morganize`)

Enforce a clean, agent-friendly repository layout across greenfield and existing codebases without breaking git history or Markdown links.

> **Bundled Script Location**: Locate `<skill_dir>` (the directory containing this `SKILL.md`) and run `node "<skill_dir>/scripts/morganize.mjs" ...` from the target project root.

---

## Commands

```bash
# Preview all proposed relocations, link rewrites & .gitignore updates without writing disk
node "<skill_dir>/scripts/morganize.mjs" --dry-run

# Apply organization cleanly across the repository
node "<skill_dir>/scripts/morganize.mjs"
```

## What `/morganize` Automates
1. **Archetype Detection**: Classifies `monorepo`, `fullstack-hybrid`, `cli-library`, `web-app`, or `greenfield` and scaffolds canonical directories (`docs/`, `memory-bank/`, `scripts/`, `.github/workflows/`).
2. **Root Doc Relocation (`git mv`)**: Moves loose root `.md` specs/boards (`UX_BRIEF.md`, `DESIGN.md`, `ARCHITECTURE.md`, `MIGRATION_BOARD.md`, etc.) into `docs/` while preserving allowed root files (`README.md`, `AGENTS.md`, `CLAUDE.md`, `LICENSE.md`, `CHANGELOG.md`, `SECURITY.md`).
3. **Repo-Wide Link Rewriting & Living Docs Consolidation**: Updates relative & `file://` links across `README.md`, `AGENTS.md`, `memory-bank/*.md`, `docs/*.md`, and `.agents/rules/*.md`.
4. **Clutter Cleanup & Lockfile Safety**: Removes `.DS_Store`, ephemeral `test-results/` / `playwright-report/`, tiny redundant `CLAUDE.md`/`CURSOR.md` pointer stubs, and empty `{}` stubs — while **preserving** real `skills-lock.json` manifests and `.claude/` / `.cursor/` / `.github/` / `.agents/` directories.
5. **Hardened `.gitignore` & CI**: Ensures `.env*`, `docs/backlog.html`, `memory-backups/`, and test artifacts are ignored and installs `.github/workflows/memory-bank-sync.yml` if missing.
