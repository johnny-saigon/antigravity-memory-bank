---
name: msprint
description: Autonomous, context-frugal sprint execution (/msprint <TICKET_ID>) with attachment unpacking, <=8 tool-turn efficiency, mandatory Dual-Test Invariant for BUG-* fixes, and Live End-to-End Verification Before Closure. Use when implementing backlog tickets cleanly end-to-end.
license: MIT
compatibility: Requires Node.js >= 18 for bundled scripts. Compatible with Claude Code, Cursor, GitHub Copilot, Codex, Antigravity, and any Agent Skills client.
metadata:
  author: johnny-saigon
  version: "2.1.0"
  category: execution
  tags: sprint,execution,testing,e2e-verification,bug-fix
---

# Autonomous Backlog Sprint Execution (`/msprint`)

Execute backlog ticket(s) from `docs/backlog.json` (`<TICKET_ID>`) with minimal context waste and uncompromising engineering & verification rigor.

> **Bundled Script Location**: Locate `<skill_dir>` (the directory containing this `SKILL.md`) and run `node "<skill_dir>/scripts/msprint.mjs" ...` and `node "<skill_dir>/scripts/lint-memory.mjs"` from the target project root.

---

## Phase 1: Ingestion, Unpacking & Activation (`0 Token Waste`)
1. Parse ticket ID(s) from the prompt (or list top `todo` tasks via `node "<skill_dir>/scripts/msprint.mjs" list todo`).
2. If executing right after an approved `/mplan` (`implementation_plan.md`), ensure tickets are synced in `docs/backlog.json` (`plan --from-plan [--split]`).
3. If inline file paths or UX/UI `.zip` bundles were attached, attach & unpack them:
   ```bash
   node "<skill_dir>/scripts/msprint.mjs" attach <TICKET_ID> <FILE_PATH>
   node "<skill_dir>/scripts/msprint.mjs" unpack <TICKET_ID>
   ```
4. Mark the ticket `in_progress`:
   ```bash
   node "<skill_dir>/scripts/msprint.mjs" status <TICKET_ID> in_progress
   ```

## Phase 2: Context-Frugal Execution & Rigorous Verification
> **Hard Turn Budget (`<= 8 Tool Turns per Fix`)**:
> - **Memory-First Lookup**: Check `memory-bank/activeContext.md` and `docs/backlog.json` before diagnostics.
> - **Targeted Entry**: Start directly at `ticket.components` and unpacked `docs/attachments/<ID>/extracted/`.
> - **Batched Turns**: Batch file reads into `1` turn, edits into `1-2` turns, and checks/deployments into `1-2` chained shell commands.

1. Implement the approved specification with full type safety, edge-case coverage, and UX fidelity.
2. **Mandatory Dual-Test Invariant for Every Bug Fix (`BUG-*`)**:
   - Create or update **both**: (1) a **Non-Regression Unit/Component Test** asserting the fixed behavior, AND (2) an **End-to-End (E2E) Test** covering the integrated flow.
   - Record root cause, fix, and test paths in `docs/quality/BUG_FIX_RECORDS.md` (if present) or `docs/backlog.json`.
3. **Live End-to-End Verification Before Closure (Non-Negotiable)**:
   - For ANY ticket involving external APIs, OAuth providers, or credentials: **NEVER mark the ticket `done` if required server credentials are missing/placeholder or real provider HTTP requests have not passed.** Keep status `in_progress` and record pending user/agent actions via `msprint.mjs actions <TICKET_ID> --waiting "<summary>" --add "<step>" --owner user`.

## Phase 3: Closure, Memory Sync & Recap
1. Only after deterministic tests and required live E2E verification pass:
   ```bash
   node "<skill_dir>/scripts/msprint.mjs" done <TICKET_ID>
   ```
2. Update `memory-bank/activeContext.md` & `memory-bank/progress.md` (`< 150 lines`), audit with `node "<skill_dir>/scripts/lint-memory.mjs"`, commit with Conventional Commits, and output a concise **Sprint Complete** recap recommending `/mclear` + `/mstart` for the next task.
