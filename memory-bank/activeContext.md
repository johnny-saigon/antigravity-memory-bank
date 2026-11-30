# antigravity-memory-bank — Active Context & Sprint State

## 1. Current Phase & Sprint Objective
- **Last Synchronized Commit**: `c9b5ee9` — "fix(backlog): enforce exact repoRoot ownership in findTargetBrainDirs to prevent sibling repo collision" (2026-11-30)
- **Current Phase**: v2.0 Agensi.io Standalone Cross-Agent Skills (`FEAT-125`..`FEAT-129`: 11 self-contained `m*` skills), Unified Canonical Living Docs (`FEAT-121`), Hexagonal `user-profile` Brick (`FEAT-120`), & Correlated 3-Artifact Planning (`27/27` backlog tickets `DONE`).
- **Sprint Goal**: Publish and dogfood the 11 self-contained `m*` Agent Skills (`minit`, `mstart`, `msync`, `mclear`, `mcontext`, `mbacklog`, `mplan`, `msprint`, `mdocs`, `morganize`, `mbrick`) across Claude Code, Cursor, GitHub Copilot, Codex, Antigravity, and 20+ agents while keeping `bin/cli.mjs` and templates 100% synchronized.

## 2. Recent Technical Decisions & Accomplishments
1. **feat(skills): repackage `antigravity-memory-bank` into 11 standalone cross-agent `m*` skills for Agensi.io (`FEAT-125`..`FEAT-129`: `lib/workspace-utils.mjs`, `scripts/build-skills.mjs`, `.claude-plugin/`, standalone isolated E2E tests)**
2. **feat(docs): unify `FEAT-121` Canonical Living Documentation Hierarchy & Deep Universal Harvester (`docs/design/DESIGN.md`, `scripts/sync-living-docs.mjs`, `templates/scripts/sync-living-docs.mjs`, `.agents/rules/docs-living-specs.md`, `README.md`)**
3. **feat(bricks): extract `bricks/user-profile` Hexagonal Brick (`FEAT-120`) with 4-provider Social OAuth and 3-Tier Pluggable UX/UI**
4. **feat(skills): implement executable `/mcontext` (`--context`, `--credits`, `--usage`, `--effort`), `/mclear`, and `/mstart` cross-agent inspectors**
5. **feat(organize): implement `FEAT-117` AI-native repository organizer (`lib/repo-organizer.mjs`, `/morganize`) preserving valid `skills-lock.json` manifests**

## 3. Operational Context & Active Backlog
- **Observer Status**: The Memory Bank acts strictly as a passive context listener and baseline reflector (`< 150 lines` per file). Detailed living specifications reside in [`docs/INDEX.md`](../docs/INDEX.md) (`docs/{architecture,design,quality,operations}/`), while active ticket management lives in [`docs/backlog.json`](../docs/backlog.json).
- **Current Focus**: All `27/27` backlog items are `DONE`, `npm run skills:verify` and `npm test` (`17/17` tests) pass cleanly. Ready to tag/push to GitHub (`agent-skills` topic) and list on Agensi.io.
