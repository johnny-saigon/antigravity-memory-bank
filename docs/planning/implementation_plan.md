# Implementation Plan — `[FEAT-160]` Selectable NotebookLM × Antigravity Strategies & Proactive Suggestion Engine

## 1. Goal Description & Research Synthesis

### 1.1 Analysis of Mihailo Zoin's Framework + Extended 2026 NotebookLM × Antigravity Research
Combining **Google NotebookLM** (strictly source-grounded Gemini knowledge engine, `0` web hallucination, 50+ sources per notebook) with **Google Antigravity** (autonomous coding & execution agent) over the **Model Context Protocol (`notebooklm-mcp` + `nlm v0.16.9` CLI)** solves the single biggest bottleneck in agentic software engineering: **The Context Wall**.

When large specifications (`DESIGN_SYSTEM.md`, `PROMPT_PLAYBOOK.md`, 200-page API PDFs, compliance docs, or research dossiers) are read directly into an active coding thread, every subsequent tool turn re-serializes `15k–60k` raw tokens (burning `120k–400k+` cumulative tokens per ticket and diluting model attention). Offloading heavy reference corpora into project-bound NotebookLM notebooks turns our **3-Tier Memory Bank** into a **4-Tier Zero-Bloat Knowledge Architecture**:

```mermaid
flowchart TD
  T1["Tier 1: Global Policies (~/.gemini/GEMINI.md · < 50 lines)"] --> T2["Tier 2: Progressive Disclosure Rules (.agents/rules/*.md · trigger: model_decision)"]
  T2 --> T3["Tier 3: Lean Workspace Memory (AGENTS.md < 50L + memory-bank/*.md < 150L)"]
  T3 --> T4["NEW Tier 4: Grounded Deep Corpus (NotebookLM MCP + nlm v0.16.9)\nHeavy Specs (>150L), PDFs, Playbooks, URLs, Substack, Drive & Research"]
  S5["Strategy 5 Engine (scripts/notebooklm-advisor.mjs)\n5 Read-Only Detectors + SHA-256 Staleness Registry"] -. "Proactive Suggestions\n(/start, /backlog-plan, CLI)" .-> T4
```

### 1.2 The 5 Selectable Strategies (Mapped to Installed `notebooklm` MCP & `nlm v0.16.9` Primitives)

| ID | Strategy (Mihailo Zoin + Extended AGY Research) | Host MCP / `nlm` Primitives Used | How Memory Bank Operationalizes It |
| :---: | :--- | :--- | :--- |
| **`S1`** | **Autonomous Deep Research & Dynamic Sourcing** | `research_start(mode="fast"\|"deep")` → `research_status` → `research_import`, `notebook_create`, `alias(set)` | From any `TO DO` / `READY` ticket or topic prompt, autonomously discovers `10–40` web/Drive sources, imports them into a dedicated `<project>-research-<ticket>` notebook, binds an alias, and distills constraints. |
| **`S2`** | **Zero-Bloat Institutional Knowledge & SOP Codification** | `source_add(file\|text\|url\|drive)`, `notebook_query`, `.agents/rules/memory-notebooklm.md` (`trigger: model_decision`) | Keeps root `AGENTS.md` `< 50` lines and `memory-bank/*.md` `< 150` lines while heavy playbooks (`DESIGN_SYSTEM.md`, `PROMPT_PLAYBOOK.md`, PDFs, OpenAPI specs) reside in NotebookLM. Auto-generates a `model_decision` rule teaching AGY *which* notebook alias to query on demand (`~94%` Turn-1 token reduction). |
| **`S3`** | **Pre-Plan Decision, ADR Drift & Gap-Analysis Protocol** | `notebook_query`, `cross_notebook_query(tags=...)` hooked into `/backlog-plan` | Before locking `implementation_plan.md` in `/backlog-plan`, cross-examines the proposed plan against the project's bound NotebookLM corpus (and cross-fleet `--tags "fleet,<domain>"`) to catch specification drift, missing edge cases, and security/API mismatches *before* `Proceed`. |
| **`S4`** | **Programmatic Multi-Format Studio Artifact Factory** | `studio_create(report\|mind_map\|slide_deck\|audio\|video\|data_table\|quiz)`, `report(Interactive)`, `download_artifact` | Converts bound notebooks or completed sprint `walkthrough.md` milestones into Executive Briefing Docs, Architecture Mind Maps, Slide Decks, or Deep-Dive Audio/Video Overviews (strictly gated by `confirm=true`). |
| **`S5`**<br>*(Accent)* | **Proactive Notebook & Source Suggestion Engine + Living Pipelines** | Local zero-token SHA-256 scanner (`scripts/notebooklm-advisor.mjs`) + `source_add`, `nlm source stale/sync`, `pipeline(create\|run)`, `tag(add)` | Continuously audits local repo docs, attachments, ticket URLs, and SHA-256 content hashes **read-only (`0` AI tokens)** during `/start`, `/backlog-plan`, and CLI `notebooklm suggest`, recommending exact Notebook creations, source ingestions, and stale-source refreshes **without ever uploading without user confirmation**. |

