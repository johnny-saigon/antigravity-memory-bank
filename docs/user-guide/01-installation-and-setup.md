# Part 1: Installation & Use of the Memory Bank with AGY Projects 🛠️

> **Navigation**: [📘 User Guide Home](../USER_GUIDE.md) · **Part 1: Installation & Setup** · [Part 2: Project Management →](02-project-management-infrastructure.md) · [Part 3: AI & NotebookLM →](03-ai-workflows-and-notebooklm.md)

This chapter covers everything needed to install, configure, upgrade, and maintain **Antigravity Memory Bank** across a single AGY project, linked Git worktrees, or an entire multi-repository fleet without ever risking your project's own files.

---

## 1. Prerequisites & One-Time Antigravity Setup

Before installing the Memory Bank into your first repository:

1. **Runtime**: Node.js `>= 18.0.0` (`node -v`) and Git.
2. **Disable the Overage Toggle (Recommended)**: In **Google One / Antigravity Settings**, turn **OFF** **"Toggle for overage"**. This enforces a hard stop at your 20x baseline quota instead of silently burning paid top-up credits.
3. **Tier 1 Global Config (`~/.gemini/GEMINI.md`, `< 50` lines)**: Keep only universal developer policies here (language preferences, Conventional Commits, verification gates, non-interactive shell flags, and credit frugality). Never put project-specific schemas, ports, or business logic in `~/.gemini/GEMINI.md`.

---

## 2. Installing into a New or Existing AGY Project (`init`)

Run the cache-safe one-liner from your project root:

```bash
# Interactive setup (prompts for project metadata & stack defaults):
npx -y github:johnny-saigon/antigravity-memory-bank init

# Headless CI / instant setup (auto-detects package.json, .env, git remote & history):
npx -y github:johnny-saigon/antigravity-memory-bank init -y --commit

# Keep existing root files untouched during initial bootstrap:
npx -y github:johnny-saigon/antigravity-memory-bank init -y --no-organize

# Install as a namespaced Antigravity plugin (.agents/plugins/memory-bank/):
npx -y github:johnny-saigon/antigravity-memory-bank init --as-plugin -y
```

### What `init` Automatically Discovers & Installs
During `init`, the CLI scrapes your `package.json`, `.env*` (masking secrets), Git history, MCP server configs, and existing task boards, then verifies installation with the **10-Point Baseline Ingestion Checklist**:

| Directory / File | Purpose | Hard Guardrail |
| :--- | :--- | :--- |
| `AGENTS.md` | Lean root agent entrypoint (stack, commands, mandates, links) | Strictly `< 50` lines · `0` `@[...]` inline expansions |
| `.agents/rules/*.md` | Tier 2 invariants (`infra.md`, `negative-constraints.md`, `testing-paradigm.md`, `docs-living-specs.md`, `brick-governance.md`) + `memory-*.md` bridges | Valid snake_case YAML frontmatter (`trigger: model_decision` + `description`) |
| `.agents/skills/*/SKILL.md` | Slash-command skills (`/start`, `/start-all`, `/notebooklm`, `/backlog-add`, `/backlog-plan`, `/backlog-start`, `/update-memory`, `/context`, `/clear`, `/effort`, `/credits`, `/usage`) | Also synced to `~/.gemini/config/skills/` |
| `.agents/hooks.json` & `.git/hooks/post-commit` | Automatic zero-manual-step lifecycle sync (`SessionStart`, `PostToolUse`, `Stop`) | Never mutates Git staging index |
| `memory-bank/*.md` | Tier 3 passive project memory (`projectbrief`, `productContext`, `systemPatterns`, `infrastructureInvariants`, `integrationsAndCustomizations`, `activeContext`, `progress`) | Strictly `< 150` lines per file · **Passive Observer** |
| `scripts/*.mjs` | Zero-dependency engines (`backlog.mjs`, `lint-memory.mjs`, `sync-memory-context.mjs`, `sync-living-docs.mjs`, `notebooklm-advisor.mjs`) | Pure Node.js ES Modules (`0` npm runtime deps) |
| `docs/` | `backlog.json`, `INDEX.md`, 4-Pillar Living Docs, `USER_GUIDE.md` + `user-guide/01..03.md` (fresh `init` only) | `docs/backlog.html` is ephemeral & git-ignored |

---

## 3. Defeating Antigravity's 3 Native Discovery Traps

Naive `memory-bank/` folders silently fail in Antigravity due to three platform quirks. `antigravity-memory-bank` prevents and lints all three automatically:

