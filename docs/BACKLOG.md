# Antigravity Memory Bank — Development & Backlog Board

This board tracks active development tickets, feature backlogs, architecture initiatives, and sprint milestones for Antigravity Memory Bank.

---

## 1. Active Feature Backlog

### FEAT-101: Three-Tier Memory Bank Brick, 2-Phase Continuous Cycle & <150-Line Linter
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `templates/memory-bank/`, `skills/start/SKILL.md`, `skills/update-memory/SKILL.md`, `scripts/lint-memory.mjs`, `plugin.json`
- **Description:** Core Three-Tier Memory Hierarchy (Tier 1 Global, Tier 2 Cluster Invariants, Tier 3 Domain Memory Bank) extracted from production multi-project usage with <150-line budget enforcement and 2-phase continuous session cycling.
- **Technical Specification:**
  Provide 6 modular memory templates, /start and /update-memory skills, and automated line-budget linter.
- **Acceptance Criteria:**
  - [x] Enforces <150 lines across all memory-bank/*.md files.
  - [x] 2-Phase /update-memory closes current milestone and auto-starts next session banner.

---

### FEAT-102: On-the-Fly CLI Initializer & Universal One-Line Shell Installer
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `bin/cli.mjs`, `install.sh`
- **Description:** Zero-restart CLI initializer (npx github:johnny-saigon/antigravity-memory-bank init) and curl | bash installer that auto-detects stack, git remotes, and ports.
- **Technical Specification:**
  Support interactive and headless (-y --commit) initialization and plugin mode (--as-plugin).
- **Acceptance Criteria:**
  - [x] Activates skills and rules in an open Antigravity IDE window with zero restart.
  - [x] Auto-detects frontend, backend, database, and port from package.json and .env.

---

### FEAT-103: Consolidated Context Export & Zero-Loss Clean Deinstallation
- **Status:** Completed (`DONE`)
- **Priority:** Medium
- **Components:** `bin/cli.mjs`
- **Description:** Export project memory to a single consolidated markdown file and tar.gz archive, and run automatic backup before uninstalling Memory Bank files.
- **Technical Specification:**
  Implement export and uninstall commands in bin/cli.mjs with ./memory-backups/ archival.
- **Acceptance Criteria:**
  - [x] Generates consolidated markdown and .tar.gz archive in ./memory-backups/.
  - [x] Cleanly removes memory-bank artifacts while preserving custom skills/rules.

---

### FEAT-104: Non-Destructive In-Place Upgrade Workflow for Existing Installations
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `bin/cli.mjs`
- **Description:** Trickled up from upgrading BinaryDay, RemoveBackGround, and SnapCal: upgrade skills, linters, and hooks in-place while preserving 100% of custom memory-bank/*.md domain documents.
- **Technical Specification:**
  Implement upgrade command in bin/cli.mjs that detects existing project title and health probes without overwriting memory-bank/*.md.
- **Acceptance Criteria:**
  - [x] 100% preservation of existing memory-bank/*.md files.
  - [x] Upgrades AGENTS.md, skills, and package.json lifecycle scripts.

---

### FEAT-105: Automated Historical Context Scraper (Git, Docs & Antigravity Transcripts)
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `lib/context-scraper.mjs`, `bin/cli.mjs`
- **Description:** Trickled up from downstream init runs: automatically scrape git commit history, markdown documentation, and ~/.gemini/antigravity/brain/*/transcript.jsonl logs during init.
- **Technical Specification:**
  Extract recent accomplishments, completed milestones, and pending tasks from git, docs, and brain transcripts to populate initial memory-bank/*.md files.
- **Acceptance Criteria:**
  - [x] Scrapes git commits, docs/*.md, and Antigravity conversation transcripts.
  - [x] Populates activeContext.md and progress.md with real project history on day one.

---

### FEAT-106: Incremental Context Auto-Synchronizer, Git Post-Commit Hook & CI Workflow
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/sync-memory-context.mjs`, `templates/git/hooks/post-commit.tpl`, `templates/github/workflows/memory-bank-sync.yml.tpl`
- **Description:** Keep memory-bank/activeContext.md and progress.md synchronized automatically on every feat:/fix: git commit and main branch push with zero LLM token usage.
- **Technical Specification:**
  Install post-commit git hook, incremental sync script, and GitHub Actions workflow.
- **Acceptance Criteria:**
  - [x] Automatically updates last synchronized commit hash and accomplishments on commit.
  - [x] CI workflow verifies <150-line budget on every push and PR.

---

### FEAT-107: Passive Observer Invariant & Operational Board Separation into docs/
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `templates/AGENTS.md.tpl`, `rules/AGENTS.md`, `skills/update-memory/SKILL.md`
- **Description:** Trickled up from downstream project usage: codify that memory-bank/*.md is strictly a passive observer baseline (<150 lines) while operational boards live in docs/.
- **Technical Specification:**
  Update agent directives and skills to prohibit active ticket management inside memory-bank/*.md.
- **Acceptance Criteria:**
  - [x] Memory Bank stays <150 lines (~1.5k tokens) as a read-only context baseline.
  - [x] Operational tickets and bug logs are separated into docs/.

---

### FEAT-108: Decoupled Zero-Token Backlog Engine, /backlog-start Skill & Review Pane Kanban
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/backlog.mjs`, `templates/scripts/backlog.mjs`, `skills/backlog-start/SKILL.md`, `templates/docs/BACKLOG_GUIDE.md`
- **Description:** Eliminate the 15k-35k token cost of chat-based task capture via an offline zero-token backlog store (docs/backlog.json), interactive Kanban board (backlog.html), and frugal /backlog-start execution skill.
- **Technical Specification:**
  Implement CRUD CLI commands, interactive dark-mode HTML Kanban board with live local HTTP save bridge, and 3-phase /backlog-start skill.
- **Acceptance Criteria:**
  - [x] Zero-token offline task capture via npm run backlog or Review pane UI.
  - [x] 1-click /backlog-start <ID> prompt copy and automated sprint closure + work recap.

---

### FEAT-109: Automated Board & Bug Record Adapter During init / upgrade
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `lib/backlog-adapter.mjs`, `bin/cli.mjs`
- **Description:** Trickled up from upgrading downstream projects with pre-existing markdown boards: automatically discover and migrate MIGRATION_BOARD.md, BACKLOG.md, ROADMAP.md, and BUG_FIX_RECORDS.md into docs/backlog.json.
- **Technical Specification:**
  Parse markdown task headers, checklists, and milestones into structured docs/backlog.json entries without duplicates.
- **Acceptance Criteria:**
  - [x] Automatically migrates existing markdown boards and bug records on init/upgrade.
  - [x] Renders synchronized docs/BACKLOG.md and backlog.html Kanban immediately.

---

### FEAT-110: Dogfooding & Strict Upstream Package Isolation Architecture
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `package.json`, `bin/cli.mjs`, `.gitignore`, `README.md`
- **Description:** Dogfood the Three-Tier Memory Bank and Backlog Kanban directly inside antigravity-memory-bank while isolating downstream npx installs via package.json files whitelist and isSelfRepo guards.
- **Technical Specification:**
  Add files whitelist to package.json, detect isSelfRepo in bin/cli.mjs, and git-ignore ephemeral docs/backlog.html.
- **Acceptance Criteria:**
  - [x] npm pack --dry-run includes only the 29 distributable engine files.
  - [x] isSelfRepo prevents self-overwriting or deleting upstream scripts/.

---

### BUG-101: Preserve Existing Curated Notes Non-Destructively in sync-memory-context.mjs
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/sync-memory-context.mjs`
- **Description:** Trickled up from downstream commit sync: sync-memory-context.mjs previously overwrote manually curated accomplishments in activeContext.md and progress.md.
- **Technical Specification:**
  Prepend newly detected git commits above existing bullets and deduplicate by short commit hash.
- **Acceptance Criteria:**
  - [x] Existing manual notes in activeContext.md and progress.md are preserved.
  - [x] Commits are deduplicated by hash.

---

### BUG-102: Bypass post-commit Hook During Git Rebase, Cherry-Pick & Merge
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `templates/git/hooks/post-commit.tpl`
- **Description:** Trickled up during branch rebasing: post-commit hook triggered sync-memory-context.mjs mid-rebase, dirtying the working tree and interrupting git rebase.
- **Technical Specification:**
  Check for rebase-merge, rebase-apply, MERGE_HEAD, and CHERRY_PICK_HEAD in .git/ before executing post-commit memory sync.
- **Acceptance Criteria:**
  - [x] post-commit hook exits cleanly as a no-op during rebase, merge, or cherry-pick.

---

### BUG-103: Fix Active Brain Directory Discovery & Always Render docs/backlog.html
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/backlog.mjs`, `templates/scripts/backlog.mjs`
- **Description:** Trickled up when backlog.html was not created in the active session after npm run memory:upgrade: findActiveBrainDir() relied on directory stat.mtimeMs (which does not update when transcript.jsonl is appended) and required backlog.html/task.md to already exist.
- **Technical Specification:**
  Score brain directories by workspace path references inside .system_generated/logs/transcript.jsonl, use transcript.jsonl mtimeMs for recency, and always write docs/backlog.html alongside <brainDir>/backlog.html.
- **Acceptance Criteria:**
  - [x] Accurately targets the active conversation brain directory even in brand-new sessions.
  - [x] Always writes docs/backlog.html in the project workspace.

---

### BUG-104: Remove Downstream Project Names & Private Host IPs from Upstream Templates
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/backlog.mjs`, `templates/scripts/backlog.mjs`, `skills/backlog-start/SKILL.md`, `skills/update-memory/SKILL.md`, `rules/AGENTS.md`, `bin/cli.mjs`
- **Description:** Trickled up after upstreaming the backlog engine from a downstream repo: hardcoded SnapCal references and Vast.ai host IPs leaked into upstream templates and skills.
- **Technical Specification:**
  Resolve project title dynamically from docs/backlog.json or path.basename(ROOT) and codify generic upstream template rules in rules/AGENTS.md.
- **Acceptance Criteria:**
  - [x] Zero downstream project names or private host IPs in bin/, skills/, rules/, or templates/.
  - [x] scripts/backlog.mjs and templates/scripts/backlog.mjs remain byte-identical.

---

### BUG-105: Prevent MILESTONE-* Items from Being Re-Imported as Duplicate Feature Tasks
- **Status:** Completed (`DONE`)
- **Priority:** Medium
- **Components:** `lib/backlog-adapter.mjs`
- **Description:** Discovered while dogfooding upgrade inside antigravity-memory-bank: checklistItemRegex in lib/backlog-adapter.mjs matched - [x] **MILESTONE-1** in docs/BACKLOG.md and imported it into tasks.
- **Technical Specification:**
  Filter out MILESTONE-* IDs and existingMilestoneIds in sectionRegex and checklistItemRegex loops in lib/backlog-adapter.mjs.
- **Acceptance Criteria:**
  - [x] Repeated upgrade runs are 100% idempotent (0 duplicate tasks imported from MILESTONE-* bullets).

---

### BUG-106: Fix Stale _npx Cache, Workspace-Dominance Brain Matching & Sandboxed Kickoff Prompt Clipboard/Bridge
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/backlog.mjs`, `templates/scripts/backlog.mjs`, `bin/cli.mjs`
- **Description:** Resolved 3 root causes preventing 100% reliable backlog.html generation on upgrade/init and blocking Kickoff Prompt clipboard copy in sandboxed Review pane iframes: (1) npm cached stale git tarballs in ~/.npm/_npx, (2) flat +200 brain scoring caused multi-project conversations to steal backlog.html writes, and (3) unescaped double quotes in task titles + navigator.clipboard permissions blocked Kickoff Prompt.
- **Technical Specification:**
  Auto-clean _npx cache on exit and in package.json scripts, use workspace-dominance scoring in findTargetBrainDirs(), pre-render cards server-side with quote-safe kickoffTask(id), and implement 4-layer synchronous execCommand('copy') + top auto-selected prompt bar + local native pbcopy bridge on 127.0.0.1:4199.
- **Acceptance Criteria:**
  - [x] 100% accurate docs/backlog.html and <brainDir>/backlog.html generation across all 5 colocated projects on init and upgrade.
  - [x] Kickoff Prompt works reliably on titles with quotes and copies to clipboard inside sandboxed iframes and via native OS pbcopy.

---

### FEAT-113: Automatic Context & UX/UI .zip Bundle Ingestion in /backlog-start & Backlog Engine
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `skills/backlog-start/SKILL.md`, `scripts/backlog.mjs`, `templates/scripts/backlog.mjs`, `lib/backlog-adapter.mjs`
- **Description:** Automatically detect, copy, and unpack attached files (such as UX/UI .zip exports containing DESIGN.md, tokens.json, HTML/Tailwind screens, and mockups) via CLI, Review pane UI, or inline /backlog-start prompts.
- **Technical Specification:**
  Automatically detect, copy, and unpack attached files (such as UX/UI .zip exports containing DESIGN.md, tokens.json, HTML/Tailwind screens, and mockups) via CLI, Review pane UI, or inline /backlog-start prompts.

---

### BUG-107: Pull API Keys, Env Contracts, MCP Server Configs & Customizations into Memory Bank on Init/Upgrade/Sync
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `lib/customizations-scraper.mjs`, `bin/cli.mjs`, `scripts/sync-memory-context.mjs`, `templates/memory-bank/integrationsAndCustomizations.md.tpl`, `templates/AGENTS.md.tpl`, `skills/start/SKILL.md`
- **Description:** API keys (.env*, eas.json, credentials/*.p8, host token files), MCP server configs (~/.gemini/config/mcp_config.json, .mcp.json), and Antigravity customizations (.agents/rules/*, .agents/skills/*, .agents/workflows/*, ~/.gemini/config/hooks.json, ~/.gemini/config/config.json) were not pulled into memory-bank during init, upgrade, or sync. Additionally, bin/cli.mjs ignored positional directory arguments.
- **Technical Specification:**
  Create lib/customizations-scraper.mjs and embed standalone sync in scripts/sync-memory-context.mjs to generate memory-bank/integrationsAndCustomizations.md (<150 lines, masking raw secret literals while preserving key names, file paths, non-secret IDs, MCP tools, rules, skills, and hooks), wire into init/upgrade/sync in bin/cli.mjs, support positional targetDir, and redeploy across all installed instances.
- **Acceptance Criteria:**
  - [x] Automatically indexes all .env* keys, eas.json credentials, host tokens, MCP servers, rules, skills, and hooks into memory-bank/integrationsAndCustomizations.md.
  - [x] Never commits raw secret literals to Git while giving agents 100% visibility into key names and file paths.
  - [x] bin/cli.mjs supports positional target directory and upgrades all installed repositories cleanly under <150 lines.

---

### FEAT-114: On-the-Fly Lifecycle Hooks (.agents/hooks.json), Zero-Manual-Step Memory Registration & 10-Point Mandatory Ingestion Checklist
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `lib/ingestion-checklist.mjs`, `lib/customizations-scraper.mjs`, `scripts/sync-memory-context.mjs`, `bin/cli.mjs`, `templates/AGENTS.md.tpl`, `rules/AGENTS.md`
- **Description:** Eliminate manual memory:sync / memory:upgrade actions when new API keys, MCP servers, skills, rules, repo paths, or architectural decisions are added. Enforce a 10-Point Mandatory Baseline Ingestion Checklist on every init and upgrade, auto-partition AGENTS.md @[...] includes under the 24KB per-rule cap, and wire .agents/hooks.json (SessionStart, PostToolUse, Stop) for real-time on-the-fly synchronization.
- **Technical Specification:**
  Create lib/ingestion-checklist.mjs to verify all 10 baseline pillars at init/upgrade time, install .agents/hooks.json (SessionStart, PostToolUse, Stop -> scripts/sync-memory-context.mjs --quiet --hook), update AGENTS.md Mandate #3 for immediate on-the-fly registration of pertinent facts, and balance @[...] includes across AGENTS.md and .agents/rules/memory-context.md (<24KB).
- **Acceptance Criteria:**
  - [x] Zero manual steps required when adding API keys, MCP servers, skills, rules, or repo paths (.agents/hooks.json auto-syncs on SessionStart, PostToolUse, and Stop).
  - [x] 10-Point Mandatory Baseline Ingestion Checklist runs and passes 10/10 across all installed repositories on init and upgrade.
  - [x] Automatic <24KB rule shard balancer ensures 100% of memory-bank/*.md files load into Antigravity rules without truncation.

---

### FEAT-115: Enforce Strict Live End-to-End Verification Before Ticket Closure Across AGENTS.md & /backlog-start
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `AGENTS.md`, `templates/AGENTS.md.tpl`, `rules/AGENTS.md`, `skills/backlog-start/SKILL.md`, `bin/cli.mjs`, `lib/ingestion-checklist.mjs`
- **Description:** Upstreamed from SnapCal (commit 0f346ae): enforce non-negotiable Strict End-to-End Verification Before Closure in AGENTS.md and .agents/skills/backlog-start/SKILL.md (Rule 4 + Phase 3 guard) so tickets involving third-party integrations, OAuth providers, or external credentials can NEVER be marked done until live credentials are configured on the server and real provider HTTP requests pass.
- **Technical Specification:**
  Add Mandate 6 (Strict End-to-End Verification Before Closure) to AGENTS.md, templates/AGENTS.md.tpl, rules/AGENTS.md, and bin/cli.mjs upgradeMemory; add Rule 4 and Phase 3 closure guard to skills/backlog-start/SKILL.md; verify in Check #6 of lib/ingestion-checklist.mjs; and trickle down to all 5 installed Memory Bank repositories.
- **Acceptance Criteria:**
  - [x] AGENTS.md and templates/AGENTS.md.tpl enforce Strict End-to-End Verification Before Closure.
  - [x] skills/backlog-start/SKILL.md Rule 4 forbids running npm run backlog done on integration tickets without live server credentials and passing provider HTTP requests.
  - [x] bin/cli.mjs upgradeMemory injects the mandate into all downstream AGENTS.md formats and passes 10/10 on the Mandatory Baseline Ingestion Checklist across all 5 repositories.

---

### FEAT-116: Correlated 3-Artifact Antigravity Planning Mode (task.md, implementation_plan.md, walkthrough.md) & /backlog-plan Skill
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/backlog.mjs`, `templates/scripts/backlog.mjs`, `skills/backlog-plan/SKILL.md`, `skills/backlog-start/SKILL.md`, `templates/docs/PLANNING_GUIDE.md`, `bin/cli.mjs`, `lib/ingestion-checklist.mjs`
- **Description:** Integrate Antigravity Planning Mode (Explore -> Plan -> Review -> Execute) across all initialized and upgraded projects, correlating the 3-Artifact Lifecycle (task.md, implementation_plan.md, walkthrough.md) directly with docs/backlog.json and memory-bank/*.md and pre-populating artifacts for existing/advanced projects.
- **Technical Specification:**
  Generate and synchronize task.md (4 task groups), implementation_plan.md (Goal Description, User Review Required, Proposed Changes, Verification Plan), and walkthrough.md in both docs/planning/ and session brain directories; add npm run backlog plan [ID], /api/plan bridge endpoint, and Plan button in backlog.html; install /backlog-plan skill and docs/PLANNING_GUIDE.md on init/upgrade; verify in Check #8 of lib/ingestion-checklist.mjs.
- **Acceptance Criteria:**
  - [x] Automatically populates and syncs task.md, implementation_plan.md, and walkthrough.md in docs/planning/ and <brainDir>/ from existing backlog and memory-bank context.
  - [x] Installs /backlog-plan skill (.agents/skills/backlog-plan/SKILL.md) and docs/PLANNING_GUIDE.md on init and upgrade.
  - [x] Correlates backlog.html cards (📐 Plan button + /api/plan bridge) and /backlog-start with the 3 Planning Mode artifacts.

---

### FEAT-117: AI-Native Repository & Root Reorganization Engine (organize)
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `lib/repo-organizer.mjs`, `bin/cli.mjs`, `lib/ingestion-checklist.mjs`, `tests/cli-e2e.test.mjs`, `README.md`
- **Description:** Automatically organize repository root entrypoints, relocate loose root specs/boards into docs/ with git mv and link rewriting, remove redundant CLAUDE.md stubs and clutter, harden .gitignore, and scaffold canonical AI-native directories on fresh and existing projects.
- **Technical Specification:**
  Automatically organize repository root entrypoints, relocate loose root specs/boards into docs/ with git mv and link rewriting, remove redundant CLAUDE.md stubs and clutter, harden .gitignore, and scaffold canonical AI-native directories on fresh and existing projects.

---

### FEAT-118: Antigravity Native Rule Discovery & model_decision Progressive Disclosure
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `AGENTS.md`, `.agents/rules/`, `scripts/lint-memory.mjs`, `bin/cli.mjs`
- **Description:** Eliminate the Silent Discard Trap, Broken Frontmatter Trap (snake_case trigger: model_decision), and Token Bloat Trap (<50-line root AGENTS.md/GEMINI.md without inline @-expansion bloat); bridge memory-bank/*.md via .agents/rules/memory-*.md and lint via scripts/lint-memory.mjs.
- **Technical Specification:**
  Eliminate the Silent Discard Trap, Broken Frontmatter Trap (snake_case trigger: model_decision), and Token Bloat Trap (<50-line root AGENTS.md/GEMINI.md without inline @-expansion bloat); bridge memory-bank/*.md via .agents/rules/memory-*.md and lint via scripts/lint-memory.mjs.

---

### FEAT-119: Stop the Credit Bleed Controls & Executable Slash-Command Skills (/context, /clear, /effort, /credits, /usage)
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `skills/`, `.agents/skills/`, `scripts/lint-memory.mjs`, `bin/cli.mjs`
- **Description:** Enforce pre-edit /plan gate on complex features/bugs, /effort reasoning tiering, aggressive /clear + /compact + /context pruning after every task, and Google One / Antigravity Overage Toggle disable + /credits & /usage monitoring across GEMINI.md, AGENTS.md, negative-constraints.md, and skills.
- **Technical Specification:**
  Enforce pre-edit /plan gate on complex features/bugs, /effort reasoning tiering, aggressive /clear + /compact + /context pruning after every task, and Google One / Antigravity Overage Toggle disable + /credits & /usage monitoring across GEMINI.md, AGENTS.md, negative-constraints.md, and skills.

---

### FEAT-120: Phase 1: Extract SnapCal Multi-Platform OAuth, User Profile & Pluggable UX/UI Brick (bricks/user-profile/)
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `bricks/user-profile/brick.json`, `bricks/user-profile/core/`, `bricks/user-profile/platforms/web/`, `bricks/user-profile/platforms/ios/`, `bricks/user-profile/platforms/android/`, `bricks/user-profile/adapters/templates/`, `bricks/user-profile/schemas/`, `bricks/user-profile/testing/contract.spec.ts`, `bin/cli.mjs`, `package.json`, `.agents/rules/brick-governance.md`
- **Attachments:** `docs/PHASE_1_EXTRACT_SNAPCAL_AUTH_PROFILE_BRICK.md`
- **Description:** Extract User Profile Management and 4-Provider Social Login (Google, Facebook, Apple, Microsoft) from ../SnapCal into bricks/user-profile/ as a shared, platform-adaptive Hexagonal Brick with a Headless + Design-Token/Slot Theming Engine (ProfileBrandThemePort & ProfileUISlotsPort) across Web, iOS, and Android.
- **Technical Specification:**
  Implement bricks/user-profile/ (core ports, 4 OAuth verifiers, account linking, GDPR/App Store 5.1.1(v) revocation & Meta data-deletion, ProfileLifecycleEventPort, i18n dictionary, canonical SQL/Prisma schemas, Day-1 mock OAuth adapter, headless + themed-ui for Web/iOS/Android, contract.spec.ts) and add brick list/install/upgrade/doctor commands (--platforms web,ios,android | --platforms web, --with-schema) to bin/cli.mjs.
- **Acceptance Criteria:**
  - [x] Zero hardcoded SnapCal brand styles, hex colors, logos, bundle IDs (com.snapcal), or DB calls inside bricks/user-profile/.
  - [x] Complete separation of platforms/{web,ios,android}/headless/ and platforms/{web,ios,android}/themed-ui/ powered by ProfileBrandThemePort (--ag-profile-* tokens) and ProfileUISlotsPort.
  - [x] bin/cli.mjs supports brick list, brick install user-profile [--platforms web,ios,android | --platforms web] [--with-schema], brick upgrade user-profile (preserving repo-local adapters), and brick doctor user-profile.
  - [x] npm test passes contract.spec.ts for all 4 OAuth providers, profile CRUD, account linking, and theme token injection, and npm run lint:memory passes with 0 violations.

---

### FEAT-121: Canonical Living Documentation Hierarchy & Deep Universal Harvester (docs/INDEX.md + 4 Pillars)
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `lib/docs-synthesizer.mjs`, `scripts/sync-living-docs.mjs`, `templates/scripts/sync-living-docs.mjs`, `lib/repo-organizer.mjs`, `bin/cli.mjs`, `scripts/backlog.mjs`, `scripts/sync-memory-context.mjs`, `scripts/lint-memory.mjs`, `templates/docs/`, `templates/rules/docs-living-specs.md.tpl`, `tests/cli-e2e.test.mjs`, `README.md`
- **Attachments:** `docs/attachments/FEAT-121/STANDARD_DOCS_HIERARCHY_SPEC.md`
- **Description:** Unified Canonical Living Documentation Hierarchy & Deep Universal Harvester: every initialized (init), upgraded (upgrade), organized (organize), or synced (docs:sync) repository automatically scaffolds the 9-file living documentation hierarchy inside docs/{architecture,design,quality,operations}/, classifies and consolidates all existing docs/**/*.md specs across the 8 canonical pillars (archiving originals in docs/archive/ and rewriting links repo-wide), non-destructively harvests README.md, SECURITY.md, CHANGELOG.md, and memory-bank/*.md sections, extracts deep codebase routes/schemas/tokens/tests, and bridges deep specs on demand via .agents/rules/docs-living-specs.md (trigger: model_decision).
- **Technical Specification:**
  Implement scripts/sync-living-docs.mjs (and templates/scripts/sync-living-docs.mjs) combining 9 canonical living templates (docs/INDEX.md, LOGICAL_ARCHITECTURE.md, TECHNICAL_ARCHITECTURE.md, SECURITY_AND_COMPLIANCE.md, UX_BRIEF.md, BRAND_BOOK.md, TEST_PLAN_AND_SUITES.md, BUG_FIX_RECORDS.md, MIGRATION_AND_RELEASE_LOG.md) with the 8-pillar weighted Markdown classifier (classifyMarkdownDocument), non-destructive in-place repo/memory-bank harvester (harvestInPlaceRepoKnowledge), and deep codebase AST/regex harvesters (Next.js App Router route.ts, Pages API, Fastify/Express, Prisma models, SQL CREATE TABLE, Zod schemas, mobile Info.plist/AndroidManifest.xml OAuth schemes, masked .env* keys, CSS/Tailwind tokens, and test suites).
- **Acceptance Criteria:**
  - [x] Scaffolds all 9 canonical living documents and .agents/rules/docs-living-specs.md (trigger: model_decision) on init, upgrade, organize, and docs:sync while keeping memory-bank/*.md < 150 lines.
  - [x] Crawls and classifies all non-preserved docs/**/*.md files across the 8 pillars, merges content with zero loss, archives originals in docs/archive/, and rewrites relative and file:// links repo-wide.
  - [x] Non-destructively harvests domain sections from README.md, SECURITY.md, CHANGELOG.md, and memory-bank/*.md with clickable provenance links.
  - [x] Extracts deep codebase facts (Next.js app/**/route.ts methods, Prisma models, SQL CREATE TABLE, mobile OAuth schemes, masked .env* keys, brand tokens, and test suites) and passes 15/15 E2E & contract tests.