### 1.3 Extended AGY × NotebookLM Architectural Insights Incorporated
- **Context-Wall Token Economics (`~94%` Turn-1 Reduction)**: Reading a `40 KB` `DESIGN_SYSTEM.md` + `30 KB` API spec directly into an Antigravity coding thread injects `~17,500` tokens that get re-billed across an 8-turn implementation (`~140,000` cumulative input tokens). Querying a project-bound NotebookLM alias via `notebook_query` returns a `~600–1,000`-token citation-grounded synthesis (`< 8,000` cumulative tokens across 8 turns) with `0` hallucination outside the uploaded corpus.
- **Cross-Fleet Federated Knowledge (`nlm tag` + `cross_notebook_query`)**: Auto-tagging project notebooks with `fleet,<project-slug>,<role>` lets any repo query shared institutional patterns across the entire fleet (e.g., `cross_notebook_query(tags="fleet,architecture")`) without duplicating sources.
- **SHA-256 Local-to-Cloud Drift Prevention**: Because `nlm source sync` natively tracks Google Drive revisions while local Markdown/PDF uploads (`sourceType: "file"`) are point-in-time snapshots, storing local SHA-256 hashes in `.agents/notebooklm.json` closes the freshness gap—flagging edited local specs during `/start` before an agent queries stale knowledge.

---

## 2. User Review Required

> [!IMPORTANT]
> - **Zero Unapproved Uploads / External Mutations**: Per your selection, **Strategy 5 (`S5`) is strictly suggest-first**. `/start`, `/start-all`, `/backlog-plan`, and `npx antigravity-memory-bank notebooklm suggest` perform **100% local, zero-token read-only analysis** (`< 80ms`) and surface ranked suggestions with estimated token savings. Notebooks are created and sources are uploaded **only** when you explicitly approve (`npm run notebooklm apply`, `/notebooklm sync`, or confirming via `ask_question`).
> - **100% Compliant with Immutable Project Repository Non-Intrusiveness Rule (`FEAT-156`)**:
>   - All per-project NotebookLM state lives exclusively inside `.agents/notebooklm.json` and `.agents/rules/memory-notebooklm.md`.
>   - Heavy project files (`DESIGN_SYSTEM.md`, `PROMPT_PLAYBOOK.md`, `docs/*.pdf`, etc.) remain **in place byte-for-byte** — they are never moved, archived, or modified.
> - **Multi-Account Google Profile Safety**: `.agents/notebooklm.json` supports an optional `preferredProfile` (defaulting to the active `nlm` profile, e.g., `designengineering`) so work/client repos never accidentally push sources to a personal Google account.

---

## 3. Proposed Changes

### 3.1 Per-Project Configuration & SHA-256 Freshness Schema (`.agents/notebooklm.json`)
Created/managed non-intrusively inside `.agents/notebooklm.json`:
```json
{
  "version": "1.0.0",
  "project": "antigravity-memory-bank",
  "preferredProfile": "designengineering",
  "enabledStrategies": ["S1", "S2", "S3", "S4", "S5"],
  "notebooks": [
    {
      "alias": "agy-memory-bank-arch",
      "notebookId": "<uuid>",
      "title": "antigravity-memory-bank — Architecture & Specs",
      "role": "architecture",
      "tags": ["fleet", "antigravity-memory-bank", "architecture"]
    }
  ],
  "ingestedSources": {
    "docs/PLANNING_GUIDE.md": {
      "notebookAlias": "agy-memory-bank-arch",
      "sourceId": "<uuid>",
      "sourceType": "file",
      "sha256": "<64-hex>",
      "bytes": 15964,
      "ingestedAt": "2026-12-13T14:00:00.000Z"
    }
  },
  "dismissedSuggestions": []
}
```

