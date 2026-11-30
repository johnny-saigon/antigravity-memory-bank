---
name: mcontext
description: Token budget linter, cross-agent progressive-disclosure rule auditor, credit/usage telemetry inspector, and reasoning effort controller (/mcontext). Use to verify <150-line memory files, <=50-line root directives, token costs, or set low/medium/high effort budgets.
license: MIT
compatibility: Requires Node.js >= 18 for bundled script. Compatible with Claude Code, Cursor, GitHub Copilot, Codex, Antigravity, and any Agent Skills client.
metadata:
  author: johnny-saigon
  version: "2.1.0"
  category: context-optimization
  tags: linter,token-budget,progressive-disclosure,effort,telemetry,agy-models
---

# Memory Linter, Context Telemetry & Effort Controller (`/mcontext`)

Deterministic zero-token inspector and linter covering line budgets, cross-agent rule discovery (`AGENTS.md`, `CLAUDE.md`, `.agents/rules/`, `.claude/rules/`, `.cursor/rules/`, `.github/instructions/`), token drain telemetry, and reasoning effort profiles.

> **Bundled Script Location**: Locate `<skill_dir>` (the directory containing this `SKILL.md`) and run `node "<skill_dir>/scripts/mcontext.mjs" ...` from the target project root (or `node scripts/lint-memory.mjs ...` if installed).

---

## Modes & Commands

### 1. Audit Memory Budgets & Progressive Disclosure Rules (Default)
Checks `< 150 lines` per `memory-bank/*.md`, `<= 50 lines` on root `AGENTS.md` (with `0` inline `@[...](memory-bank/...)` bloat), valid rule frontmatter, and canonical living docs links:
```bash
node "<skill_dir>/scripts/mcontext.mjs"
```

### 2. Active Context & Per-Turn Token Footprint (`--context`)
Displays always-on root overhead vs. deferred progressive rules, `memory-bank/*.md` sizes, and installed cross-agent skills:
```bash
node "<skill_dir>/scripts/mcontext.mjs" --context
```

### 3. Credit Drain, 3-Family AGY Model Roster & Session Usage Telemetry (`--credits` / `--usage`)
Reports per-turn baseline vs. progressive-disclosure savings, active session delta, active ticket, and overage-protection checklist. See [CREDITS_CHEATSHEET.md](references/CREDITS_CHEATSHEET.md) for the full 3-family AGY model roster (Google Gemini Pool 1, External Partner Models Pool 2, Google Orchestrators) and Two-Stage Split Routing:
```bash
node "<skill_dir>/scripts/mcontext.mjs" --credits
node "<skill_dir>/scripts/mcontext.mjs" --usage
```

### 4. Set or Auto-Detect Reasoning Effort Tier (`--effort`)
Persists and enforces turn budgets (`low <= 4 turns`, `medium <= 6 turns`, `high <= 8 turns` + mandatory pre-edit plan):
```bash
node "<skill_dir>/scripts/mcontext.mjs" --effort low     # Boilerplate UI, copy, CSS, simple CRUD
node "<skill_dir>/scripts/mcontext.mjs" --effort medium  # Standard feature or single-file bug
node "<skill_dir>/scripts/mcontext.mjs" --effort high    # Complex state, concurrency, architecture
node "<skill_dir>/scripts/mcontext.mjs" --effort auto    # Auto-derive from active backlog ticket
```