---

### FEAT-122: Mandatory Plan-to-Backlog Ticket Creation & Atomic Plan Decomposition (backlog split & plan --from-plan)
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/backlog.mjs`, `templates/scripts/backlog.mjs`, `skills/backlog-plan/SKILL.md`, `skills/backlog-start/SKILL.md`, `AGENTS.md`, `templates/AGENTS.md.tpl`, `bin/cli.mjs`, `docs/PLANNING_GUIDE.md`, `docs/BACKLOG_GUIDE.md`
- **Description:** Enforce that every /plan or implementation_plan.md creates and splits atomic backlog tickets in docs/backlog.json for transparent project management across all installed projects.
- **Technical Specification:**
  Enforce that every /plan or implementation_plan.md creates and splits atomic backlog tickets in docs/backlog.json for transparent project management across all installed projects.

---

### FEAT-123: Auto-Execute /clear & /compact Pre-Flight on Every /start Workflow Across All Installed Memory Banks
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `skills/start/SKILL.md`, `.agents/skills/start/SKILL.md`, `scripts/lint-memory.mjs`, `bin/cli.mjs`, `AGENTS.md`, `templates/AGENTS.md.tpl`, `rules/AGENTS.md`
- **Description:** Modify /start workflow (skills/start/SKILL.md, AGENTS.md, templates/AGENTS.md.tpl, rules/AGENTS.md, scripts/lint-memory.mjs, and bin/cli.mjs) so that every /start invocation automatically executes /clear and /compact pre-flight checkpointing first, and deploy across all installed Memory Banks.
- **Technical Specification:**
  Modify /start workflow (skills/start/SKILL.md, AGENTS.md, templates/AGENTS.md.tpl, rules/AGENTS.md, scripts/lint-memory.mjs, and bin/cli.mjs) so that every /start invocation automatically executes /clear and /compact pre-flight checkpointing first, and deploy across all installed Memory Banks.

---

### FEAT-124: Add per-column and global Sort (Oldest to Newest and vice versa) and manual drag-and-drop / up-down ticket reordering across all Backlog instances
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/backlog.mjs`, `templates/scripts/backlog.mjs`

