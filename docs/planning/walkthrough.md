<!-- antigravity-planning-sync -->
# Walkthrough & Verification Proof — Antigravity Memory Bank

> [!TIP]
> **Cumulative Sprint Walkthrough**: Summarizes completed engineering tickets from [`docs/backlog.json`](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/docs/backlog.json), architectural accomplishments from [`memory-bank/activeContext.md`](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/memory-bank/activeContext.md), and deterministic verification proof.

## 1. Executive Summary & Sprint Status
- **Project**: **Antigravity Memory Bank** (Production-tested Three-Tier Memory Bank brick, Zero-Token Backlog Engine, and Antigravity Plugin for autonomous AI pair programming.)
- **Current Phase**: v2.0 Agensi.io Standalone Cross-Agent Skills (`FEAT-125`..`FEAT-129`: 11 self-contained `m*` skills), Unified Canonical Living Docs (`FEAT-121`), Hexagonal `user-profile` Brick (`FEAT-120`), & Correlated 3-Artifact Planning (`27/27` backlog tickets `DONE`).
- **Backlog Completion**: **37 / 40** tickets verified `DONE` (3 in progress, 0 queued).

## 2. Recent Architectural Accomplishments
- **feat(skills): repackage `antigravity-memory-bank` into 11 standalone cross-agent `m*` skills for Agensi.io (`FEAT-125`..`FEAT-129`: `lib/workspace-utils.mjs`, `scripts/build-skills.mjs`, `.claude-plugin/`, standalone isolated E2E tests)**
- **feat(docs): unify `FEAT-121` Canonical Living Documentation Hierarchy & Deep Universal Harvester (`docs/design/DESIGN.md`, `scripts/sync-living-docs.mjs`, `templates/scripts/sync-living-docs.mjs`, `.agents/rules/docs-living-specs.md`, `README.md`)**
- **feat(bricks): extract `bricks/user-profile` Hexagonal Brick (`FEAT-120`) with 4-provider Social OAuth and 3-Tier Pluggable UX/UI**
- **feat(skills): implement executable `/mcontext` (`--context`, `--credits`, `--usage`, `--effort`), `/mclear`, and `/mstart` cross-agent inspectors**
- **feat(organize): implement `FEAT-117` AI-native repository organizer (`lib/repo-organizer.mjs`, `/morganize`) preserving valid `skills-lock.json` manifests**

## 3. Completed & Verified Backlog Tickets (`DONE`)
### ✅ [FEAT-130]: Package all new Memory Bank features into skills *(Verified 2026-11-24)*
- **Summary**: Package all new Memory Bank features into skills
- **Verified Components**: [build-skills.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/build-skills.mjs), [lint-memory.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/lint-memory.mjs), [sync-memory-context.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/sync-memory-context.mjs), [SKILL.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills/mbacklog/SKILL.md)
- **Verified Criterion**: ✓ Implement and verify Package all new Memory Bank features into skills across scripts/build-skills.mjs, scripts/lint-memory.mjs, scripts/sync-memory-context.mjs, skills/mbacklog/SKILL.md
- **Verified Criterion**: ✓ Pass deterministic lint, typecheck, and automated test verification (npm test)

### ✅ [FEAT-129]: Phase D: Validation, Parity & Standalone Skill Isolation Tests *(Verified 2026-11-18)*
- **Summary**: Atomic sub-ticket split from [FEAT-125] (Repackage Memory Bank into 11 Standalone Cross-Agent Skills (Agensi.io)): Phase D: Validation, Parity & Standalone Skill Isolation Tests
- **Verified Components**: [skills](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills), [workspace-utils.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/lib/workspace-utils.mjs), [build-skills.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/build-skills.mjs), [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bin/cli.mjs), [.claude-plugin](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/.claude-plugin)
- **Verified Criterion**: ✓ Complete implementation for Phase D: Validation, Parity & Standalone Skill Isolation Tests
- **Verified Criterion**: ✓ Verify deterministic tests and lint checks for [FEAT-129]

### ✅ [FEAT-128]: Phase C: Thin bin/cli.mjs Compatibility, Cross-Agent Adapters & Docs *(Verified 2026-11-18)*
- **Summary**: Atomic sub-ticket split from [FEAT-125] (Repackage Memory Bank into 11 Standalone Cross-Agent Skills (Agensi.io)): Phase C: Thin bin/cli.mjs Compatibility, Cross-Agent Adapters & Docs
- **Verified Components**: [skills](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills), [workspace-utils.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/lib/workspace-utils.mjs), [build-skills.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/build-skills.mjs), [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bin/cli.mjs), [.claude-plugin](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/.claude-plugin)
- **Verified Criterion**: ✓ Complete implementation for Phase C: Thin bin/cli.mjs Compatibility, Cross-Agent Adapters & Docs
- **Verified Criterion**: ✓ Verify deterministic tests and lint checks for [FEAT-128]

