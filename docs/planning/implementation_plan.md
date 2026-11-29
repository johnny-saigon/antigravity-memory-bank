<!-- antigravity-planning-sync -->
# Implementation Plan — Antigravity Memory Bank: Verified Architecture Baseline & Next Sprint Readiness

## 1. Goal Description
- **Project North Star**: Production-tested Three-Tier Memory Bank brick, Zero-Token Backlog Engine, and Antigravity Plugin for autonomous AI pair programming.
- **Current Phase**: v1.5 Unified Canonical Living Documentation Hierarchy & Deep Universal Harvester (`FEAT-121`), Hexagonal `user-profile` Brick (`FEAT-120`), & Correlated 3-Artifact Planning Mode (`22/22` backlog tickets `DONE`).
- **Sprint Objective**: Dogfood the Three-Tier Memory Bank, Canonical Living Documentation Hierarchy & Deep Universal Harvester (`docs/INDEX.md` + 4 Pillars), Pluggable Hexagonal Bricks (`bricks/user-profile`), and Decoupled Zero-Token Backlog Engine while keeping upstream templates 100% byte-identical and synchronized across all 5 repositories (`antigravity-memory-bank`, `SnapCal`, `BinaryDay`, `RemoveBackGround`, `wiro`).
- **Planning Scope (`BASELINE`)**:
  - **[FEAT-155] Fix 94% runaway CPU burn in backlog.mjs serve caused by uncached full-disk transcript.jsonl scanning and git subprocesses on every 1.5s GET /api/backlog poll** (`HIGH` · Status: `done`): GET /api/backlog (polled every 1.5s by backlog.html) synchronously called findTargetBrainDirs() TWICE per request (inside loadBacklog->selfHealPlanTicketsIntoBacklog and loadActiveImplementationPlanData), reading every brain directory's full multi-megabyte transcript.jsonl from disk, running global regex + fs.existsSync loops, and spawning 3 synchronous git subprocesses in detectGitWorktreeContext() on every poll.
  - **[BUG-155] Fix auto-proceed hook promoting all sibling READY tickets in multi-ticket plans when a subset is already IN PROGRESS** (`HIGH` · Status: `done`): When implementation_plan.md plans multiple tickets (e.g. FEAT-119..126 in SaigonSystems) and the user runs /backlog-start on a subset (FEAT-119, FEAT-120), PostToolUse and the git-status safety net in scripts/sync-memory-context.mjs (lines ~805-814 & ~914-939) still see remaining READY tickets in activePlanTaskIds and run `scripts/backlog.mjs proceed --quiet`, dragging all unstarted sibling READY tickets into IN PROGRESS. Fix: skip auto-proceed whenever any active ticket is already in_progress/testing, keep explicit start/proceed scoped to requested IDs, and add unit + E2E non-regression tests.
  - **[FEAT-154] Fix PLAN/CODE dispatch via Antigravity ConversationService and never lock READY ticket when dispatch fails** (`HIGH` · Status: `done`): Clicking PLAN on a TO DO ticket failed osascript with -25211 (assistive access denied) yet still locked the ticket in READY. Dispatch via native Antigravity ConversationService/CreateConversation (with automatic projectId discovery and /api/register-context) and revert/skip locking whenever prompt dispatch fails.
  - **[FEAT-153] Fix ticket staying locked in READY column after planning completes** (`HIGH` · Status: `done`): Tickets staged via stage-plan remain stuck in PLANNING... (LOCKED) in READY after implementation_plan.md is finalized because (1) selfHealPlanTicketsIntoBacklog used idx === 0 instead of first valid non-skipped plan, (2) sync-memory-context.mjs fallback brain scan required literal rootDir string even for relative-path plans referencing the locked ticket ID, (3) Stop/PostToolUse hooks invoked bare node instead of process.execPath and skipped re-render when wsPlan was already mirrored, and (4) selfHeal needed to unlock locked tickets referencing the finalized plan.