---

### FEAT-125: Verbose AGY Model Roster, Quota-Pool & Ticket Quality-to-Credit ROI Engine
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/lint-memory.mjs`, `tests/cli-e2e.test.mjs`
- **Description:** Evolve scripts/lint-memory.mjs (--effort, --credits, --usage, --context, --advise) with all 27 deployed AGY models (Google Gemini 3.8/4, Google Orchestrators, External Claude 5.5 / GPT-OSS 120B), xhigh effort tier, Two-Stage Split Model Routing, Dual Quota-Pool balancing, and Backlog-First planning economics.
- **Technical Specification:**
  Evolve scripts/lint-memory.mjs (--effort, --credits, --usage, --context, --advise) with all 27 deployed AGY models (Google Gemini 3.8/4, Google Orchestrators, External Claude 5.5 / GPT-OSS 120B), xhigh effort tier, Two-Stage Split Model Routing, Dual Quota-Pool balancing, and Backlog-First planning economics.

---

### FEAT-126: Interactive Kanban Credit-Saving & AGY Model Advisor UI and CLI
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/backlog.mjs`, `templates/scripts/backlog.mjs`
- **Description:** Add per-card AGY Model & Quality-to-Credit ROI pills, interactive Save Credits & AGY Model Advisor modal, Quick-Add live ROI banner, and npm run backlog advise CLI across scripts/backlog.mjs and templates/scripts/backlog.mjs.
- **Technical Specification:**
  Add per-card AGY Model & Quality-to-Credit ROI pills, interactive Save Credits & AGY Model Advisor modal, Quick-Add live ROI banner, and npm run backlog advise CLI across scripts/backlog.mjs and templates/scripts/backlog.mjs.

---