### ✅ [FEAT-127]: Phase B: 11 Self-Contained m* Skills, Packager & Marketplace Manifests *(Verified 2026-11-18)*
- **Summary**: Atomic sub-ticket split from [FEAT-125] (Repackage Memory Bank into 11 Standalone Cross-Agent Skills (Agensi.io)): Phase B: 11 Self-Contained m* Skills, Packager & Marketplace Manifests
- **Verified Components**: [skills](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills), [workspace-utils.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/lib/workspace-utils.mjs), [build-skills.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/build-skills.mjs), [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bin/cli.mjs), [.claude-plugin](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/.claude-plugin)
- **Verified Criterion**: ✓ Complete implementation for Phase B: 11 Self-Contained m* Skills, Packager & Marketplace Manifests
- **Verified Criterion**: ✓ Verify deterministic tests and lint checks for [FEAT-127]

### ✅ [FEAT-126]: Phase A: Cross-Agent Workspace Resolver & Core Library Refactor *(Verified 2026-11-18)*
- **Summary**: Atomic sub-ticket split from [FEAT-125] (Repackage Memory Bank into 11 Standalone Cross-Agent Skills (Agensi.io)): Phase A: Cross-Agent Workspace Resolver & Core Library Refactor
- **Verified Components**: [skills](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills), [workspace-utils.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/lib/workspace-utils.mjs), [build-skills.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/build-skills.mjs), [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bin/cli.mjs), [.claude-plugin](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/.claude-plugin)
- **Verified Criterion**: ✓ Complete implementation for Phase A: Cross-Agent Workspace Resolver & Core Library Refactor
- **Verified Criterion**: ✓ Verify deterministic tests and lint checks for [FEAT-126]

### ✅ [FEAT-125]: Repackage Memory Bank into 11 Standalone Cross-Agent Skills (Agensi.io) *(Verified 2026-11-18)*
- **Summary**: Convert antigravity-memory-bank commands and skills into 11 self-contained m*-prefixed Agent Skills for Agensi.io and 20+ agents while preserving bin/cli.mjs compatibility
- **Verified Components**: [skills](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills), [workspace-utils.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/lib/workspace-utils.mjs), [build-skills.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/build-skills.mjs), [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bin/cli.mjs), [.claude-plugin](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/.claude-plugin)

### ✅ [FEAT-124]: Add per-column and global Sort (Oldest to Newest and vice versa) and manual drag-and-drop / up-down ticket reordering across all Backlog instances *(Verified 2026-10-31)*
- **Verified Components**: [backlog.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/backlog.mjs), [backlog.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/templates/scripts/backlog.mjs)

### ✅ [FEAT-123]: Auto-Execute /clear & /compact Pre-Flight on Every /start Workflow Across All Installed Memory Banks *(Verified 2026-10-30)*
- **Summary**: Modify /start workflow (skills/start/SKILL.md, AGENTS.md, templates/AGENTS.md.tpl, rules/AGENTS.md, scripts/lint-memory.mjs, and bin/cli.mjs) so that every /start invocation automatically executes /clear and /compact pre-flight checkpointing first, and deploy across all installed Memory Banks.
- **Verified Components**: [SKILL.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills/start/SKILL.md), [SKILL.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/.agents/skills/start/SKILL.md), [lint-memory.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/lint-memory.mjs), [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bin/cli.mjs), [AGENTS.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/AGENTS.md), [AGENTS.md.tpl](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/templates/AGENTS.md.tpl), [AGENTS.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/rules/AGENTS.md)

### ✅ [FEAT-122]: Mandatory Plan-to-Backlog Ticket Creation & Atomic Plan Decomposition (backlog split & plan --from-plan) *(Verified 2026-10-26)*
- **Summary**: Enforce that every /plan or implementation_plan.md creates and splits atomic backlog tickets in docs/backlog.json for transparent project management across all installed projects.
- **Verified Components**: [backlog.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/backlog.mjs), [backlog.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/templates/scripts/backlog.mjs), [SKILL.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills/backlog-plan/SKILL.md), [SKILL.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills/backlog-start/SKILL.md), [AGENTS.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/AGENTS.md), [AGENTS.md.tpl](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/templates/AGENTS.md.tpl), [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bin/cli.mjs), [PLANNING_GUIDE.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/docs/PLANNING_GUIDE.md), [BACKLOG_GUIDE.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/docs/BACKLOG_GUIDE.md)