## 2. User Review Required
> [!IMPORTANT]
> **Architectural Guardrails & Pre-Execution Alignment**:
> - **Explore → Plan → Execute Workflow**: Review the proposed file modifications and verification commands below. Leave inline artifact comments on any file path or interface signature to refine the plan before running `/backlog-start <ID>`.
> - **Zero External Dependencies**: Must run out-of-the-box via `npx github:johnny-saigon/antigravity-memory-bank` using only Node.js built-in modules (`node:fs`, `node:path`, `node:child_process`, `node:http`, `node:readline`).
> - **Verification Command**: `npm test` (`node scripts/lint-memory.mjs`) must pass with 0 violations (`< 150 lines` across both `memory-bank/` and `templates/memory-bank/`).
> - **Local Live Server Port**: `node scripts/backlog.mjs serve` defaults to `http://127.0.0.1:4199`.
> - **Package Whitelist (`"files"`)**: `package.json` strictly restricts published package contents to `bin/`, `lib/`, `rules/`, `scripts/`, `skills/`, `templates/`, `plugin.json`, and `install.sh`, excluding dogfood files (`memory-bank/`, `docs/`, `.agents/`, `AGENTS.md`).

## 3. Proposed Changes
### [FEAT-155] Fix 94% runaway CPU burn in backlog.mjs serve caused by uncached full-disk transcript.jsonl scanning and git subprocesses on every 1.5s GET /api/backlog poll *(Completed & Verified Baseline)*
- **Specification**: GET /api/backlog (polled every 1.5s by backlog.html) synchronously called findTargetBrainDirs() TWICE per request (inside loadBacklog->selfHealPlanTicketsIntoBacklog and loadActiveImplementationPlanData), reading every brain directory's full multi-megabyte transcript.jsonl from disk, running global regex + fs.existsSync loops, and spawning 3 synchronous git subprocesses in detectGitWorktreeContext() on every poll.
- **Component Modifications (Dependencies First)**:
  - `[VERIFIED]` [backlog.mjs](file:///Users/jbb/Documents/antigravity-memory-bank/scripts/backlog.mjs) (`scripts/backlog.mjs`)
  - `[VERIFIED]` [backlog.mjs](file:///Users/jbb/Documents/antigravity-memory-bank/templates/scripts/backlog.mjs) (`templates/scripts/backlog.mjs`)
  - `[VERIFIED]` [cli-e2e.test.mjs](file:///Users/jbb/Documents/antigravity-memory-bank/tests/cli-e2e.test.mjs) (`tests/cli-e2e.test.mjs`)
- **Acceptance Criteria**:
  - Implement and verify Fix 94% runaway CPU burn in backlog.mjs serve caused by uncached full-disk transcript.jsonl scanning and git subprocesses on every 1.5s GET /api/backlog poll across scripts/backlog.mjs, templates/scripts/backlog.mjs, tests/cli-e2e.test.mjs
  - Add both a non-regression unit/component test and an E2E test verifying the fix

### [BUG-155] Fix auto-proceed hook promoting all sibling READY tickets in multi-ticket plans when a subset is already IN PROGRESS *(Completed & Verified Baseline)*
- **Specification**: When implementation_plan.md plans multiple tickets (e.g. FEAT-119..126 in SaigonSystems) and the user runs /backlog-start on a subset (FEAT-119, FEAT-120), PostToolUse and the git-status safety net in scripts/sync-memory-context.mjs (lines ~805-814 & ~914-939) still see remaining READY tickets in activePlanTaskIds and run `scripts/backlog.mjs proceed --quiet`, dragging all unstarted sibling READY tickets into IN PROGRESS. Fix: skip auto-proceed whenever any active ticket is already in_progress/testing, keep explicit start/proceed scoped to requested IDs, and add unit + E2E non-regression tests.
- **Component Modifications (Dependencies First)**:
  - `[VERIFIED]` [sync-memory-context.mjs](file:///Users/jbb/Documents/antigravity-memory-bank/scripts/sync-memory-context.mjs) (`scripts/sync-memory-context.mjs`)
  - `[VERIFIED]` [backlog.mjs](file:///Users/jbb/Documents/antigravity-memory-bank/scripts/backlog.mjs) (`scripts/backlog.mjs`)
- **Acceptance Criteria**:
  - Guard both PostToolUse and git-status auto-proceed paths in scripts/sync-memory-context.mjs to skip `proceed --quiet` whenever any ticket in activePlanTaskIds is already in_progress/testing
  - Ensure explicit `backlog.mjs start <ID>` / `proceed <IDs>` does not drag unstarted sibling READY tickets into IN PROGRESS
  - Add dedicated unit/component non-regression test and E2E test verifying multi-ticket plan partial start behavior

### [FEAT-154] Fix PLAN/CODE dispatch via Antigravity ConversationService and never lock READY ticket when dispatch fails *(Completed & Verified Baseline)*
- **Specification**: Clicking PLAN on a TO DO ticket failed osascript with -25211 (assistive access denied) yet still locked the ticket in READY. Dispatch via native Antigravity ConversationService/CreateConversation (with automatic projectId discovery and /api/register-context) and revert/skip locking whenever prompt dispatch fails.
- **Component Modifications (Dependencies First)**:
  - `[VERIFIED]` [backlog.mjs](file:///Users/jbb/Documents/antigravity-memory-bank/scripts/backlog.mjs) (`scripts/backlog.mjs`)
  - `[VERIFIED]` [backlog.mjs](file:///Users/jbb/Documents/antigravity-memory-bank/templates/scripts/backlog.mjs) (`templates/scripts/backlog.mjs`)
  - `[VERIFIED]` [cli-e2e.test.mjs](file:///Users/jbb/Documents/antigravity-memory-bank/tests/cli-e2e.test.mjs) (`tests/cli-e2e.test.mjs`)
- **Acceptance Criteria**:
  - Implement and verify Fix PLAN/CODE dispatch via Antigravity ConversationService and never lock READY ticket when dispatch fails across scripts/backlog.mjs, templates/scripts/backlog.mjs, tests/cli-e2e.test.mjs
  - Add both a non-regression unit/component test and an E2E test verifying the fix

### [FEAT-153] Fix ticket staying locked in READY column after planning completes *(Completed & Verified Baseline)*
- **Specification**: Tickets staged via stage-plan remain stuck in PLANNING... (LOCKED) in READY after implementation_plan.md is finalized because (1) selfHealPlanTicketsIntoBacklog used idx === 0 instead of first valid non-skipped plan, (2) sync-memory-context.mjs fallback brain scan required literal rootDir string even for relative-path plans referencing the locked ticket ID, (3) Stop/PostToolUse hooks invoked bare node instead of process.execPath and skipped re-render when wsPlan was already mirrored, and (4) selfHeal needed to unlock locked tickets referencing the finalized plan.
- **Component Modifications (Dependencies First)**:
  - `[VERIFIED]` [backlog.mjs](file:///Users/jbb/Documents/antigravity-memory-bank/scripts/backlog.mjs) (`scripts/backlog.mjs`)
  - `[VERIFIED]` [backlog.mjs](file:///Users/jbb/Documents/antigravity-memory-bank/templates/scripts/backlog.mjs) (`templates/scripts/backlog.mjs`)
  - `[VERIFIED]` [sync-memory-context.mjs](file:///Users/jbb/Documents/antigravity-memory-bank/scripts/sync-memory-context.mjs) (`scripts/sync-memory-context.mjs`)
  - `[VERIFIED]` [sync-memory-context.mjs](file:///Users/jbb/Documents/antigravity-memory-bank/templates/scripts/sync-memory-context.mjs) (`templates/scripts/sync-memory-context.mjs`)
  - `[VERIFIED]` [cli-e2e.test.mjs](file:///Users/jbb/Documents/antigravity-memory-bank/tests/cli-e2e.test.mjs) (`tests/cli-e2e.test.mjs`)
- **Acceptance Criteria**:
  - Implement and verify Fix ticket staying locked in READY column after planning completes across scripts/backlog.mjs, templates/scripts/backlog.mjs, scripts/sync-memory-context.mjs, templates/scripts/sync-memory-context.mjs, tests/cli-e2e.test.mjs
  - Add both a non-regression unit/component test and an E2E test verifying the fix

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