### FEAT-127: Verbose Credit-Saving Skills, Prescriptive Footer, Living Guides & Cross-Repo Rollout
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `skills/effort/SKILL.md`, `skills/credits/SKILL.md`, `skills/usage/SKILL.md`, `skills/start/SKILL.md`, `skills/backlog-plan/SKILL.md`, `skills/backlog-start/SKILL.md`, `AGENTS.md`, `templates/AGENTS.md.tpl`, `rules/AGENTS.md`, `docs/BACKLOG_GUIDE.md`, `docs/PLANNING_GUIDE.md`, `README.md`
- **Description:** Upgrade all credit/planning skills, AGENTS directives (<50 lines), living guides, and README with verbose AGY model routing and ticket-first motivation, then deploy upgrade across all installed Memory Bank repos.
- **Technical Specification:**
  Upgrade all credit/planning skills, AGENTS directives (<50 lines), living guides, and README with verbose AGY model routing and ticket-first motivation, then deploy upgrade across all installed Memory Bank repos.

---

### FEAT-128: Add Credits CheatSheet (docs/CREDITS_CHEATSHEET.md) to Memory Bank & Deploy to All Projects
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `docs/CREDITS_CHEATSHEET.md`, `templates/docs/CREDITS_CHEATSHEET.md`, `bin/cli.mjs`, `scripts/lint-memory.mjs`, `AGENTS.md`, `templates/AGENTS.md.tpl`, `rules/AGENTS.md`
- **Description:** Create a well-designed, UX-polished Credits CheatSheet covering AGY's 3 deployed model families (Google Gemini, External Partner, Google Orchestrators), Dual Quota-Pool balancing, Two-Stage Split Routing, and Backlog-First economics; wire into init/upgrade and deploy to all installed Memory Bank projects.
- **Technical Specification:**
  Create a well-designed, UX-polished Credits CheatSheet covering AGY's 3 deployed model families (Google Gemini, External Partner, Google Orchestrators), Dual Quota-Pool balancing, Two-Stage Split Routing, and Backlog-First economics; wire into init/upgrade and deploy to all installed Memory Bank projects.

---

### FEAT-129: Enforce Identical Canonical Backlog Kanban Design Across All Projects & Harden backlog-adapter Schema Normalization
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `lib/backlog-adapter.mjs`, `scripts/backlog.mjs`, `templates/scripts/backlog.mjs`, `tests/cli-e2e.test.mjs`, `docs/quality/BUG_FIX_RECORDS.md`
- **Description:** Fix TypeError in lib/backlog-adapter.mjs when existing docs/backlog.json uses tickets[] or omits milestones[] (which aborted upgrade before rendering backlog.html in SnapMail and Design Engineering Website), unify SSR/client card ROI rendering in scripts/backlog.mjs, auto-prune duplicate non-canonical backlog_kanban.html/root backlog.html artifacts, and re-render identical Kanban boards across all 10 projects.
- **Technical Specification:**
  Fix TypeError in lib/backlog-adapter.mjs when existing docs/backlog.json uses tickets[] or omits milestones[] (which aborted upgrade before rendering backlog.html in SnapMail and Design Engineering Website), unify SSR/client card ROI rendering in scripts/backlog.mjs, auto-prune duplicate non-canonical backlog_kanban.html/root backlog.html artifacts, and re-render identical Kanban boards across all 10 projects.

---

### FEAT-130: Add 4th READY (Planned) Column to Backlog Kanban with Auto-Promotion on /backlog-plan & Split
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/backlog.mjs`, `templates/scripts/backlog.mjs`
- **Description:** Evolve the Backlog Kanban into a 4-column board (To-Do / Backlog -> Ready (Planned) -> In Progress / QA -> Completed (Done)) with auto-promotion to status:ready on plan/split, drag-and-drop, per-column sort, filter pill, and CLI ready command.
- **Technical Specification:**
  Evolve the Backlog Kanban into a 4-column board (To-Do / Backlog -> Ready (Planned) -> In Progress / QA -> Completed (Done)) with auto-promotion to status:ready on plan/split, drag-and-drop, per-column sort, filter pill, and CLI ready command.

---

### FEAT-131: Integrate To-Do -> Ready -> In Progress Lifecycle into Save Credits & AGY Model ROI Engine
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/lint-memory.mjs`, `scripts/backlog.mjs`, `templates/scripts/backlog.mjs`
- **Description:** Add ready status validation in lint-memory.mjs, make Credit ROI advisor status-aware (Stage A frontier planning for unplanned todo vs Stage B workhorse model-downgrade trigger for ready tickets), and add 4-column workflow guide to Save Credits modal.
- **Technical Specification:**
  Add ready status validation in lint-memory.mjs, make Credit ROI advisor status-aware (Stage A frontier planning for unplanned todo vs Stage B workhorse model-downgrade trigger for ready tickets), and add 4-column workflow guide to Save Credits modal.

---

### FEAT-132: Update Credits CheatSheet, Guides, Skills, E2E Tests & Deploy 4-Column Kanban Across All 10 Projects
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `docs/CREDITS_CHEATSHEET.md`, `templates/docs/CREDITS_CHEATSHEET.md`, `docs/BACKLOG_GUIDE.md`, `docs/PLANNING_GUIDE.md`, `skills/backlog-plan/SKILL.md`, `skills/backlog-start/SKILL.md`, `tests/cli-e2e.test.mjs`
- **Description:** Document the 4-column To-Do -> Ready -> In Progress -> Done credit-saving workflow across CheatSheet, guides, and skills, add E2E tests, verify 15/15 parity, and deploy to all 10 installed Memory Bank projects.
- **Technical Specification:**
  Document the 4-column To-Do -> Ready -> In Progress -> Done credit-saving workflow across CheatSheet, guides, and skills, add E2E tests, verify 15/15 parity, and deploy to all 10 installed Memory Bank projects.

---

### FEAT-133: Add /backlog-add Skill (TO DO Auto-Annotation Only) & Direct-to-READY /backlog-plan Invariant
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `skills/backlog-add/SKILL.md`, `scripts/backlog.mjs`, `bin/cli.mjs`, `scripts/lint-memory.mjs`, `AGENTS.md`
- **Description:** Create /backlog-add skill strictly for TO DO auto-annotation (0 plan/code credits), add autoAnnotateTicket() in scripts/backlog.mjs, and enforce that /backlog-plan creates/plans directly into READY and never auto-jumps to IN PROGRESS.
- **Technical Specification:**
  Create /backlog-add skill strictly for TO DO auto-annotation (0 plan/code credits), add autoAnnotateTicket() in scripts/backlog.mjs, and enforce that /backlog-plan creates/plans directly into READY and never auto-jumps to IN PROGRESS.

---