### 3.2 Strategy 5 Proactive Suggestion & Execution Engine (`[FEAT-160]`)
- **[NEW]** [scripts/notebooklm-advisor.mjs](file:///Users/jbb/Documents/antigravity-memory-bank/scripts/notebooklm-advisor.mjs) & **[NEW]** [templates/scripts/notebooklm-advisor.mjs](file:///Users/jbb/Documents/antigravity-memory-bank/templates/scripts/notebooklm-advisor.mjs)
  - Pure Node.js ES Module (`0` npm dependencies) implementing:
    1. **5-Detector Proactive Scanner (`scanWorkspaceNotebookOpportunities(rootDir, opts)`)**:
       - **Detector 1 (`heavy_markdown_spec`)**: Finds root & `docs/**` `.md`/`.txt`/`.yaml`/`.json` specs exceeding `150` lines or `12 KB` (excluding `node_modules`, `dist`, `memory-bank/*.md` `<150L`, `docs/backlog.json`, `docs/backlog.html`, `package-lock.json`) and computes exact **Turn-1 Token Savings** (`Math.round(bytes / 4)` tokens saved per turn when offloaded to `S2` NotebookLM RAG).
       - **Detector 2 (`binary_media_asset`)**: Finds unindexed `.pdf`, `.docx`, `.pptx`, `.csv`, `.epub`, and architecture diagrams in `docs/` and `docs/attachments/<TICKET_ID>/` matching `notebooklm` MCP's 43 supported file extensions.
       - **Detector 3 (`backlog_external_urls`)**: Scans open (`todo`, `ready`, `in_progress`) tickets in `docs/backlog.json` for external documentation URLs, Substack posts, YouTube videos, and Google Drive links (`drive.google.com` / `docs.google.com`) not yet in `ingestedSources`.
       - **Detector 4 (`stale_ingested_source`)**: Recomputes SHA-256 for every local file in `ingestedSources`; when a tracked file has been edited since `ingestedAt`, emits a high-priority **`🔄 Stale Source Refresh`** suggestion so NotebookLM never answers from outdated specs.
       - **Detector 5 (`notebook_cluster_Bootstrap`)**: Recommends creating domain-clustered project notebooks (`<slug>-architecture` for specs/ADRs, `<slug>-design` for UX/brand/playbooks, or `<slug>-research-<ticketId>` for `S1` deep research) with standard fleet tags (`fleet,<slug>,<role>`) when no matching notebook is bound yet.
    2. **CLI Subcommands (`node scripts/notebooklm-advisor.mjs <cmd>`)**:
       - `status` / `--compact`: Fast `< 80ms` one-screen or 3-line summary for `/start` and `/start-all` (only prints when `S5` is enabled and actionable suggestions exist).
       - `suggest [--ticket <ID>] [--json]`: Detailed ranked report grouping **Suggested Notebooks to Create**, **Suggested New Sources to Ingest**, and **Stale Sources to Re-Sync**, with token-savings ROI and exact `nlm` / MCP payloads.
       - `enable <S1..S5>` / `disable <S1..S5>`: Toggles active strategies per project in `.agents/notebooklm.json`.
       - `bind <alias> <notebookId> [--role <architecture|design|research>] [--title "<title>"]`: Binds an existing NotebookLM notebook and refreshes `.agents/rules/memory-notebooklm.md`.
       - `dismiss <key>`: Permanently mutes a suggestion path/URL in `dismissedSuggestions`.
       - `apply [--id <SUGGESTION_ID>] [--all]`: Confirmation-gated executor that invokes `~/.local/bin/nlm` (`notebook create`, `alias set`, `tag add`, `source add`) when available (or outputs exact `call_mcp_tool("notebooklm", ...)` JSON batch steps for the Antigravity agent), records SHA-256 hashes in `.agents/notebooklm.json`, and regenerates `.agents/rules/memory-notebooklm.md`.
       - `pipelines --install`: Writes 3 reusable `nlm` YAML pipeline templates (`agy-project-corpus.yaml`, `agy-ticket-research.yaml`, `agy-sprint-briefing.yaml`) into `~/.notebooklm-mcp-cli/pipelines/` if `nlm` is installed.

### 3.3 Progressive Disclosure Rule & `/notebooklm` Skill (`[FEAT-160]`)
- **[NEW]** [skills/notebooklm/SKILL.md](file:///Users/jbb/Documents/antigravity-memory-bank/skills/notebooklm/SKILL.md) & **[NEW]** [.agents/skills/notebooklm/SKILL.md](file:///Users/jbb/Documents/antigravity-memory-bank/.agents/skills/notebooklm/SKILL.md)
  - Full interactive skill (`/notebooklm [suggest|sync|research|gap-check|studio|config]`) guiding Antigravity to:
    1. Run `node scripts/notebooklm-advisor.mjs suggest` and present selectable Notebook/Source recommendations via `ask_question` before calling `notebook_create` / `source_add`.
    2. Execute **`S1` Deep Research** (`research_start` → `research_status` → `research_import`), **`S2` Zero-Bloat Querying** (`notebook_query`), **`S3` Pre-Plan ADR Gap Analysis** (`notebook_query` / `cross_notebook_query`), and **`S4` Studio Artifact Generation** (`studio_create` with user `confirm=true`).
- **Auto-Generated Progressive Disclosure Rule (`.agents/rules/memory-notebooklm.md`)**:
  - Generated automatically whenever `.agents/notebooklm.json` has `>= 1` bound notebook and `S2` is enabled:
    - Uses valid `trigger: model_decision` frontmatter (`description: "Apply whenever needing deep specification details, brand/design playbooks, external API contracts, research sources, or ADR history indexed in this project's bound NotebookLM notebooks."`) listing the bound Notebook aliases, tags, and ingested source titles so Antigravity calls `notebook_query` instead of loading massive raw files into context!

### 3.4 Integration into `/start`, `/backlog-plan`, CLI & Linter (`[FEAT-160]`)
- **[MODIFY]** [skills/start/SKILL.md](file:///Users/jbb/Documents/antigravity-memory-bank/skills/start/SKILL.md) & [.agents/skills/start/SKILL.md](file:///Users/jbb/Documents/antigravity-memory-bank/.agents/skills/start/SKILL.md)
  - Append `&& node scripts/notebooklm-advisor.mjs --compact` to Step 0 pre-flight so `/start` surfaces a concise, 0-token `📚 NotebookLM Suggestions` callout whenever unindexed heavy specs or stale sources are detected (never uploading automatically).
- **[MODIFY]** [skills/backlog-plan/SKILL.md](file:///Users/jbb/Documents/antigravity-memory-bank/skills/backlog-plan/SKILL.md) & [.agents/skills/backlog-plan/SKILL.md](file:///Users/jbb/Documents/antigravity-memory-bank/.agents/skills/backlog-plan/SKILL.md)
  - In Phase 1, run `node scripts/notebooklm-advisor.mjs --ticket <TICKET_ID>`:
    - If **`S5`** detects unindexed ticket URLs/attachments or heavy related specs, include a 1-click option to ingest them into NotebookLM.
    - If **`S3`** is enabled and the project has a bound notebook, run a grounded `notebook_query` gap-analysis check against the bound notebook to catch spec drift and edge cases before finalizing `implementation_plan.md`.
- **[MODIFY]** [bin/cli.mjs](file:///Users/jbb/Documents/antigravity-memory-bank/bin/cli.mjs)
  - Add top-level CLI command `npx antigravity-memory-bank notebooklm [status|suggest|enable|disable|bind|dismiss|apply|pipelines]` delegating to `scripts/notebooklm-advisor.mjs`.
  - Update `installSyncAndHooks()`, `initMemory()`, `uninstallMemory()`, and `TRICKLE_UP_FILE_MAP` to install/upgrade/remove `scripts/notebooklm-advisor.mjs`, `.agents/skills/notebooklm/SKILL.md`, `~/.gemini/config/skills/notebooklm/SKILL.md`, and `package.json` scripts (`"notebooklm"`, `"notebooklm:suggest"`, `"notebooklm:status"`).
  - In `fleet start` (`runFleetCommand`), include a compact NotebookLM suggestion counter per repo if `.agents/notebooklm.json` or heavy unindexed docs exist.
- **[MODIFY]** [AGENTS.md](file:///Users/jbb/Documents/antigravity-memory-bank/AGENTS.md), [templates/AGENTS.md.tpl](file:///Users/jbb/Documents/antigravity-memory-bank/templates/AGENTS.md.tpl), [scripts/lint-memory.mjs](file:///Users/jbb/Documents/antigravity-memory-bank/scripts/lint-memory.mjs), & [package.json](file:///Users/jbb/Documents/antigravity-memory-bank/package.json)
  - Add `[/notebooklm](.agents/skills/notebooklm/SKILL.md)` to the `Skills:` line in `AGENTS.md` / `AGENTS.md.tpl` (`32/50` lines preserved).
  - Register `['scripts/notebooklm-advisor.mjs', 'templates/scripts/notebooklm-advisor.mjs']` and `['skills/notebooklm/SKILL.md', '.agents/skills/notebooklm/SKILL.md']` in `scripts/lint-memory.mjs` (`19/19` template parity pairs).

### 3.5 Unit & E2E Non-Regression Suite (`[FEAT-160]`)
- **[MODIFY]** [tests/cli-e2e.test.mjs](file:///Users/jbb/Documents/antigravity-memory-bank/tests/cli-e2e.test.mjs)
  - Add test `3u. FEAT-160: selectable NotebookLM strategies (S1-S5), 5-detector proactive suggestion engine, SHA-256 stale-source tracking, model_decision rule generation, and zero unapproved uploads`:
    1. Seed a temporary repo with a heavy `220`-line `DESIGN_SYSTEM.md`, a PDF attachment `docs/attachments/FEAT-101/api-spec.pdf`, and an open backlog ticket containing an external spec URL + Google Drive doc URL.
    2. Run `cli.mjs upgrade` and verify `scripts/notebooklm-advisor.mjs` and `.agents/skills/notebooklm/SKILL.md` are installed without moving or altering `DESIGN_SYSTEM.md` (`FEAT-156`).
    3. Run `cli.mjs notebooklm suggest --json` and assert all detectors fire (`notebook_cluster_bootstrap`, `heavy_markdown_spec` with token-savings estimate, `binary_media_asset`, `backlog_external_urls`) while `0` external uploads occur.
    4. Test `enable` / `disable` strategy selection (`disable S4`, `enable S1,S2,S3,S5`), `bind` notebook alias (verifying `.agents/rules/memory-notebooklm.md` is generated with valid `trigger: model_decision` frontmatter), SHA-256 staleness detection after modifying `DESIGN_SYSTEM.md` (`stale_ingested_source`), and `dismiss` suppression.

---

## 4. Verification Plan

1. **Line Budget, Frontmatter & 19-Pair Template Parity Audit**:
   ```bash
   node scripts/lint-memory.mjs
   ```
   - Must pass with `0` violations (`AGENTS.md` `< 50` lines, all `memory-bank/*.md` `< 150` lines, valid `trigger: model_decision` frontmatter, and `19/19` byte-identical template parity pairs).
2. **Full Automated Unit, Contract & E2E Suite**:
   ```bash
   npm test
   ```
   - Must pass `33/33` tests (`0` failures), including `3r. FEAT-156` and `3u. FEAT-160`.
3. **Live Host & Fleet Smoke Verification**:
   ```bash
   node bin/cli.mjs notebooklm suggest && node bin/cli.mjs fleet upgrade -y --no-trickle-up
   ```
   - Verify live read-only `S5` suggestions on `antigravity-memory-bank` and `BleedingEdgeDesign` (confirming `DESIGN_SYSTEM.md` and `PROMPT_PLAYBOOK.md` are detected as high-ROI `S2`/`S5` NotebookLM candidates while remaining `100%` untouched on disk!).
