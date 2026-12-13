---
name: notebooklm
description: Selectable NotebookLM x Antigravity automation strategies (S1 Deep Research, S2 Zero-Bloat SOP Grounding, S3 Pre-Plan ADR Gap Analysis, S4 Studio Artifact Factory, S5 Proactive Notebook & Source Suggestion Engine with SHA-256 drift detection).
---

# NotebookLM × Antigravity Grounded Knowledge Skill (`/notebooklm`)

Triggered via `/notebooklm [suggest|sync|research|gap-check|studio|config]`.

> **Strict Safety Invariants (`FEAT-156` & Zero Unapproved Uploads)**:
> - **NEVER** create external NotebookLM notebooks, upload sources, or generate Studio artifacts without explicit user confirmation (via `ask_question` or an explicit user command).
> - **NEVER** move, archive, or modify project files (`DESIGN_SYSTEM.md`, `PROMPT_PLAYBOOK.md`, PDFs, etc.). All per-project state lives exclusively in `.agents/notebooklm.json` and `.agents/rules/memory-notebooklm.md`.

---

## Subcommands & Strategy Workflows

### 1. `/notebooklm suggest` or `/notebooklm sync` (**Strategy 5 — Primary Accent**)
1. Run the zero-token local scanner:
   ```bash
   node scripts/notebooklm-advisor.mjs suggest
   ```
2. Present the ranked recommendations (Notebooks to create, heavy specs `> 150` lines / `> 12 KB`, PDFs/attachments, open ticket URLs/Drive links, and **SHA-256 stale sources**) with estimated Turn-1 token savings.
3. If the user wants to sync, call **`ask_question`** (`is_multi_select: true`) letting them pick which Notebooks/sources to create or ingest.
4. For each approved item:
   - Create notebook via `call_mcp_tool("notebooklm", "notebook_create", { title })`, set alias (`alias`) and fleet tags (`tag`), then run `node scripts/notebooklm-advisor.mjs bind <alias> <notebookId> --role <role> --title "<title>"`.
   - Ingest source via `call_mcp_tool("notebooklm", "source_add", { notebook_id, source_type, file_path | url, wait: true })`, then record its SHA-256 hash via `node scripts/notebooklm-advisor.mjs record-source "<pathOrUrl>" <alias> --source-id "<id>" --type <file|url|drive>`.

### 2. `/notebooklm research <topic-or-TICKET_ID>` (**Strategy 1 — Autonomous Deep Research**)
1. Verify `S1` is enabled (`node scripts/notebooklm-advisor.mjs status`).
2. Confirm notebook creation via `ask_question`, then run `research_start(mode="fast"|"deep")` → poll `research_status` → `research_import` into `<project>-research-<slug>`, bind it via `notebooklm-advisor.mjs bind`, and distill key architectural takeaways.

### 3. `/notebooklm gap-check [TICKET_ID]` (**Strategy 2 & 3 — Zero-Bloat Query & Pre-Plan ADR Drift Check**)
1. Load bound notebooks from `.agents/notebooklm.json` (or `.agents/rules/memory-notebooklm.md`).
2. Run `notebook_query` (and optionally `cross_notebook_query` with `tags: "fleet,architecture"`) against the active plan or ticket to surface specification drift, undocumented constraints, and edge cases before `Proceed`.

### 4. `/notebooklm studio <briefing|mind_map|slide_deck|audio|video>` (**Strategy 4 — Studio Artifact Factory**)
1. Verify `S4` is enabled and confirm the target notebook + artifact format via `ask_question`.
2. Call `call_mcp_tool("notebooklm", "studio_create", { notebook_id, artifact_type, confirm: true })`, poll `studio_status`, and download via `download_artifact` when requested.

### 5. `/notebooklm config` (Per-Project Strategy Toggle)
1. Show current strategy toggles via `node scripts/notebooklm-advisor.mjs status`.
2. Let the user enable/disable any subset of `S1,S2,S3,S4,S5`:
   ```bash
   node scripts/notebooklm-advisor.mjs enable S1,S2,S3,S5
   node scripts/notebooklm-advisor.mjs disable S4
   ```