### FEAT-134: Add Interactive PLAN (TO DO -> READY) & CODE (READY -> IN PROGRESS) Model-Selector Modals + Symmetric Drag-and-Drop Triggers
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/backlog.mjs`, `templates/scripts/backlog.mjs`
- **Description:** Add PLAN button on TO DO cards and CODE button on READY cards, build #modelSelectorModal ranking credit-optimal AGY models, and wire symmetric drag-and-drop triggers (TO DO -> READY opens PLAN model selector; READY -> IN PROGRESS opens CODE model selector) committing status transitions only after model selection.
- **Technical Specification:**
  Add PLAN button on TO DO cards and CODE button on READY cards, build #modelSelectorModal ranking credit-optimal AGY models, and wire symmetric drag-and-drop triggers (TO DO -> READY opens PLAN model selector; READY -> IN PROGRESS opens CODE model selector) committing status transitions only after model selection.

---

### FEAT-135: Add Chat-Side Model Switching (swarm model + ask_question), Update CheatSheet & Roll Out Across All 10 Projects
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `skills/backlog-plan/SKILL.md`, `skills/backlog-start/SKILL.md`, `docs/CREDITS_CHEATSHEET.md`, `docs/BACKLOG_GUIDE.md`, `tests/cli-e2e.test.mjs`
- **Description:** Support --model switching via swarm(action:'model') and ask_question fallback in /backlog-plan and /backlog-start, document all 5 workflows in CREDITS_CHEATSHEET.md and BACKLOG_GUIDE.md, add E2E tests, and deploy to all 10 projects.
- **Technical Specification:**
  Support --model switching via swarm(action:'model') and ask_question fallback in /backlog-plan and /backlog-start, document all 5 workflows in CREDITS_CHEATSHEET.md and BACKLOG_GUIDE.md, add E2E tests, and deploy to all 10 projects.

---

### FEAT-136: Automatic Ad-Hoc /plan → READY (After Design Review Display) & READY → IN PROGRESS (On Proceed)
- **Status:** Completed (`DONE`)
- **Priority:** Medium
- **Components:** `scripts/backlog.mjs`, `templates/scripts/backlog.mjs`, `scripts/sync-memory-context.mjs`, `templates/scripts/sync-memory-context.mjs`, `skills/backlog-plan/SKILL.md`, `.agents/skills/backlog-plan/SKILL.md`, `AGENTS.md`, `templates/AGENTS.md.tpl`, `rules/AGENTS.md`, `tests/cli-e2e.test.mjs`
- **Description:** Enable seamless Kanban tracking for **ad-hoc `/plan` questions or changes** without breaking Antigravity's native blue **Proceed** button:
- **Technical Specification:**
  Enable seamless Kanban tracking for **ad-hoc `/plan` questions or changes** without breaking Antigravity's native blue **Proceed** button:
- **Acceptance Criteria:**
  - [x] Complete implementation and verification for Automatic Ad-Hoc /plan → READY (After Design Review Display) & READY → IN PROGRESS (On Proceed)
  - [x] Verify deterministic tests and lint checks for [FEAT-136]

---

### FEAT-137: Repackage antigravity-memory-bank into 11 Standalone Cross-Agent Skills (Agensi.io)
- **Status:** Completed (`DONE`)
- **Priority:** Medium
- **Components:** `bin/cli.mjs`, `scripts/backlog.mjs`, `scripts/sync-memory-context.mjs`, `scripts/sync-living-docs.mjs`, `scripts/lint-memory.mjs`, `skills/<name>/`, `scripts/*.mjs`, `skills/*/SKILL.md`, `lib/repo-organizer.mjs`, `skills/m*/`, `scripts/minit.mjs`, `scripts/mstart.mjs`, `scripts/msync.mjs`, `scripts/mclear.mjs`, `scripts/mcontext.mjs`
- **Description:** Repackage the **antigravity-memory-bank** project into **11 cohesive, self-contained, `m*`-prefixed Agent Skills** (`minit`, `mstart`, `msync`, `mclear`, `mcontext`, `mbacklog`, `mplan`, `msprint`, `mdocs`, `morganize`, `mbrick`) conforming to the open **Agent Skills (`agentskills.io`)** and **`npx skills` / Agensi.io** specification so each skill can be lis
- **Technical Specification:**
  Repackage the **antigravity-memory-bank** project into **11 cohesive, self-contained, `m*`-prefixed Agent Skills** (`minit`, `mstart`, `msync`, `mclear`, `mcontext`, `mbacklog`, `mplan`, `msprint`, `mdocs`, `morganize`, `mbrick`) conforming to the open **Agent Skills (`agentskills.io`)** and **`npx skills` / Agensi.io** specification so each skill can be lis
- **Acceptance Criteria:**
  - [x] Complete implementation and verification for Repackage antigravity-memory-bank into 11 Standalone Cross-Agent Skills (Agensi.io)
  - [x] Verify deterministic tests and lint checks for [FEAT-137]

---

### FEAT-138: ### [FEAT-138] READY Ticket Examination Modal — Full Implementation Plan Viewer, Credit/Model Details & Direct 💻 Code Button (HIGH)
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `bricks/user-profile/platforms/web/themed-ui/AvatarCropUploadModal.tsx`, `docs/PLANNING_GUIDE.md`, `docs/planning/implementation_plan.md`, `docs/quality/TEST_PLAN_AND_SUITES.md`
- **Description:** ### [FEAT-138] READY Ticket Examination Modal — Full Implementation Plan Viewer, Credit/Model Details & Direct 💻 Code Button (HIGH)
- **Technical Specification:**
  ### [FEAT-138] READY Ticket Examination Modal — Full Implementation Plan Viewer, Credit/Model Details & Direct 💻 Code Button (HIGH)
- **Acceptance Criteria:**
  - [x] Complete implementation and verification for ### [FEAT-138] READY Ticket Examination Modal — Full Implementation Plan Viewer, Credit/Model Details & Direct 💻 Code Button (HIGH)
  - [x] Verify deterministic tests and lint checks for [FEAT-138]

---

### FEAT-139: ### [FEAT-139] Partial-Done Residual Sub-Ticket Creation (a, b, c Children), Collapsed Parent in IN PROGRESS & Collapsible Open Children (HIGH)
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Description:** ### [FEAT-139] Partial-Done Residual Sub-Ticket Creation (a, b, c Children), Collapsed Parent in IN PROGRESS & Collapsible Open Children (HIGH)
- **Technical Specification:**
  ### [FEAT-139] Partial-Done Residual Sub-Ticket Creation (a, b, c Children), Collapsed Parent in IN PROGRESS & Collapsible Open Children (HIGH)
- **Acceptance Criteria:**
  - [x] Complete implementation and verification for ### [FEAT-139] Partial-Done Residual Sub-Ticket Creation (a, b, c Children), Collapsed Parent in IN PROGRESS & Collapsible Open Children (HIGH)
  - [x] Verify deterministic tests and lint checks for [FEAT-139]

---

### FEAT-140: ### [FEAT-140] Strict 4-Stage Kanban State Machine, stage-plan CLI & Live Activity Badges (🧠 Planning... / ⏳ Awaiting Proceed / ⚡ Coding Live...) (HIGH)
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Description:** ### [FEAT-140] Strict 4-Stage Kanban State Machine, stage-plan CLI & Live Activity Badges (🧠 Planning... / ⏳ Awaiting Proceed / ⚡ Coding Live...) (HIGH)
- **Technical Specification:**
  ### [FEAT-140] Strict 4-Stage Kanban State Machine, stage-plan CLI & Live Activity Badges (🧠 Planning... / ⏳ Awaiting Proceed / ⚡ Coding Live...) (HIGH)
- **Acceptance Criteria:**
  - [x] Complete implementation and verification for ### [FEAT-140] Strict 4-Stage Kanban State Machine, stage-plan CLI & Live Activity Badges (🧠 Planning... / ⏳ Awaiting Proceed / ⚡ Coding Live...) (HIGH)
  - [x] Verify deterministic tests and lint checks for [FEAT-140]

---

### BUG-109: ### [BUG-109] Zero-Skip Proceed Hook (git status Fallback) & Mandatory Turn-1 State Transition Rules (HIGH)
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Description:** ### [BUG-109] Zero-Skip Proceed Hook (git status Fallback) & Mandatory Turn-1 State Transition Rules (HIGH)
- **Technical Specification:**
  ### [BUG-109] Zero-Skip Proceed Hook (git status Fallback) & Mandatory Turn-1 State Transition Rules (HIGH)
- **Acceptance Criteria:**
  - [x] Complete implementation and verification for ### [BUG-109] Zero-Skip Proceed Hook (git status Fallback) & Mandatory Turn-1 State Transition Rules (HIGH)
  - [x] Verify deterministic tests and lint checks for [BUG-109]

---

### FEAT-141: Explicit Worktree Fleet Installation & Upgrade Reporting Across All Main & Linked Worktrees
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Description:** Explicit Worktree Fleet Installation & Upgrade Reporting Across All Main & Linked Worktrees
- **Technical Specification:**
  Explicit Worktree Fleet Installation & Upgrade Reporting Across All Main & Linked Worktrees
- **Acceptance Criteria:**
  - [x] Implement and verify Explicit Worktree Fleet Installation & Upgrade Reporting Across All Main & Linked Worktrees
  - [x] Pass deterministic lint, typecheck, and automated test verification (npm test)

---

### BUG-110: ### [BUG-110] Sandbox <brainDir>/backlog.html Fallback in findTargetBrainDirs() & Worktree Roster Badge (HIGH)
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/backlog.mjs`, `docs/BACKLOG.md`, `docs/backlog.html`, `docs/backlog.json`
- **Description:** ### [BUG-110] Sandbox <brainDir>/backlog.html Fallback in findTargetBrainDirs() & Worktree Roster Badge (HIGH)
- **Technical Specification:**
  ### [BUG-110] Sandbox <brainDir>/backlog.html Fallback in findTargetBrainDirs() & Worktree Roster Badge (HIGH)
- **Acceptance Criteria:**
  - [x] Complete implementation and verification for ### [BUG-110] Sandbox <brainDir>/backlog.html Fallback in findTargetBrainDirs() & Worktree Roster Badge (HIGH)
  - [x] Verify deterministic tests and lint checks for [BUG-110]

---

### FEAT-142: Upstream Trickle-Up Fix Harvester: Auto-Accept johnny-saigon Fixes & Create TO DO Notification Tickets for External Authors
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Description:** Upstream Trickle-Up Fix Harvester: Auto-Accept johnny-saigon Fixes & Create TO DO Notification Tickets for External Authors
- **Technical Specification:**
  Upstream Trickle-Up Fix Harvester: Auto-Accept johnny-saigon Fixes & Create TO DO Notification Tickets for External Authors
- **Acceptance Criteria:**
  - [x] Implement and verify Upstream Trickle-Up Fix Harvester: Auto-Accept johnny-saigon Fixes & Create TO DO Notification Tickets for External Authors
  - [x] Add both a non-regression unit/component test and an E2E test verifying the fix

---

### FEAT-143: Isolated TO DO Column Click-to-Add Idea Modal (Zero-Token /backlog-add Without Disturbing Active Turn)
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/backlog.mjs`, `bricks/user-profile/platforms/web/themed-ui/AvatarCropUploadModal.tsx`, `docs/BACKLOG.md`, `docs/backlog.html`
- **Description:** Isolated TO DO Column Click-to-Add Idea Modal (Zero-Token /backlog-add Without Disturbing Active Turn)
- **Technical Specification:**
  Isolated TO DO Column Click-to-Add Idea Modal (Zero-Token /backlog-add Without Disturbing Active Turn)
- **Acceptance Criteria:**
  - [x] Implement and verify Isolated TO DO Column Click-to-Add Idea Modal (Zero-Token /backlog-add Without Disturbing Active Turn) across scripts/backlog.mjs, bricks/user-profile/platforms/web/themed-ui/AvatarCropUploadModal.tsx, docs/BACKLOG.md, docs/backlog.html
  - [x] Pass deterministic lint, typecheck, and automated test verification (npm test)

---

### BUG-112: Fix TO DO Modal Voice Capture with PlayTask-Parity Gemini/Whisper ASR, Host-Mic Iframe Fallback & Bridge v1.8.0 Restart
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `bricks/user-profile/platforms/android/headless/CredentialManagerOAuthBridge.kt`, `bricks/user-profile/platforms/web/themed-ui/AvatarCropUploadModal.tsx`, `docs/planning/task.md`
- **Description:** Fix TO DO Modal Voice Capture with PlayTask-Parity Gemini/Whisper ASR, Host-Mic Iframe Fallback & Bridge v1.8.0 Restart
- **Technical Specification:**
  Fix TO DO Modal Voice Capture with PlayTask-Parity Gemini/Whisper ASR, Host-Mic Iframe Fallback & Bridge v1.8.0 Restart
- **Acceptance Criteria:**
  - [x] Implement and verify Fix TO DO Modal Voice Capture with PlayTask-Parity Gemini/Whisper ASR, Host-Mic Iframe Fallback & Bridge v1.8.0 Restart across bricks/user-profile/platforms/android/headless/CredentialManagerOAuthBridge.kt, bricks/user-profile/platforms/web/themed-ui/AvatarCropUploadModal.tsx, docs/planning/task.md
  - [x] Add both a non-regression unit/component test and an E2E test verifying the fix

---

### FEAT-144: AGY-Correlated Branding & Native Record Audio Vector Icon in TO DO Idea Modal & Kanban UI
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `bricks/user-profile/platforms/ios/headless/NativeSocialOAuthCoordinator.swift`, `bricks/user-profile/platforms/web/themed-ui/AvatarCropUploadModal.tsx`, `docs/archive/BUG_FIX_RECORDS.md`, `docs/quality/BUG_FIX_RECORDS.md`
- **Description:** AGY-Correlated Branding & Native Record Audio Vector Icon in TO DO Idea Modal & Kanban UI
- **Technical Specification:**
  AGY-Correlated Branding & Native Record Audio Vector Icon in TO DO Idea Modal & Kanban UI
- **Acceptance Criteria:**
  - [x] Implement and verify AGY-Correlated Branding & Native Record Audio Vector Icon in TO DO Idea Modal & Kanban UI across bricks/user-profile/platforms/ios/headless/NativeSocialOAuthCoordinator.swift, bricks/user-profile/platforms/web/themed-ui/AvatarCropUploadModal.tsx, docs/archive/BUG_FIX_RECORDS.md, docs/quality/BUG_FIX_RECORDS.md
  - [x] Pass deterministic lint, typecheck, and automated test verification (npm test)

---

### FEAT-145: Universal Opened-Ticket PLAN NOW & CODE NOW Modal Actions, High-Effort Execution Badge & 100% Fleet/Brain Sync
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/sync-living-docs.mjs`, `scripts/sync-memory-context.mjs`, `bricks/user-profile/platforms/web/themed-ui/AvatarCropUploadModal.tsx`, `docs/PLANNING_GUIDE.md`
- **Description:** Universal Opened-Ticket PLAN NOW & CODE NOW Modal Actions, High-Effort Execution Badge & 100% Fleet/Brain Sync
- **Technical Specification:**
  Universal Opened-Ticket PLAN NOW & CODE NOW Modal Actions, High-Effort Execution Badge & 100% Fleet/Brain Sync
