<!-- antigravity-planning-sync -->
# Implementation Plan — Antigravity Memory Bank: [FEAT-133] Package All Memory Bank Features into Standalone Skills, Plan Archiving & Trickle-Up Archive (v2.1.0)

## 1. Goal Description
- **Project North Star**: Production-tested Three-Tier Memory Bank brick, Zero-Token Backlog Engine, and Antigravity Plugin for autonomous AI pair programming.
- **Current Phase**: v2.0 Agensi.io Standalone Cross-Agent Skills (`FEAT-125`..`FEAT-129`: 11 self-contained `m*` skills), Unified Canonical Living Docs (`FEAT-121`), Hexagonal `user-profile` Brick (`FEAT-120`), & Correlated 3-Artifact Planning (`27/27` backlog tickets `DONE`).
- **Sprint Objective**: Publish and dogfood the 11 self-contained `m*` Agent Skills (`minit`, `mstart`, `msync`, `mclear`, `mcontext`, `mbacklog`, `mplan`, `msprint`, `mdocs`, `morganize`, `mbrick`) across Claude Code, Cursor, GitHub Copilot, Codex, Antigravity, and 20+ agents while keeping `bin/cli.mjs` and templates 100% synchronized.
- **Planning Scope (`FOCUSED`)**:
  - **[FEAT-133] Package All Memory Bank Features into Standalone Skills, Plan Archiving & Trickle-Up Archive (v2.1.0)** (`MEDIUM` · Status: `in_progress`): Package all new Memory Bank features—including upstream features merged into `main` since our initial packaging plan—into our standalone cross-agent **Agent Skills suite** (for Agensi.io, Claude Code, Cursor, GitHub Copilot, Codex, Antigravity, and 20+ agent harnesses) while maintaining strict byte parity, zero external dependencies, and dual-sync compatibil

## 2. User Review Required
> [!IMPORTANT]
> **Architectural Guardrails & Pre-Execution Alignment**:
> - **Explore → Plan → Execute Workflow**: Review the proposed file modifications and verification commands below. Leave inline artifact comments on any file path or interface signature to refine the plan before running `/backlog-start <ID>`.
> - **Zero External Dependencies**: Must run out-of-the-box via `npx github:johnny-saigon/antigravity-memory-bank` using only Node.js built-in modules (`node:fs`, `node:path`, `node:child_process`, `node:http`, `node:readline`).
> - **Verification Command**: `npm test` (`node scripts/lint-memory.mjs`) must pass with 0 violations (`< 150 lines` across both `memory-bank/` and `templates/memory-bank/`).
> - **Local Live Server Port**: `node scripts/backlog.mjs serve` defaults to `http://127.0.0.1:4199`.
> - **Package Whitelist (`"files"`)**: `package.json` strictly restricts published package contents to `bin/`, `lib/`, `rules/`, `scripts/`, `skills/`, `templates/`, `plugin.json`, and `install.sh`, excluding dogfood files (`memory-bank/`, `docs/`, `.agents/`, `AGENTS.md`).

## 3. Proposed Changes
### [FEAT-133] Package All Memory Bank Features into Standalone Skills, Plan Archiving & Trickle-Up Archive (v2.1.0)
- **Specification**: Package all new Memory Bank features—including upstream features merged into `main` since our initial packaging plan—into our standalone cross-agent **Agent Skills suite** (for Agensi.io, Claude Code, Cursor, GitHub Copilot, Codex, Antigravity, and 20+ agent harnesses) while maintaining strict byte parity, zero external dependencies, and dual-sync compatibil
- **Component Modifications (Dependencies First)**:
  - `[MODIFY]` [CREDITS_CHEATSHEET.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/docs/CREDITS_CHEATSHEET.md) (`docs/CREDITS_CHEATSHEET.md`)
  - `[MODIFY]` [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bin/cli.mjs) (`bin/cli.mjs`)
  - `[MODIFY]` [backlog.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/backlog.mjs) (`scripts/backlog.mjs`)
  - `[MODIFY]` [backlog.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/templates/scripts/backlog.mjs) (`templates/scripts/backlog.mjs`)
  - `[MODIFY]` [SKILL.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills/minit/SKILL.md) (`skills/minit/SKILL.md`)
  - `[MODIFY]` [SKILL.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/.agents/skills/minit/SKILL.md) (`.agents/skills/minit/SKILL.md`)
  - `[MODIFY]` [SKILL.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills/mbacklog/SKILL.md) (`skills/mbacklog/SKILL.md`)
  - `[MODIFY]` [BACKLOG_GUIDE.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills/mbacklog/references/BACKLOG_GUIDE.md) (`skills/mbacklog/references/BACKLOG_GUIDE.md`)
  - `[MODIFY]` [SKILL.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills/mplan/SKILL.md) (`skills/mplan/SKILL.md`)
  - `[MODIFY]` [PLANNING_GUIDE.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills/mplan/references/PLANNING_GUIDE.md) (`skills/mplan/references/PLANNING_GUIDE.md`)
  - `[MODIFY]` [SKILL.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills/mcontext/SKILL.md) (`skills/mcontext/SKILL.md`)
  - `[MODIFY]` [build-skills.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/build-skills.mjs) (`scripts/build-skills.mjs`)
  - `[MODIFY]` [plugin.json](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/.claude-plugin/plugin.json) (`.claude-plugin/plugin.json`)
  - `[MODIFY]` [marketplace.json](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/.claude-plugin/marketplace.json) (`.claude-plugin/marketplace.json`)
  - `[MODIFY]` [package.json](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/package.json) (`package.json`)
- **Acceptance Criteria**:
  - Complete implementation and verification for Package All Memory Bank Features into Standalone Skills, Plan Archiving & Trickle-Up Archive (v2.1.0)
  - Verify deterministic tests and lint checks for [FEAT-133]

## 4. Verification Plan
### Automated & Deterministic Terminal Verification
```bash
npm run lint:memory
npm test
npm run test:e2e
```

### End-to-End & Sprint Closure Checklist
1. Execute all deterministic test, typecheck, and build commands above with `0` errors.
2. Verify `npm run lint:memory` passes with `< 150 lines` across all `memory-bank/*.md` files.
3. For integration/OAuth tickets, verify live end-to-end provider HTTP requests pass before running `npm run backlog done <ID>`.
4. Record verification proof in `walkthrough.md`, `memory-bank/activeContext.md`, and `memory-bank/progress.md`.
