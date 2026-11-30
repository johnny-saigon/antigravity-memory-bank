<!-- antigravity-planning-sync -->
# Implementation Plan — Antigravity Memory Bank: [FEAT-133] Full Git Worktree Support & Memory Bank Activation in memory_bank_video_plan & [FEAT-134] Substack & YouTube Video Script, Storyboard, invideo Model Guide & Digital Twin Blueprint & [FEAT-135] Interactive 16:9 Broadcast Video Showcase Studio, Digital Twin Compositor & invideo Timeline Handoff

## 1. Goal Description
- **Project North Star**: Production-tested Three-Tier Memory Bank brick, Zero-Token Backlog Engine, and Antigravity Plugin for autonomous AI pair programming.
- **Current Phase**: v1.5 Unified Canonical Living Documentation Hierarchy & Deep Universal Harvester (`FEAT-121`), Hexagonal `user-profile` Brick (`FEAT-120`), & Correlated 3-Artifact Planning Mode (`22/22` backlog tickets `DONE`).
- **Sprint Objective**: Dogfood the Three-Tier Memory Bank, Canonical Living Documentation Hierarchy & Deep Universal Harvester (`docs/INDEX.md` + 4 Pillars), Pluggable Hexagonal Bricks (`bricks/user-profile`), and Decoupled Zero-Token Backlog Engine while keeping upstream templates 100% byte-identical and synchronized across all 5 repositories (`antigravity-memory-bank`, `SnapCal`, `BinaryDay`, `RemoveBackGround`, `wiro`).
- **Planning Scope (`FOCUSED`)**:
  - **[FEAT-133] Full Git Worktree Support & Memory Bank Activation in memory_bank_video_plan** (`HIGH` · Status: `done`): Add worktree-aware .git pointer file resolution (resolveGitPaths) in bin/cli.mjs, lib/customizations-scraper.mjs, and templates/git/hooks/post-commit.tpl, run upgrade in this worktree, and add E2E non-regression test.
  - **[FEAT-134] Substack & YouTube Video Script, Storyboard, invideo Model Guide & Digital Twin Blueprint** (`HIGH` · Status: `done`): Author docs/video/SUBSTACK_YOUTUBE_VIDEO_SCRIPT.md covering 6 acts (installation, 3-tier & 4-pillar document hierarchy, 0-token idea capture, 4-column drag-and-drop, implementation_plan.md & 4 project testing imperatives, two-stage model switch coding, walkthrough.md test results) plus Seedance 2.5 / ElevenLabs / Digital Twin shooting guide.
  - **[FEAT-135] Interactive 16:9 Broadcast Video Showcase Studio, Digital Twin Compositor & invideo Timeline Handoff** (`HIGH` · Status: `done`): Build scripts/produce-demo-video.mjs, docs/video/memory-bank-showcase-studio.html (6 automated animated acts with live Kanban drag-and-drop, Digital Twin PiP/Split-Screen dock, MediaRecorder export), docs/video/invideo-assemble.sh, package.json script, and E2E test.

## 2. User Review Required
> [!IMPORTANT]
> **Architectural Guardrails & Pre-Execution Alignment**:
> - **Explore → Plan → Execute Workflow**: Review the proposed file modifications and verification commands below. Leave inline artifact comments on any file path or interface signature to refine the plan before running `/backlog-start <ID>`.
> - **Zero External Dependencies**: Must run out-of-the-box via `npx github:johnny-saigon/antigravity-memory-bank` using only Node.js built-in modules (`node:fs`, `node:path`, `node:child_process`, `node:http`, `node:readline`).
> - **Verification Command**: `npm test` (`node scripts/lint-memory.mjs`) must pass with 0 violations (`< 150 lines` across both `memory-bank/` and `templates/memory-bank/`).
> - **Local Live Server Port**: `node scripts/backlog.mjs serve` defaults to `http://127.0.0.1:4199`.
> - **Package Whitelist (`"files"`)**: `package.json` strictly restricts published package contents to `bin/`, `lib/`, `rules/`, `scripts/`, `skills/`, `templates/`, `plugin.json`, and `install.sh`, excluding dogfood files (`memory-bank/`, `docs/`, `.agents/`, `AGENTS.md`).

## 3. Proposed Changes
### [FEAT-133] Full Git Worktree Support & Memory Bank Activation in memory_bank_video_plan
- **Specification**: Add worktree-aware .git pointer file resolution (resolveGitPaths) in bin/cli.mjs, lib/customizations-scraper.mjs, and templates/git/hooks/post-commit.tpl, run upgrade in this worktree, and add E2E non-regression test.
- **Component Modifications (Dependencies First)**:
  - `[MODIFY]` [cli.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_video_plan/bin/cli.mjs) (`bin/cli.mjs`)
  - `[MODIFY]` [customizations-scraper.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_video_plan/lib/customizations-scraper.mjs) (`lib/customizations-scraper.mjs`)
  - `[MODIFY]` [post-commit.tpl](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_video_plan/templates/git/hooks/post-commit.tpl) (`templates/git/hooks/post-commit.tpl`)
  - `[MODIFY]` [cli-e2e.test.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_video_plan/tests/cli-e2e.test.mjs) (`tests/cli-e2e.test.mjs`)

### [FEAT-134] Substack & YouTube Video Script, Storyboard, invideo Model Guide & Digital Twin Blueprint
- **Specification**: Author docs/video/SUBSTACK_YOUTUBE_VIDEO_SCRIPT.md covering 6 acts (installation, 3-tier & 4-pillar document hierarchy, 0-token idea capture, 4-column drag-and-drop, implementation_plan.md & 4 project testing imperatives, two-stage model switch coding, walkthrough.md test results) plus Seedance 2.5 / ElevenLabs / Digital Twin shooting guide.
- **Component Modifications (Dependencies First)**:
  - `[NEW]` [SUBSTACK_YOUTUBE_VIDEO_SCRIPT.md](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_video_plan/docs/video/SUBSTACK_YOUTUBE_VIDEO_SCRIPT.md) (`docs/video/SUBSTACK_YOUTUBE_VIDEO_SCRIPT.md`)

### [FEAT-135] Interactive 16:9 Broadcast Video Showcase Studio, Digital Twin Compositor & invideo Timeline Handoff
- **Specification**: Build scripts/produce-demo-video.mjs, docs/video/memory-bank-showcase-studio.html (6 automated animated acts with live Kanban drag-and-drop, Digital Twin PiP/Split-Screen dock, MediaRecorder export), docs/video/invideo-assemble.sh, package.json script, and E2E test.
- **Component Modifications (Dependencies First)**:
  - `[MODIFY]` [produce-demo-video.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_video_plan/scripts/produce-demo-video.mjs) (`scripts/produce-demo-video.mjs`)
  - `[MODIFY]` [memory-bank-showcase-studio.html](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_video_plan/docs/video/memory-bank-showcase-studio.html) (`docs/video/memory-bank-showcase-studio.html`)
  - `[MODIFY]` [invideo-assemble.sh](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_video_plan/docs/video/invideo-assemble.sh) (`docs/video/invideo-assemble.sh`)
  - `[MODIFY]` [package.json](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_video_plan/package.json) (`package.json`)
  - `[MODIFY]` [cli-e2e.test.mjs](file:///Users/jbb/.gemini/antigravity/worktrees/antigravity-memory-bank/memory_bank_video_plan/tests/cli-e2e.test.mjs) (`tests/cli-e2e.test.mjs`)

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