- **Acceptance Criteria:**
  - [x] Implement and verify Universal Opened-Ticket PLAN NOW & CODE NOW Modal Actions, High-Effort Execution Badge & 100% Fleet/Brain Sync across scripts/sync-living-docs.mjs, scripts/sync-memory-context.mjs, bricks/user-profile/platforms/web/themed-ui/AvatarCropUploadModal.tsx, docs/PLANNING_GUIDE.md
  - [x] Pass deterministic lint, typecheck, and automated test verification (npm test)

---

### FEAT-146: Multi-Ticket Selection on TO DO & READY Columns with Google Orchestrator Simultaneous Batch Plan/Code Execution
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `bricks/user-profile/core/oauth/google.verifier.ts`
- **Description:** Multi-Ticket Selection on TO DO & READY Columns with Google Orchestrator Simultaneous Batch Plan/Code Execution
- **Technical Specification:**
  Multi-Ticket Selection on TO DO & READY Columns with Google Orchestrator Simultaneous Batch Plan/Code Execution
- **Acceptance Criteria:**
  - [x] Implement and verify Multi-Ticket Selection on TO DO & READY Columns with Google Orchestrator Simultaneous Batch Plan/Code Execution across bricks/user-profile/core/oauth/google.verifier.ts
  - [x] Pass deterministic lint, typecheck, and automated test verification (npm test)

---

### FEAT-147: Consistent Child Ticket Creation & Naming (FEAT-xxx-ACT-1) for Planned Parent Tickets
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Description:** Consistent Child Ticket Creation & Naming (FEAT-xxx-ACT-1) for Planned Parent Tickets
- **Technical Specification:**
  Consistent Child Ticket Creation & Naming (FEAT-xxx-ACT-1) for Planned Parent Tickets
- **Acceptance Criteria:**
  - [x] Implement and verify Consistent Child Ticket Creation & Naming (FEAT-xxx-ACT-1) for Planned Parent Tickets
  - [x] Pass deterministic lint, typecheck, and automated test verification (npm test)

---

### BUG-113: Fix Premature READY to IN PROGRESS Transition When Proceed Button Is Displayed (Not Clicked)
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Description:** Fix Premature READY to IN PROGRESS Transition When Proceed Button Is Displayed (Not Clicked)
- **Technical Specification:**
  Fix Premature READY to IN PROGRESS Transition When Proceed Button Is Displayed (Not Clicked)
- **Acceptance Criteria:**
  - [x] Implement and verify Fix Premature READY to IN PROGRESS Transition When Proceed Button Is Displayed (Not Clicked)
  - [x] Add both a non-regression unit/component test and an E2E test verifying the fix

---

### BUG-114: Fix Tickets Entering IN PROGRESS During Planning — Keep Greyed-Out & Locked in READY While Planning
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `docs/PLANNING_GUIDE.md`
- **Description:** Fix Tickets Entering IN PROGRESS During Planning — Keep Greyed-Out & Locked in READY While Planning
- **Technical Specification:**
  Fix Tickets Entering IN PROGRESS During Planning — Keep Greyed-Out & Locked in READY While Planning
- **Acceptance Criteria:**
  - [x] Implement and verify Fix Tickets Entering IN PROGRESS During Planning — Keep Greyed-Out & Locked in READY While Planning across docs/PLANNING_GUIDE.md
  - [x] Add both a non-regression unit/component test and an E2E test verifying the fix

---

### BUG-115: Auto-execute /backlog-plan & /backlog-start in Prompt Window on PLAN/CODE transitions and enforce TO DO return for IN PROGRESS/DONE re-plan
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/backlog.mjs`, `docs/BACKLOG.md`, `docs/backlog.html`, `docs/backlog.json`
- **Acceptance Criteria:**
  - [x] Implement and verify Auto-execute /backlog-plan & /backlog-start in Prompt Window on PLAN/CODE transitions and enforce TO DO return for IN PROGRESS/DONE re-plan across scripts/backlog.mjs, docs/BACKLOG.md, docs/backlog.html, docs/backlog.json
  - [x] Add both a non-regression unit/component test and an E2E test verifying the fix

---

### FEAT-148: Native Antigravity Memory Bank MCP App Plugin (SEP-1865) & 5-Tab Control Plane
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/lint-memory.mjs`, `scripts/sync-memory-context.mjs`, `bricks/user-profile/platforms/ios/headless/NativeSocialOAuthCoordinator.swift`
- **Description:** Proposed Changes (FEAT-148 & Atomic Child Tickets FEAT-148-ACT-1..4)
- **Technical Specification:**
  Proposed Changes (FEAT-148 & Atomic Child Tickets FEAT-148-ACT-1..4)
- **Acceptance Criteria:**
  - [x] Complete implementation and verification for Proposed Changes (FEAT-148 & Atomic Child Tickets FEAT-148-ACT-1..4)
  - [x] Verify deterministic tests and lint checks for [FEAT-148]

---

### FEAT-148-ACT-1: 1. [FEAT-148-ACT-1] Plugin Bundle, Build Pipeline & MCP Server Core
- **Status:** Completed (`DONE`)
- **Priority:** Medium
- **Description:** 1. [FEAT-148-ACT-1] Plugin Bundle, Build Pipeline & MCP Server Core
- **Technical Specification:**
  1. [FEAT-148-ACT-1] Plugin Bundle, Build Pipeline & MCP Server Core
- **Acceptance Criteria:**
  - [x] Complete implementation and verification for 1. [FEAT-148-ACT-1] Plugin Bundle, Build Pipeline & MCP Server Core
  - [x] Verify deterministic tests and lint checks for [FEAT-148-ACT-1]

---

### FEAT-148-ACT-2: 2. [FEAT-148-ACT-2] Native Kanban Tab, app.sendMessage() & Context Pills
- **Status:** Completed (`DONE`)
- **Priority:** Medium
- **Components:** `scripts/sync-memory-context.mjs`, `lib/context-scraper.mjs`, `bricks/user-profile/platforms/ios/headless/NativeSocialOAuthCoordinator.swift`
- **Description:** 2. [FEAT-148-ACT-2] Native Kanban Tab, app.sendMessage() & Context Pills
- **Technical Specification:**
  2. [FEAT-148-ACT-2] Native Kanban Tab, app.sendMessage() & Context Pills
- **Acceptance Criteria:**
  - [x] Complete implementation and verification for 2. [FEAT-148-ACT-2] Native Kanban Tab, app.sendMessage() & Context Pills
  - [x] Verify deterministic tests and lint checks for [FEAT-148-ACT-2]

---

### FEAT-148-ACT-3: 3. [FEAT-148-ACT-3] Memory & Rules, Credits/Usage, Fleet Worktrees & Bricks Tabs
- **Status:** Completed (`DONE`)
- **Priority:** Medium
- **Components:** `scripts/lint-memory.mjs`, `scripts/sync-memory-context.mjs`, `bricks/user-profile/brick.json`
- **Description:** 3. [FEAT-148-ACT-3] Memory & Rules, Credits/Usage, Fleet Worktrees & Bricks Tabs
- **Technical Specification:**
  3. [FEAT-148-ACT-3] Memory & Rules, Credits/Usage, Fleet Worktrees & Bricks Tabs
- **Acceptance Criteria:**
  - [x] Complete implementation and verification for 3. [FEAT-148-ACT-3] Memory & Rules, Credits/Usage, Fleet Worktrees & Bricks Tabs
  - [x] Verify deterministic tests and lint checks for [FEAT-148-ACT-3]

---

### FEAT-150: Delete Ticket from Any Column in Kanban (CLI, Bridge, HTML & MCP App)
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/backlog.mjs`, `templates/scripts/backlog.mjs`, `mcp/src/server.mjs`, `mcp/src/ui/tabs.ts`, `mcp/src/ui/app.ts`, `mcp/src/ui/styles.css`, `tests/cli-e2e.test.mjs`
- **Description:** Delete Ticket from Any Column in Kanban (CLI, Bridge, HTML & MCP App)
- **Technical Specification:**
  Delete Ticket from Any Column in Kanban (CLI, Bridge, HTML & MCP App)
- **Acceptance Criteria:**
  - [x] Implement and verify Delete Ticket from Any Column in Kanban (CLI, Bridge, HTML & MCP App) across bricks/user-profile/platforms/android/headless/CredentialManagerOAuthBridge.kt
  - [x] Pass deterministic lint, typecheck, and automated test verification (npm test)

---

### FEAT-150-ACT-1: 1. [FEAT-150-ACT-1] CLI delete, HTTP Bridge /api/delete & Reference Integrity
- **Status:** Completed (`DONE`)
- **Priority:** Medium
- **Components:** `bricks/user-profile/platforms/android/headless/CredentialManagerOAuthBridge.kt`
- **Description:** 1. [FEAT-150-ACT-1] CLI delete, HTTP Bridge /api/delete & Reference Integrity
- **Technical Specification:**
  1. [FEAT-150-ACT-1] CLI delete, HTTP Bridge /api/delete & Reference Integrity
- **Acceptance Criteria:**
  - [x] Complete implementation and verification for 1. [FEAT-150-ACT-1] CLI delete, HTTP Bridge /api/delete & Reference Integrity
  - [x] Verify deterministic tests and lint checks for [FEAT-150-ACT-1]

---

### FEAT-150-ACT-2: 2. [FEAT-150-ACT-2] Delete UI & Confirmation Modal Across All 4 Columns (MCP App + backlog.html)
- **Status:** Completed (`DONE`)
- **Priority:** Medium
- **Components:** `scripts/backlog.mjs`, `bricks/user-profile/platforms/web/themed-ui/AvatarCropUploadModal.tsx`, `docs/BACKLOG.md`, `docs/backlog.html`
- **Description:** 2. [FEAT-150-ACT-2] Delete UI & Confirmation Modal Across All 4 Columns (MCP App + backlog.html)
- **Technical Specification:**
  2. [FEAT-150-ACT-2] Delete UI & Confirmation Modal Across All 4 Columns (MCP App + backlog.html)
- **Acceptance Criteria:**
  - [x] Complete implementation and verification for 2. [FEAT-150-ACT-2] Delete UI & Confirmation Modal Across All 4 Columns (MCP App + backlog.html)
  - [x] Verify deterministic tests and lint checks for [FEAT-150-ACT-2]

---

### FEAT-151: Strict Single-Branch & Single-Workspace Isolation in Memory Bank Board
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/lint-memory.mjs`, `scripts/sync-memory-context.mjs`
- **Description:** Strict Single-Branch & Single-Workspace Isolation in Memory Bank Board
- **Technical Specification:**
  Strict Single-Branch & Single-Workspace Isolation in Memory Bank Board