### ✅ [FEAT-121]: Canonical Living Documentation Hierarchy & Deep Universal Harvester (docs/INDEX.md + 4 Pillars) *(Verified 2026-10-23)*
- **Summary**: Unified Canonical Living Documentation Hierarchy & Deep Universal Harvester: every initialized (init), upgraded (upgrade), organized (organize), or synced (docs:sync) repository automatically scaffolds the 9-file living documentation hierarchy inside docs/{architecture,design,quality,operations}/, classifies and consolidates all existing docs/**/*.md specs across the 8 canonical pillars (archiving originals in docs/archive/ and rewriting links repo-wide), non-destructively harvests README.md, SECURITY.md, CHANGELOG.md, and memory-bank/*.md sections, extracts deep codebase routes/schemas/tokens/tests, and bridges deep specs on demand via .agents/rules/docs-living-specs.md (trigger: model_decision).
- **Verified Components**: [docs-synthesizer.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/lib/docs-synthesizer.mjs), [sync-living-docs.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/sync-living-docs.mjs), [sync-living-docs.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/templates/scripts/sync-living-docs.mjs), [repo-organizer.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/lib/repo-organizer.mjs), [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bin/cli.mjs), [backlog.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/backlog.mjs), [sync-memory-context.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/sync-memory-context.mjs), [lint-memory.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/lint-memory.mjs), [docs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/templates/docs), [docs-living-specs.md.tpl](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/templates/rules/docs-living-specs.md.tpl), [cli-e2e.test.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/tests/cli-e2e.test.mjs), [README.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/README.md)
- **Verified Criterion**: ✓ Scaffolds all 9 canonical living documents and .agents/rules/docs-living-specs.md (trigger: model_decision) on init, upgrade, organize, and docs:sync while keeping memory-bank/*.md < 150 lines.
- **Verified Criterion**: ✓ Crawls and classifies all non-preserved docs/**/*.md files across the 8 pillars, merges content with zero loss, archives originals in docs/archive/, and rewrites relative and file:// links repo-wide.
- **Verified Criterion**: ✓ Non-destructively harvests domain sections from README.md, SECURITY.md, CHANGELOG.md, and memory-bank/*.md with clickable provenance links.
- **Verified Criterion**: ✓ Extracts deep codebase facts (Next.js app/**/route.ts methods, Prisma models, SQL CREATE TABLE, mobile OAuth schemes, masked .env* keys, brand tokens, and test suites) and passes 15/15 E2E & contract tests.

### ✅ [FEAT-120]: Phase 1: Extract SnapCal Multi-Platform OAuth, User Profile & Pluggable UX/UI Brick (bricks/user-profile/) *(Verified 2026-10-22)*
- **Summary**: Extract User Profile Management and 4-Provider Social Login (Google, Facebook, Apple, Microsoft) from ../SnapCal into bricks/user-profile/ as a shared, platform-adaptive Hexagonal Brick with a Headless + Design-Token/Slot Theming Engine (ProfileBrandThemePort & ProfileUISlotsPort) across Web, iOS, and Android.
- **Verified Components**: [brick.json](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bricks/user-profile/brick.json), [core](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bricks/user-profile/core), [web](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bricks/user-profile/platforms/web), [ios](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bricks/user-profile/platforms/ios), [android](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bricks/user-profile/platforms/android), [templates](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bricks/user-profile/adapters/templates), [schemas](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bricks/user-profile/schemas), [contract.spec.ts](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bricks/user-profile/testing/contract.spec.ts), [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bin/cli.mjs), [package.json](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/package.json), [brick-governance.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/.agents/rules/brick-governance.md)
- **Verified Criterion**: ✓ Zero hardcoded SnapCal brand styles, hex colors, logos, bundle IDs (com.snapcal), or DB calls inside bricks/user-profile/.
- **Verified Criterion**: ✓ Complete separation of platforms/{web,ios,android}/headless/ and platforms/{web,ios,android}/themed-ui/ powered by ProfileBrandThemePort (--ag-profile-* tokens) and ProfileUISlotsPort.
- **Verified Criterion**: ✓ bin/cli.mjs supports brick list, brick install user-profile [--platforms web,ios,android | --platforms web] [--with-schema], brick upgrade user-profile (preserving repo-local adapters), and brick doctor user-profile.
- **Verified Criterion**: ✓ npm test passes contract.spec.ts for all 4 OAuth providers, profile CRUD, account linking, and theme token injection, and npm run lint:memory passes with 0 violations.