| Trap | Why It Fails in Antigravity | How Memory Bank Prevents It |
| :--- | :--- | :--- |
| **1. Silent Discard Trap** | Antigravity only auto-discovers root `AGENTS.md`, `GEMINI.md`, and top-level `.agents/rules/*.md` files. Standalone `memory-bank/*.md` files and nested `.agents/rules/<subdir>/` folders are ignored unless indexed. | Bridges `memory-bank/*.md` via top-level `.agents/rules/memory-*.md` files and auto-registers nested rule directories in `.agents/rules.json`. |
| **2. Broken Frontmatter Trap** | Missing YAML frontmatter or camelCase (`modelDecision`) causes Antigravity to drop the rule silently. | Enforces strict snake_case `trigger: model_decision` + `description: "..."` via `npm run memory:sync` and `npm run lint:memory`. |
| **3. Token Bloat Trap** | Using `@[Label](memory-bank/...)` inline includes inside root `AGENTS.md` injects 15 KB–30 KB on every turn. | Enforces `< 50` lines and `0` `@[...]` inline expansions in `AGENTS.md`; domain memory loads on demand via `model_decision`. |

### Adding Your Own Custom Domain Rules
Create any `.md` file at the top level of `.agents/rules/` with valid YAML frontmatter:

```markdown
---
trigger: model_decision
description: "Apply whenever modifying Stripe webhooks, billing schemas, or subscription state transitions."
---
# Billing Domain Invariants
- Always verify webhook signatures with raw request buffers before JSON parsing.
- All price IDs are read from environment variables; never hardcode live Stripe IDs.
```

Then verify active rules and token footprint anytime inside chat with **`/context`** or via terminal with **`npm run lint:memory`**.

---

## 4. Zero-Manual-Step Auto-Sync & Pre-Authenticated Integrations

- **Automatic Lifecycle Sync**: `.agents/hooks.json` (`SessionStart`, `PostToolUse`, `Stop`) and `.git/hooks/post-commit` run `node scripts/sync-memory-context.mjs --quiet` automatically so recent commits, repo topology, and customizations stay fresh without manual copy-paste.
- **Pre-Authenticated MCPs & Credentials (`integrationsAndCustomizations.md`)**: `memory-bank/integrationsAndCustomizations.md` inventories your project's masked `.env*` keys, host token files (`~/.github_token`, `~/.stripe_token`, etc.), and active MCP servers (`✅ AUTHENTICATED`). Antigravity reads this index directly instead of redundantly asking you for tokens or logins.
- **Passive Observer Invariant**: `memory-bank/*.md` stores distilled architectural truth and completed milestones (`< 150` lines/file). Active tickets, sprint boards, and action items **never** live inside `memory-bank/*.md`—they live in `docs/backlog.json` (see [Part 2](02-project-management-infrastructure.md)).

---

## 5. Upgrading, Linked Git Worktrees & Multi-Repo Fleet Operations

### Single-Project In-Place Upgrade
```bash
npm run memory:upgrade
# Or directly:
npx -y github:johnny-saigon/antigravity-memory-bank upgrade -y
```
Upgrading refreshes `scripts/*.mjs`, `.agents/skills/*/SKILL.md`, and Tier 2 rule templates while **preserving 100% of your `memory-bank/*.md` domain files and `docs/backlog.json`**.

### Linked Git Worktrees & Fleet Management
If your repository uses linked Git worktrees (`git worktree add ...`), `upgrade` automatically detects and propagates Memory Bank script/skill updates to all linked worktrees while keeping each worktree's branch backlog isolated.

Across multiple repositories on your machine, manage the entire fleet from `antigravity-memory-bank`:

```bash
# List all discovered Main repos + linked Git worktrees:
npx antigravity-memory-bank fleet status

# Upgrade every repo & worktree in the fleet non-intrusively:
npx antigravity-memory-bank fleet upgrade -y --no-trickle-up

# Run global /start-all pre-flight across the entire fleet:
npx antigravity-memory-bank fleet start
```

### 🛡️ Immutable Project Repository Non-Intrusiveness Rule (`FEAT-156`)
> [!IMPORTANT]
> `upgrade`, `fleet upgrade`, and background sync hooks (`sync-memory-context.mjs`, `sync-living-docs.mjs`, `backlog.mjs`) **NEVER**:
> - Move, archive (`docs/archive/`), delete, or overwrite your project's root files (`DESIGN_SYSTEM.md`, `PROMPT_PLAYBOOK.md`, `README.md`, or custom non-template `AGENTS.md`).
> - Scaffold uninvited `docs/*` files (such as `docs/USER_GUIDE.md` or `docs/INDEX.md`) into existing repositories during `upgrade`.
> - Mutate your Git staging index unless you explicitly pass `--commit`.

---

## 6. Safe Context Export & Clean Deinstallation

```bash
# Archive all memory, rules, skills, and backlog into ./memory-backups/ (.md + .tar.gz):
npm run memory:export

# Export context first, then cleanly remove all Memory Bank files & npm scripts:
npm run memory:uninstall
```
Your custom `AGENTS.md` directives (marked with `### PROJECT_CUSTOM_DIRECTIVES` or non-template headers) and `memory-backups/` archives are always preserved.