- **Acceptance Criteria:**
  - [x] Implement and verify Strict Single-Branch & Single-Workspace Isolation in Memory Bank Board across scripts/lint-memory.mjs, scripts/sync-memory-context.mjs
  - [x] Pass deterministic lint, typecheck, and automated test verification (npm test)

---

### FEAT-151-ACT-1: 1. [FEAT-151-ACT-1] Strict Single-Branch Filtering in MCP Server
- **Status:** Completed (`DONE`)
- **Priority:** Medium
- **Description:** 1. [FEAT-151-ACT-1] Strict Single-Branch Filtering in MCP Server
- **Technical Specification:**
  1. [FEAT-151-ACT-1] Strict Single-Branch Filtering in MCP Server
- **Acceptance Criteria:**
  - [x] Complete implementation and verification for 1. [FEAT-151-ACT-1] Strict Single-Branch Filtering in MCP Server
  - [x] Verify deterministic tests and lint checks for [FEAT-151-ACT-1]

---

### FEAT-151-ACT-2: 2. [FEAT-151-ACT-2] Remove Cross-Repo/Cross-Branch Controls from Side Pane UI & backlog.html
- **Status:** Completed (`DONE`)
- **Priority:** Medium
- **Components:** `scripts/backlog.mjs`, `docs/BACKLOG.md`, `docs/backlog.html`, `docs/backlog.json`
- **Description:** 2. [FEAT-151-ACT-2] Remove Cross-Repo/Cross-Branch Controls from Side Pane UI & backlog.html
- **Technical Specification:**
  2. [FEAT-151-ACT-2] Remove Cross-Repo/Cross-Branch Controls from Side Pane UI & backlog.html
- **Acceptance Criteria:**
  - [x] Complete implementation and verification for 2. [FEAT-151-ACT-2] Remove Cross-Repo/Cross-Branch Controls from Side Pane UI & backlog.html
  - [x] Verify deterministic tests and lint checks for [FEAT-151-ACT-2]

---

### FEAT-152: Fix wrong workspace displayed in Memory Bank Side Pane (fleet upgrade backlog.html mtime clobber)
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `mcp/src/server.mjs`, `mcp/src/ui/app.ts`, `mcp/src/ui/types.ts`, `scripts/backlog.mjs`, `bin/cli.mjs`, `tests/cli-e2e.test.mjs`
- **Acceptance Criteria:**
  - [x] Implement and verify Fix wrong workspace displayed in Memory Bank Side Pane (fleet upgrade backlog.html mtime clobber) across mcp/src/server.mjs, mcp/src/ui/app.ts, mcp/src/ui/types.ts, scripts/backlog.mjs, bin/cli.mjs, tests/cli-e2e.test.mjs
  - [x] Add both a non-regression unit/component test and an E2E test verifying the fix

---

### FEAT-153: Fix ticket staying locked in READY column after planning completes
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/backlog.mjs`, `templates/scripts/backlog.mjs`, `scripts/sync-memory-context.mjs`, `templates/scripts/sync-memory-context.mjs`, `tests/cli-e2e.test.mjs`
- **Description:** Tickets staged via stage-plan remain stuck in PLANNING... (LOCKED) in READY after implementation_plan.md is finalized because (1) selfHealPlanTicketsIntoBacklog used idx === 0 instead of first valid non-skipped plan, (2) sync-memory-context.mjs fallback brain scan required literal rootDir string even for relative-path plans referencing the locked ticket ID, (3) Stop/PostToolUse hooks invoked bare node instead of process.execPath and skipped re-render when wsPlan was already mirrored, and (4) selfHeal needed to unlock locked tickets referencing the finalized plan.
- **Technical Specification:**
  Tickets staged via stage-plan remain stuck in PLANNING... (LOCKED) in READY after implementation_plan.md is finalized because (1) selfHealPlanTicketsIntoBacklog used idx === 0 instead of first valid non-skipped plan, (2) sync-memory-context.mjs fallback brain scan required literal rootDir string even for relative-path plans referencing the locked ticket ID, (3) Stop/PostToolUse hooks invoked bare node instead of process.execPath and skipped re-render when wsPlan was already mirrored, and (4) selfHeal needed to unlock locked tickets referencing the finalized plan.
- **Acceptance Criteria:**
  - [x] Implement and verify Fix ticket staying locked in READY column after planning completes across scripts/backlog.mjs, templates/scripts/backlog.mjs, scripts/sync-memory-context.mjs, templates/scripts/sync-memory-context.mjs, tests/cli-e2e.test.mjs
  - [x] Add both a non-regression unit/component test and an E2E test verifying the fix

---

### FEAT-154: Fix PLAN/CODE dispatch via Antigravity ConversationService and never lock READY ticket when dispatch fails
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/backlog.mjs`, `templates/scripts/backlog.mjs`, `tests/cli-e2e.test.mjs`
- **Description:** Clicking PLAN on a TO DO ticket failed osascript with -25211 (assistive access denied) yet still locked the ticket in READY. Dispatch via native Antigravity ConversationService/CreateConversation (with automatic projectId discovery and /api/register-context) and revert/skip locking whenever prompt dispatch fails.
- **Technical Specification:**
  Clicking PLAN on a TO DO ticket failed osascript with -25211 (assistive access denied) yet still locked the ticket in READY. Dispatch via native Antigravity ConversationService/CreateConversation (with automatic projectId discovery and /api/register-context) and revert/skip locking whenever prompt dispatch fails.
- **Acceptance Criteria:**
  - [x] Implement and verify Fix PLAN/CODE dispatch via Antigravity ConversationService and never lock READY ticket when dispatch fails across scripts/backlog.mjs, templates/scripts/backlog.mjs, tests/cli-e2e.test.mjs
  - [x] Add both a non-regression unit/component test and an E2E test verifying the fix

---

### BUG-155: Fix auto-proceed hook promoting all sibling READY tickets in multi-ticket plans when a subset is already IN PROGRESS
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/sync-memory-context.mjs`, `scripts/backlog.mjs`
- **Description:** When implementation_plan.md plans multiple tickets (e.g. FEAT-119..126 in SaigonSystems) and the user runs /backlog-start on a subset (FEAT-119, FEAT-120), PostToolUse and the git-status safety net in scripts/sync-memory-context.mjs (lines ~805-814 & ~914-939) still see remaining READY tickets in activePlanTaskIds and run `scripts/backlog.mjs proceed --quiet`, dragging all unstarted sibling READY tickets into IN PROGRESS. Fix: skip auto-proceed whenever any active ticket is already in_progress/testing, keep explicit start/proceed scoped to requested IDs, and add unit + E2E non-regression tests.
- **Technical Specification:**
  When implementation_plan.md plans multiple tickets (e.g. FEAT-119..126 in SaigonSystems) and the user runs /backlog-start on a subset (FEAT-119, FEAT-120), PostToolUse and the git-status safety net in scripts/sync-memory-context.mjs (lines ~805-814 & ~914-939) still see remaining READY tickets in activePlanTaskIds and run `scripts/backlog.mjs proceed --quiet`, dragging all unstarted sibling READY tickets into IN PROGRESS. Fix: skip auto-proceed whenever any active ticket is already in_progress/testing, keep explicit start/proceed scoped to requested IDs, and add unit + E2E non-regression tests.
- **Acceptance Criteria:**
  - [x] Guard both PostToolUse and git-status auto-proceed paths in scripts/sync-memory-context.mjs to skip `proceed --quiet` whenever any ticket in activePlanTaskIds is already in_progress/testing
  - [x] Ensure explicit `backlog.mjs start <ID>` / `proceed <IDs>` does not drag unstarted sibling READY tickets into IN PROGRESS
  - [x] Add dedicated unit/component non-regression test and E2E test verifying multi-ticket plan partial start behavior

---

### FEAT-155: Fix 94% runaway CPU burn in backlog.mjs serve caused by uncached full-disk transcript.jsonl scanning and git subprocesses on every 1.5s GET /api/backlog poll
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/backlog.mjs`, `templates/scripts/backlog.mjs`, `tests/cli-e2e.test.mjs`
- **Description:** GET /api/backlog (polled every 1.5s by backlog.html) synchronously called findTargetBrainDirs() TWICE per request (inside loadBacklog->selfHealPlanTicketsIntoBacklog and loadActiveImplementationPlanData), reading every brain directory's full multi-megabyte transcript.jsonl from disk, running global regex + fs.existsSync loops, and spawning 3 synchronous git subprocesses in detectGitWorktreeContext() on every poll.
- **Technical Specification:**
  GET /api/backlog (polled every 1.5s by backlog.html) synchronously called findTargetBrainDirs() TWICE per request (inside loadBacklog->selfHealPlanTicketsIntoBacklog and loadActiveImplementationPlanData), reading every brain directory's full multi-megabyte transcript.jsonl from disk, running global regex + fs.existsSync loops, and spawning 3 synchronous git subprocesses in detectGitWorktreeContext() on every poll.
- **Acceptance Criteria:**
  - [x] Implement and verify Fix 94% runaway CPU burn in backlog.mjs serve caused by uncached full-disk transcript.jsonl scanning and git subprocesses on every 1.5s GET /api/backlog poll across scripts/backlog.mjs, templates/scripts/backlog.mjs, tests/cli-e2e.test.mjs
  - [x] Add both a non-regression unit/component test and an E2E test verifying the fix

---