### ✅ [FEAT-119]: Stop the Credit Bleed Controls & Executable Slash-Command Skills (/context, /clear, /effort, /credits, /usage) *(Verified 2026-10-22)*
- **Summary**: Enforce pre-edit /plan gate on complex features/bugs, /effort reasoning tiering, aggressive /clear + /compact + /context pruning after every task, and Google One / Antigravity Overage Toggle disable + /credits & /usage monitoring across GEMINI.md, AGENTS.md, negative-constraints.md, and skills.
- **Verified Components**: [skills](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills), [skills](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/.agents/skills), [lint-memory.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/lint-memory.mjs), [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bin/cli.mjs)

### ✅ [FEAT-118]: Antigravity Native Rule Discovery & model_decision Progressive Disclosure *(Verified 2026-10-22)*
- **Summary**: Eliminate the Silent Discard Trap, Broken Frontmatter Trap (snake_case trigger: model_decision), and Token Bloat Trap (<50-line root AGENTS.md/GEMINI.md without inline @-expansion bloat); bridge memory-bank/*.md via .agents/rules/memory-*.md and lint via scripts/lint-memory.mjs.
- **Verified Components**: [AGENTS.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/AGENTS.md), [rules](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/.agents/rules), [lint-memory.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/lint-memory.mjs), [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bin/cli.mjs)

### ✅ [FEAT-117]: AI-Native Repository & Root Reorganization Engine (organize) *(Verified 2026-10-21)*
- **Summary**: Automatically organize repository root entrypoints, relocate loose root specs/boards into docs/ with git mv and link rewriting, remove redundant CLAUDE.md stubs and clutter, harden .gitignore, and scaffold canonical AI-native directories on fresh and existing projects.
- **Verified Components**: [repo-organizer.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/lib/repo-organizer.mjs), [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bin/cli.mjs), [ingestion-checklist.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/lib/ingestion-checklist.mjs), [cli-e2e.test.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/tests/cli-e2e.test.mjs), [README.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/README.md)

### ✅ [FEAT-116]: Correlated 3-Artifact Antigravity Planning Mode (task.md, implementation_plan.md, walkthrough.md) & /backlog-plan Skill *(Verified 2026-10-21)*
- **Summary**: Integrate Antigravity Planning Mode (Explore -> Plan -> Review -> Execute) across all initialized and upgraded projects, correlating the 3-Artifact Lifecycle (task.md, implementation_plan.md, walkthrough.md) directly with docs/backlog.json and memory-bank/*.md and pre-populating artifacts for existing/advanced projects.
- **Verified Components**: [backlog.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/backlog.mjs), [backlog.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/templates/scripts/backlog.mjs), [SKILL.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills/backlog-plan/SKILL.md), [SKILL.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills/backlog-start/SKILL.md), [PLANNING_GUIDE.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/templates/docs/PLANNING_GUIDE.md), [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bin/cli.mjs), [ingestion-checklist.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/lib/ingestion-checklist.mjs)
- **Verified Criterion**: ✓ Automatically populates and syncs task.md, implementation_plan.md, and walkthrough.md in docs/planning/ and <brainDir>/ from existing backlog and memory-bank context.
- **Verified Criterion**: ✓ Installs /backlog-plan skill (.agents/skills/backlog-plan/SKILL.md) and docs/PLANNING_GUIDE.md on init and upgrade.
- **Verified Criterion**: ✓ Correlates backlog.html cards (📐 Plan button + /api/plan bridge) and /backlog-start with the 3 Planning Mode artifacts.

### ✅ [FEAT-115]: Enforce Strict Live End-to-End Verification Before Ticket Closure Across AGENTS.md & /backlog-start *(Verified 2026-10-18)*
- **Summary**: Upstreamed from SnapCal (commit 0f346ae): enforce non-negotiable Strict End-to-End Verification Before Closure in AGENTS.md and .agents/skills/backlog-start/SKILL.md (Rule 4 + Phase 3 guard) so tickets involving third-party integrations, OAuth providers, or external credentials can NEVER be marked done until live credentials are configured on the server and real provider HTTP requests pass.
- **Verified Components**: [AGENTS.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/AGENTS.md), [AGENTS.md.tpl](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/templates/AGENTS.md.tpl), [AGENTS.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/rules/AGENTS.md), [SKILL.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills/backlog-start/SKILL.md), [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bin/cli.mjs), [ingestion-checklist.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/lib/ingestion-checklist.mjs)
- **Verified Criterion**: ✓ AGENTS.md and templates/AGENTS.md.tpl enforce Strict End-to-End Verification Before Closure.
- **Verified Criterion**: ✓ skills/backlog-start/SKILL.md Rule 4 forbids running npm run backlog done on integration tickets without live server credentials and passing provider HTTP requests.
- **Verified Criterion**: ✓ bin/cli.mjs upgradeMemory injects the mandate into all downstream AGENTS.md formats and passes 10/10 on the Mandatory Baseline Ingestion Checklist across all 5 repositories.

### ✅ [FEAT-114]: On-the-Fly Lifecycle Hooks (.agents/hooks.json), Zero-Manual-Step Memory Registration & 10-Point Mandatory Ingestion Checklist *(Verified 2026-10-18)*
- **Summary**: Eliminate manual memory:sync / memory:upgrade actions when new API keys, MCP servers, skills, rules, repo paths, or architectural decisions are added. Enforce a 10-Point Mandatory Baseline Ingestion Checklist on every init and upgrade, auto-partition AGENTS.md @[...] includes under the 24KB per-rule cap, and wire .agents/hooks.json (SessionStart, PostToolUse, Stop) for real-time on-the-fly synchronization.
- **Verified Components**: [ingestion-checklist.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/lib/ingestion-checklist.mjs), [customizations-scraper.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/lib/customizations-scraper.mjs), [sync-memory-context.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/sync-memory-context.mjs), [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bin/cli.mjs), [AGENTS.md.tpl](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/templates/AGENTS.md.tpl), [AGENTS.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/rules/AGENTS.md)
- **Verified Criterion**: ✓ Zero manual steps required when adding API keys, MCP servers, skills, rules, or repo paths (.agents/hooks.json auto-syncs on SessionStart, PostToolUse, and Stop).
- **Verified Criterion**: ✓ 10-Point Mandatory Baseline Ingestion Checklist runs and passes 10/10 across all installed repositories on init and upgrade.
- **Verified Criterion**: ✓ Automatic <24KB rule shard balancer ensures 100% of memory-bank/*.md files load into Antigravity rules without truncation.

### ✅ [BUG-107]: Pull API Keys, Env Contracts, MCP Server Configs & Customizations into Memory Bank on Init/Upgrade/Sync *(Verified 2026-10-18)*
- **Summary**: API keys (.env*, eas.json, credentials/*.p8, host token files), MCP server configs (~/.gemini/config/mcp_config.json, .mcp.json), and Antigravity customizations (.agents/rules/*, .agents/skills/*, .agents/workflows/*, ~/.gemini/config/hooks.json, ~/.gemini/config/config.json) were not pulled into memory-bank during init, upgrade, or sync. Additionally, bin/cli.mjs ignored positional directory arguments.
- **Verified Components**: [customizations-scraper.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/lib/customizations-scraper.mjs), [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bin/cli.mjs), [sync-memory-context.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/sync-memory-context.mjs), [integrationsAndCustomizations.md.tpl](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/templates/memory-bank/integrationsAndCustomizations.md.tpl), [AGENTS.md.tpl](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/templates/AGENTS.md.tpl), [SKILL.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills/start/SKILL.md)
- **Verified Criterion**: ✓ Automatically indexes all .env* keys, eas.json credentials, host tokens, MCP servers, rules, skills, and hooks into memory-bank/integrationsAndCustomizations.md.
- **Verified Criterion**: ✓ Never commits raw secret literals to Git while giving agents 100% visibility into key names and file paths.
- **Verified Criterion**: ✓ bin/cli.mjs supports positional target directory and upgrades all installed repositories cleanly under <150 lines.

### ✅ [FEAT-113]: Automatic Context & UX/UI .zip Bundle Ingestion in /backlog-start & Backlog Engine *(Verified 2026-10-18)*
- **Summary**: Automatically detect, copy, and unpack attached files (such as UX/UI .zip exports containing DESIGN.md, tokens.json, HTML/Tailwind screens, and mockups) via CLI, Review pane UI, or inline /backlog-start prompts.
- **Verified Components**: [SKILL.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills/backlog-start/SKILL.md), [backlog.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/backlog.mjs), [backlog.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/templates/scripts/backlog.mjs), [backlog-adapter.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/lib/backlog-adapter.mjs)

### ✅ [FEAT-112]: Automated Byte-Parity Check Between scripts/backlog.mjs and templates/scripts/backlog.mjs *(Verified 2026-10-21)*
- **Summary**: Ensure upstream bug fixes to scripts/backlog.mjs never drift from templates/scripts/backlog.mjs distributed to downstream projects.
- **Verified Components**: [lint-memory.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/lint-memory.mjs), [backlog.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/backlog.mjs), [backlog.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/templates/scripts/backlog.mjs)
- **Verified Criterion**: ✓ npm test fails if scripts/backlog.mjs and templates/scripts/backlog.mjs diverge.

### ✅ [FEAT-111]: Automated Zero-Dependency E2E CLI Test Suite (init, upgrade, sync, export, uninstall) *(Verified 2026-10-21)*
- **Summary**: Add an automated smoke test script using node:test and node:assert that exercises init, upgrade, sync, export, and uninstall inside an isolated temporary directory.
- **Verified Components**: [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bin/cli.mjs), [lint-memory.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/lint-memory.mjs)
- **Verified Criterion**: ✓ Tests init, upgrade, sync, export, and uninstall in an isolated temp directory.
- **Verified Criterion**: ✓ Verifies custom memory-bank/*.md domain files are 100% preserved across upgrade.
- **Verified Criterion**: ✓ Passes via npm test.

### ✅ [BUG-106]: Fix Stale _npx Cache, Workspace-Dominance Brain Matching & Sandboxed Kickoff Prompt Clipboard/Bridge *(Verified 2026-10-18)*
- **Summary**: Resolved 3 root causes preventing 100% reliable backlog.html generation on upgrade/init and blocking Kickoff Prompt clipboard copy in sandboxed Review pane iframes: (1) npm cached stale git tarballs in ~/.npm/_npx, (2) flat +200 brain scoring caused multi-project conversations to steal backlog.html writes, and (3) unescaped double quotes in task titles + navigator.clipboard permissions blocked Kickoff Prompt.
- **Verified Components**: [backlog.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/backlog.mjs), [backlog.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/templates/scripts/backlog.mjs), [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bin/cli.mjs)
- **Verified Criterion**: ✓ 100% accurate docs/backlog.html and <brainDir>/backlog.html generation across all 5 colocated projects on init and upgrade.
- **Verified Criterion**: ✓ Kickoff Prompt works reliably on titles with quotes and copies to clipboard inside sandboxed iframes and via native OS pbcopy.

### ✅ [BUG-105]: Prevent MILESTONE-* Items from Being Re-Imported as Duplicate Feature Tasks *(Verified 2026-10-17)*
- **Summary**: Discovered while dogfooding upgrade inside antigravity-memory-bank: checklistItemRegex in lib/backlog-adapter.mjs matched - [x] **MILESTONE-1** in docs/BACKLOG.md and imported it into tasks.
- **Verified Components**: [backlog-adapter.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/lib/backlog-adapter.mjs)
- **Verified Criterion**: ✓ Repeated upgrade runs are 100% idempotent (0 duplicate tasks imported from MILESTONE-* bullets).

### ✅ [BUG-104]: Remove Downstream Project Names & Private Host IPs from Upstream Templates *(Verified 2026-10-17)*
- **Summary**: Trickled up after upstreaming the backlog engine from a downstream repo: hardcoded SnapCal references and Vast.ai host IPs leaked into upstream templates and skills.
- **Verified Components**: [backlog.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/backlog.mjs), [backlog.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/templates/scripts/backlog.mjs), [SKILL.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills/backlog-start/SKILL.md), [SKILL.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills/update-memory/SKILL.md), [AGENTS.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/rules/AGENTS.md), [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bin/cli.mjs)
- **Verified Criterion**: ✓ Zero downstream project names or private host IPs in bin/, skills/, rules/, or templates/.
- **Verified Criterion**: ✓ scripts/backlog.mjs and templates/scripts/backlog.mjs remain byte-identical.

### ✅ [BUG-103]: Fix Active Brain Directory Discovery & Always Render docs/backlog.html *(Verified 2026-10-17)*
- **Summary**: Trickled up when backlog.html was not created in the active session after npm run memory:upgrade: findActiveBrainDir() relied on directory stat.mtimeMs (which does not update when transcript.jsonl is appended) and required backlog.html/task.md to already exist.
- **Verified Components**: [backlog.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/backlog.mjs), [backlog.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/templates/scripts/backlog.mjs)
- **Verified Criterion**: ✓ Accurately targets the active conversation brain directory even in brand-new sessions.
- **Verified Criterion**: ✓ Always writes docs/backlog.html in the project workspace.

### ✅ [BUG-102]: Bypass post-commit Hook During Git Rebase, Cherry-Pick & Merge *(Verified 2026-10-17)*
- **Summary**: Trickled up during branch rebasing: post-commit hook triggered sync-memory-context.mjs mid-rebase, dirtying the working tree and interrupting git rebase.
- **Verified Components**: [post-commit.tpl](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/templates/git/hooks/post-commit.tpl)
- **Verified Criterion**: ✓ post-commit hook exits cleanly as a no-op during rebase, merge, or cherry-pick.

### ✅ [BUG-101]: Preserve Existing Curated Notes Non-Destructively in sync-memory-context.mjs *(Verified 2026-10-17)*
- **Summary**: Trickled up from downstream commit sync: sync-memory-context.mjs previously overwrote manually curated accomplishments in activeContext.md and progress.md.
- **Verified Components**: [sync-memory-context.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/sync-memory-context.mjs)
- **Verified Criterion**: ✓ Existing manual notes in activeContext.md and progress.md are preserved.
- **Verified Criterion**: ✓ Commits are deduplicated by hash.

### ✅ [FEAT-110]: Dogfooding & Strict Upstream Package Isolation Architecture *(Verified 2026-10-17)*
- **Summary**: Dogfood the Three-Tier Memory Bank and Backlog Kanban directly inside antigravity-memory-bank while isolating downstream npx installs via package.json files whitelist and isSelfRepo guards.
- **Verified Components**: [package.json](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/package.json), [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bin/cli.mjs), [.gitignore](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/.gitignore), [README.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/README.md)
- **Verified Criterion**: ✓ npm pack --dry-run includes only the 29 distributable engine files.
- **Verified Criterion**: ✓ isSelfRepo prevents self-overwriting or deleting upstream scripts/.

### ✅ [FEAT-109]: Automated Board & Bug Record Adapter During init / upgrade *(Verified 2026-10-17)*
- **Summary**: Trickled up from upgrading downstream projects with pre-existing markdown boards: automatically discover and migrate MIGRATION_BOARD.md, BACKLOG.md, ROADMAP.md, and BUG_FIX_RECORDS.md into docs/backlog.json.
- **Verified Components**: [backlog-adapter.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/lib/backlog-adapter.mjs), [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bin/cli.mjs)
- **Verified Criterion**: ✓ Automatically migrates existing markdown boards and bug records on init/upgrade.
- **Verified Criterion**: ✓ Renders synchronized docs/BACKLOG.md and backlog.html Kanban immediately.

### ✅ [FEAT-108]: Decoupled Zero-Token Backlog Engine, /backlog-start Skill & Review Pane Kanban *(Verified 2026-10-17)*
- **Summary**: Eliminate the 15k-35k token cost of chat-based task capture via an offline zero-token backlog store (docs/backlog.json), interactive Kanban board (backlog.html), and frugal /backlog-start execution skill.
- **Verified Components**: [backlog.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/backlog.mjs), [backlog.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/templates/scripts/backlog.mjs), [SKILL.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills/backlog-start/SKILL.md), [BACKLOG_GUIDE.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/templates/docs/BACKLOG_GUIDE.md)
- **Verified Criterion**: ✓ Zero-token offline task capture via npm run backlog or Review pane UI.
- **Verified Criterion**: ✓ 1-click /backlog-start <ID> prompt copy and automated sprint closure + work recap.

### ✅ [FEAT-107]: Passive Observer Invariant & Operational Board Separation into docs/ *(Verified 2026-10-17)*
- **Summary**: Trickled up from downstream project usage: codify that memory-bank/*.md is strictly a passive observer baseline (<150 lines) while operational boards live in docs/.
- **Verified Components**: [AGENTS.md.tpl](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/templates/AGENTS.md.tpl), [AGENTS.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/rules/AGENTS.md), [SKILL.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills/update-memory/SKILL.md)
- **Verified Criterion**: ✓ Memory Bank stays <150 lines (~1.5k tokens) as a read-only context baseline.
- **Verified Criterion**: ✓ Operational tickets and bug logs are separated into docs/.

### ✅ [FEAT-106]: Incremental Context Auto-Synchronizer, Git Post-Commit Hook & CI Workflow *(Verified 2026-10-17)*
- **Summary**: Keep memory-bank/activeContext.md and progress.md synchronized automatically on every feat:/fix: git commit and main branch push with zero LLM token usage.
- **Verified Components**: [sync-memory-context.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/sync-memory-context.mjs), [post-commit.tpl](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/templates/git/hooks/post-commit.tpl), [memory-bank-sync.yml.tpl](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/templates/github/workflows/memory-bank-sync.yml.tpl)
- **Verified Criterion**: ✓ Automatically updates last synchronized commit hash and accomplishments on commit.
- **Verified Criterion**: ✓ CI workflow verifies <150-line budget on every push and PR.

### ✅ [FEAT-105]: Automated Historical Context Scraper (Git, Docs & Antigravity Transcripts) *(Verified 2026-10-17)*
- **Summary**: Trickled up from downstream init runs: automatically scrape git commit history, markdown documentation, and ~/.gemini/antigravity/brain/*/transcript.jsonl logs during init.
- **Verified Components**: [context-scraper.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/lib/context-scraper.mjs), [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bin/cli.mjs)
- **Verified Criterion**: ✓ Scrapes git commits, docs/*.md, and Antigravity conversation transcripts.
- **Verified Criterion**: ✓ Populates activeContext.md and progress.md with real project history on day one.

### ✅ [FEAT-104]: Non-Destructive In-Place Upgrade Workflow for Existing Installations *(Verified 2026-10-17)*
- **Summary**: Trickled up from upgrading BinaryDay, RemoveBackGround, and SnapCal: upgrade skills, linters, and hooks in-place while preserving 100% of custom memory-bank/*.md domain documents.
- **Verified Components**: [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bin/cli.mjs)
- **Verified Criterion**: ✓ 100% preservation of existing memory-bank/*.md files.
- **Verified Criterion**: ✓ Upgrades AGENTS.md, skills, and package.json lifecycle scripts.

### ✅ [FEAT-103]: Consolidated Context Export & Zero-Loss Clean Deinstallation *(Verified 2026-10-17)*
- **Summary**: Export project memory to a single consolidated markdown file and tar.gz archive, and run automatic backup before uninstalling Memory Bank files.
- **Verified Components**: [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bin/cli.mjs)
- **Verified Criterion**: ✓ Generates consolidated markdown and .tar.gz archive in ./memory-backups/.
- **Verified Criterion**: ✓ Cleanly removes memory-bank artifacts while preserving custom skills/rules.

### ✅ [FEAT-102]: On-the-Fly CLI Initializer & Universal One-Line Shell Installer *(Verified 2026-10-17)*
- **Summary**: Zero-restart CLI initializer (npx github:johnny-saigon/antigravity-memory-bank init) and curl | bash installer that auto-detects stack, git remotes, and ports.
- **Verified Components**: [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/bin/cli.mjs), [install.sh](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/install.sh)
- **Verified Criterion**: ✓ Activates skills and rules in an open Antigravity IDE window with zero restart.
- **Verified Criterion**: ✓ Auto-detects frontend, backend, database, and port from package.json and .env.

### ✅ [FEAT-101]: Three-Tier Memory Bank Brick, 2-Phase Continuous Cycle & <150-Line Linter *(Verified 2026-10-17)*
- **Summary**: Core Three-Tier Memory Hierarchy (Tier 1 Global, Tier 2 Cluster Invariants, Tier 3 Domain Memory Bank) extracted from production multi-project usage with <150-line budget enforcement and 2-phase continuous session cycling.
- **Verified Components**: [memory-bank](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/templates/memory-bank), [SKILL.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills/start/SKILL.md), [SKILL.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/skills/update-memory/SKILL.md), [lint-memory.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/scripts/lint-memory.mjs), [plugin.json](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_skills/plugin.json)
- **Verified Criterion**: ✓ Enforces <150 lines across all memory-bank/*.md files.
- **Verified Criterion**: ✓ 2-Phase /update-memory closes current milestone and auto-starts next session banner.

## 4. Proof of Verification & Compliance Matrix
| Verification Gate | Command / Artifact | Status |
| :--- | :--- | :--- |
| **Memory Bank Line Budget (`< 150 lines`)** | `npm run lint:memory` | ✅ Verified (`0` violations) |
| **10-Point Baseline Ingestion Checklist** | `npx antigravity-memory-bank upgrade` | ✅ `10/10` Passed |
| **3-Artifact Planning Correlation** | `docs/planning/{task,implementation_plan,walkthrough}.md` | ✅ Synchronized (37/40 Done) |
| **Automated Verification Command** | `npm run lint:memory` | ✅ Configured & Active |
| **Automated Verification Command** | `npm test` | ✅ Configured & Active |
| **Automated Verification Command** | `npm run test:e2e` | ✅ Configured & Active |