### FEAT-156: Enforce immutable non-intrusiveness rule: upgrade, fleet upgrade, and background sync hooks must never move, archive, overwrite, or scaffold project repository files
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/sync-living-docs.mjs`, `scripts/sync-memory-context.mjs`, `bricks/user-profile/platforms/web/themed-ui/UserProfileSettingsView.tsx`
- **Acceptance Criteria:**
  - [x] Implement and verify Enforce immutable non-intrusiveness rule: upgrade, fleet upgrade, and background sync hooks must never move, archive, overwrite, or scaffold project repository files across scripts/sync-living-docs.mjs, scripts/sync-memory-context.mjs, bricks/user-profile/platforms/web/themed-ui/UserProfileSettingsView.tsx
  - [x] Add both a non-regression unit/component test and an E2E test verifying the fix

---

### FEAT-157: Global /start-all skill and CLI fleet start across the entire Memory Bank fleet
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `bin/cli.mjs`, `skills/start-all/SKILL.md`, `.agents/skills/start-all/SKILL.md`, `scripts/lint-memory.mjs`, `AGENTS.md`, `templates/AGENTS.md.tpl`, `tests/cli-e2e.test.mjs`
- **Description:** Implement /start-all global and workspace skill plus npx antigravity-memory-bank fleet start (and start-all alias) to execute non-intrusive /clear & /compact pre-flight, watermark reset, and unified Fleet Status & Backlog Matrix reporting across all Memory Bank repositories and linked worktrees.
- **Technical Specification:**
  Global /start feature across the entire Memory Bank fleet (fleet start & /start --fleet)
- **Acceptance Criteria:**
  - [x] Implement and verify Global /start feature across the entire Memory Bank fleet (fleet start & /start --fleet) across scripts/lint-memory.mjs, scripts/sync-memory-context.mjs
  - [x] Pass deterministic lint, typecheck, and automated test verification (npm test)

---

### FEAT-158: Update AGY Credits CheatSheet, model advisor, Kanban selectors, and skills for live 19-variant AGY roster (retire Flash 3.8, Argon, GPT-OSS 120B, Orchestrator Argon)
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `docs/CREDITS_CHEATSHEET.md`, `templates/docs/CREDITS_CHEATSHEET.md`, `scripts/lint-memory.mjs`, `scripts/backlog.mjs`, `templates/scripts/backlog.mjs`, `AGENTS.md`, `templates/AGENTS.md.tpl`, `skills/`
- **Acceptance Criteria:**
  - [x] Implement and verify Update AGY Credits CheatSheet, model advisor, Kanban selectors, and skills for live 19-variant AGY roster (retire Flash 3.8, Argon, GPT-OSS 120B, Orchestrator Argon) across docs/CREDITS_CHEATSHEET.md, templates/docs/CREDITS_CHEATSHEET.md, scripts/lint-memory.mjs, scripts/backlog.mjs, templates/scripts/backlog.mjs, AGENTS.md, templates/AGENTS.md.tpl, skills/
  - [x] Pass deterministic lint, typecheck, and automated test verification (npm test)

---

### FEAT-159: Fix GitHub Actions Memory Bank CI failures: ignore ephemeral git-ignored backlog.html links in docs/INDEX.md lint and serialize/rebase CI auto-sync pushes
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/lint-memory.mjs`, `scripts/sync-living-docs.mjs`, `templates/scripts/sync-living-docs.mjs`, `templates/github/workflows/memory-bank-sync.yml.tpl`, `.github/workflows/memory-bank-sync.yml`, `tests/cli-e2e.test.mjs`
- **Acceptance Criteria:**
  - [x] Implement and verify Fix GitHub Actions Memory Bank CI failures: ignore ephemeral git-ignored backlog.html links in docs/INDEX.md lint and serialize/rebase CI auto-sync pushes across scripts/lint-memory.mjs, scripts/sync-living-docs.mjs, templates/scripts/sync-living-docs.mjs, templates/github/workflows/memory-bank-sync.yml.tpl, .github/workflows/memory-bank-sync.yml, tests/cli-e2e.test.mjs
  - [x] Add both a non-regression unit/component test and an E2E test verifying the fix

---

### FEAT-160: Selectable NotebookLM + Antigravity Automation Strategies & Proactive Notebook/Source Suggestion Engine
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `lib/notebooklm-advisor.mjs`, `scripts/notebooklm-advisor.mjs`, `templates/scripts/notebooklm-advisor.mjs`, `scripts/backlog.mjs`, `templates/scripts/backlog.mjs`, `bin/cli.mjs`, `skills/notebooklm/SKILL.md`, `.agents/skills/notebooklm/SKILL.md`, `tests/cli-e2e.test.mjs`
- **Description:** Selectable NotebookLM Automation Strategies, Smart Notebook/Source Suggestion Engine & Fleet Deployment
- **Technical Specification:**
  Selectable NotebookLM Automation Strategies, Smart Notebook/Source Suggestion Engine & Fleet Deployment
- **Acceptance Criteria:**
  - [x] Implement and verify Selectable NotebookLM Automation Strategies, Smart Notebook/Source Suggestion Engine & Fleet Deployment across lib/brick-engine.mjs
  - [x] Pass deterministic lint, typecheck, and automated test verification (npm test)

---

### FEAT-161: Comprehensive 3-Part Memory Bank User Guide (AGY Setup, Project Management Infrastructure & AI/NotebookLM Workflows)
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `scripts/lint-memory.mjs`, `scripts/sync-memory-context.mjs`, `bricks/user-profile/platforms/ios/headless/UserProfileViewModel.swift`, `bricks/user-profile/platforms/web/headless/useUserProfile.ts`
- **Description:** Comprehensive 3-Part Memory Bank User Guide (AGY Setup, Project Management Infrastructure & AI/NotebookLM Workflows)
- **Technical Specification:**
  Comprehensive 3-Part Memory Bank User Guide (AGY Setup, Project Management Infrastructure & AI/NotebookLM Workflows)
- **Acceptance Criteria:**
  - [x] Implement and verify Comprehensive 3-Part Memory Bank User Guide (AGY Setup, Project Management Infrastructure & AI/NotebookLM Workflows) across scripts/lint-memory.mjs, scripts/sync-memory-context.mjs, bricks/user-profile/platforms/ios/headless/UserProfileViewModel.swift, bricks/user-profile/platforms/web/headless/useUserProfile.ts
  - [x] Pass deterministic lint, typecheck, and automated test verification (npm test)

---

### FEAT-162: Update Documentation, User Guide, Credits CheatSheet & Fleet for New Gemini Models (incl. Gemini Helium)
- **Status:** Completed (`DONE`)
- **Priority:** High
- **Components:** `docs/CREDITS_CHEATSHEET.md`, `docs/user-guide/03-ai-workflows-and-notebooklm.md`, `scripts/lint-memory.mjs`, `scripts/backlog.mjs`, `skills/`
- **Acceptance Criteria:**
  - [x] Implement and verify Update Documentation, User Guide, Credits CheatSheet & Fleet for New Gemini Models (incl. Gemini Helium) across docs/CREDITS_CHEATSHEET.md, docs/user-guide/03-ai-workflows-and-notebooklm.md, scripts/lint-memory.mjs, scripts/backlog.mjs, skills/
  - [x] Pass deterministic lint, typecheck, and automated test verification (npm test)

---

### FEAT-163: Add MCP Servers Installation & Pre-Authorized Inventory Section to User Guide Part 2
- **Status:** Completed (`DONE`)
- **Priority:** Medium
- **Components:** `docs/user-guide/02-project-management-infrastructure.md`, `templates/docs/user-guide/02-project-management-infrastructure.md`
- **Acceptance Criteria:**
  - [x] Implement and verify Add MCP Servers Installation & Pre-Authorized Inventory Section to User Guide Part 2 across docs/user-guide/02-project-management-infrastructure.md, templates/docs/user-guide/02-project-management-infrastructure.md
  - [x] Pass deterministic lint, typecheck, and automated test verification (npm test)

---

## 2. Active Quality Assurance & Release Validation

### FEAT-111: Automated Zero-Dependency E2E CLI Test Suite (init, upgrade, sync, export, uninstall)
- **Status:** Completed (`DONE`)
- **Platform:** bin/cli.mjs, scripts/lint-memory.mjs
- **Scope:**
  Add an automated smoke test script using node:test and node:assert that exercises init, upgrade, sync, export, and uninstall inside an isolated temporary directory.
- **Acceptance Criteria:**
  - [x] Tests init, upgrade, sync, export, and uninstall in an isolated temp directory.
  - [x] Verifies custom memory-bank/*.md domain files are 100% preserved across upgrade.
  - [x] Passes via npm test.

---

### FEAT-112: Automated Byte-Parity Check Between scripts/backlog.mjs and templates/scripts/backlog.mjs
- **Status:** Completed (`DONE`)
- **Platform:** scripts/lint-memory.mjs, scripts/backlog.mjs, templates/scripts/backlog.mjs
- **Scope:**
  Ensure upstream bug fixes to scripts/backlog.mjs never drift from templates/scripts/backlog.mjs distributed to downstream projects.
- **Acceptance Criteria:**
  - [x] npm test fails if scripts/backlog.mjs and templates/scripts/backlog.mjs diverge.

---

### FEAT-148-ACT-4: 4. [FEAT-148-ACT-4] CLI Plugin Installer, Template Sync & E2E Verification
- **Status:** Completed (`DONE`)
- **Platform:** scripts/sync-living-docs.mjs, scripts/sync-memory-context.mjs, bricks/user-profile/adapters/templates/theme.adapter.template.ts
- **Scope:**
  4. [FEAT-148-ACT-4] CLI Plugin Installer, Template Sync & E2E Verification
- **Acceptance Criteria:**
  - [x] Complete implementation and verification for 4. [FEAT-148-ACT-4] CLI Plugin Installer, Template Sync & E2E Verification
  - [x] Verify deterministic tests and lint checks for [FEAT-148-ACT-4]

---

### FEAT-150-ACT-3: 3. [FEAT-150-ACT-3] Bundle Rebuild, E2E Test Suite (3o. FEAT-150) & Rollout
- **Status:** Completed (`DONE`)
- **Platform:** docs/quality/TEST_PLAN_AND_SUITES.md
- **Scope:**
  3. [FEAT-150-ACT-3] Bundle Rebuild, E2E Test Suite (3o. FEAT-150) & Rollout
- **Acceptance Criteria:**
  - [x] Complete implementation and verification for 3. [FEAT-150-ACT-3] Bundle Rebuild, E2E Test Suite (3o. FEAT-150) & Rollout
  - [x] Verify deterministic tests and lint checks for [FEAT-150-ACT-3]

---

### FEAT-151-ACT-3: 3. [FEAT-151-ACT-3] Bundle Rebuild, E2E Test (3p. FEAT-151) & Rollout
- **Status:** Completed (`DONE`)
- **Platform:** docs/quality/TEST_PLAN_AND_SUITES.md
- **Scope:**
  3. [FEAT-151-ACT-3] Bundle Rebuild, E2E Test (3p. FEAT-151) & Rollout
- **Acceptance Criteria:**
  - [x] Complete implementation and verification for 3. [FEAT-151-ACT-3] Bundle Rebuild, E2E Test (3p. FEAT-151) & Rollout
  - [x] Verify deterministic tests and lint checks for [FEAT-151-ACT-3]

---

## 3. Completed Migration Milestones

- [x] **MILESTONE-1**: v1.0–v1.3 Three-Tier Memory Bank, Auto-Scraper, Git Hooks & In-Place Upgrade
- [x] **MILESTONE-2**: v1.4 Zero-Token Backlog Engine, Review Pane Kanban & Isolated Dogfooding
- [x] **MILESTONE-3**: v1.5 Automated E2E CLI Verification & Template Parity Suite

