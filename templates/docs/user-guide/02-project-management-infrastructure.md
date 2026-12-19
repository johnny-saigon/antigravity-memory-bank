# Part 2: Project Management Infrastructure Guide 📋

> **Navigation**: [📘 User Guide Home](../USER_GUIDE.md) · [← Part 1: Installation & Setup](01-installation-and-setup.md) · **Part 2: Project Management** · [Part 3: AI & NotebookLM →](03-ai-workflows-and-notebooklm.md)

This chapter explains how to run your day-to-day software delivery lifecycle—**zero-token task tracking**, **interactive Kanban**, **4-pillar living specifications**, **non-regression test gates**, **shared Hexagonal Bricks**, and **CI synchronization**—without burning AI tokens on project management overhead.

---

## 1. Zero-Token Decoupled Backlog (`docs/backlog.json`)

Capturing a task idea inside an AI chat loads system prompts, memory, tool schemas, and history (**15,000–35,000 tokens per message**). Instead, capture and triage tasks locally in milliseconds at **0 AI tokens**:

```bash
# List all tasks (or filter by status / priority):
npm run backlog list
npm run backlog list ready

# Capture a new ticket with components, priority, and attachments:
npm run backlog add "Add Passkey Login" \
  --type feature \
  --priority high \
  --desc "Support WebAuthn passkeys alongside Google/Apple OAuth" \
  --components "src/auth/passkey.ts,src/routes/auth.ts" \
  --attach "~/Downloads/passkey-ux.zip"

# Split a multi-phase ticket into atomic child tickets:
npm run backlog split FEAT-101 "Backend WebAuthn verifier" "Frontend Passkey UI"

# Inspect open child tickets of active parents:
npm run backlog children --open-only

# Track blocking Action Items (user vs. antigravity ownership):
npm run backlog actions FEAT-101 --waiting "Apple RP ID domain verification" --add "Upload apple-app-site-association" --owner user

# Get a Quality-to-Credit ROI & AGY model recommendation for a ticket:
npm run backlog advise FEAT-101
```

You can also capture a ticket in chat with zero planning overhead using **`/backlog-add <idea>`** (strictly `TO DO`, `0` planning/coding credits burned).

### Strict Kanban Lifecycle (`TO DO` → `READY` → `IN PROGRESS` → `DONE`)

```mermaid
stateDiagram-v2
  [*] --> TODO: npm run backlog add / /backlog-add
  TODO --> READY: stage-plan (🔒 Planning...) -> write implementation_plan.md (⏳ Awaiting Proceed)
  READY --> IN_PROGRESS: Click Proceed or /backlog-start (⚡ Coding Live...)
  READY --> TODO: 🔓 Unlock (escape hatch if plan cancelled)
  IN_PROGRESS --> DONE: Tests pass -> npm run backlog done ID
  IN_PROGRESS --> IN_PROGRESS: Partial delivery -> done ID --residual "Task A|Task B" (spawns a/b children)
```

---

## 2. Interactive Review Pane Kanban (`backlog.html` & Port `4199`)

Every backlog mutation renders an interactive Kanban board (`docs/backlog.html`, mirrored into Antigravity's Review pane brain directory) backed by a lightweight local HTTP bridge on **`http://127.0.0.1:4199`**:

```bash
npm run backlog render   # Regenerate docs/backlog.html + docs/BACKLOG.md + planning artifacts
npm run backlog serve    # Start local sync bridge on port 4199 (0.0% idle CPU, visibility-aware polling)
```

### Key Interactive Board Capabilities
- **Click-to-Add `TO DO` Modal**: Capture new ideas directly from the board without disturbing active `IN PROGRESS` work.
- **Drag-and-Drop & `📐 Plan` / `💻 Code` Modals**: Dragging `TO DO` → `READY` (or clicking **`📐 Plan`**) opens the Stage-A Planning Model Picker; dragging `READY` → `IN PROGRESS` (or clicking **`💻 Code`**) opens the Stage-B Coding Model Picker and dispatches the prompt straight into Antigravity's Prompt window.
- **Planning Lock & `🔓 Unlock` Escape Hatch**: While an agent is drafting a plan, the card displays a locked badge (`🔒 Planning...`) until `implementation_plan.md` is ready (`⏳ Awaiting Proceed`). If you cancel mid-plan, click **`🔓 Unlock`** to return the card cleanly to `TO DO`.
- **Detail Drawer & Residual Children**: Inspect full specs, attachments, action items, and residual sub-tickets (`FEAT-101a`, `FEAT-101b`) inline.

---

## 3. UX/UI `.zip` Attachments & Design-Token Ingestion

When working from Stitch, Figma, or design exports, attach archives directly to the ticket:

```bash
npm run backlog attach FEAT-101 ~/Downloads/stitch-export.zip
npm run backlog unpack FEAT-101
```

`unpack` extracts `.zip`, `.tar.gz`, and `.tgz` bundles into `docs/attachments/<TICKET_ID>/extracted/` and categorizes design tokens (`tokens.json`, `DESIGN.md`, Tailwind configs), HTML/TSX markup, and reference screenshots so `/backlog-plan` and `/backlog-start` ingest them directly without manual copy-paste.

> **Live Design MCP Servers (Stitch & Figma)**: Instead of exporting `.zip` bundles manually every time, Antigravity can also pull designs and tokens directly via MCP—using your pre-authenticated **`stitch`** MCP server (`jbb@avilo.capital`, `jbb@designengineering.io`, `jbouquet@gmail.com`) or the **Figma** Marketplace plugin (`antigravity-plugins-partners/plugin/figma`, for turning Figma designs into production code and mapping Code Connect components). See **[Section 7 — MCP Servers Installation, Pre-Authorization & Live Examples](#7-mcp-servers-installation-pre-authorization--live-examples)** below for setup details and the full MCP inventory.

---

## 4. Canonical 4-Pillar Living Documentation Hierarchy (`docs/INDEX.md`)

Instead of letting `memory-bank/*.md` exceed `150` lines, detailed living specifications live under `docs/` and are indexed in `docs/INDEX.md` (bridged on demand via `.agents/rules/docs-living-specs.md`):

| Pillar | Canonical Living Documents | Purpose |
| :--- | :--- | :--- |
| **Architecture** | `docs/architecture/{LOGICAL_ARCHITECTURE,TECHNICAL_ARCHITECTURE,SECURITY_AND_COMPLIANCE}.md` | Domain entities, API routes, DB schemas, OAuth/GDPR & security invariants |
| **Design & UX** | `docs/design/{DESIGN,UX_BRIEF,BRAND_BOOK}.md` | User journeys, screen inventory, color/typography tokens & slot overrides |
| **Quality & QA** | `docs/quality/{TEST_PLAN_AND_SUITES,BUG_FIX_RECORDS}.md` | Test suites, pre-release gates & `BUG-*` root-cause analysis (RCA) records |
| **Operations** | `docs/operations/MIGRATION_AND_RELEASE_LOG.md` | Release milestones, DB migrations & installed Hexagonal Bricks |

### Commands
```bash
npm run docs:sync    # Harvest routes, schemas, tests & backlog milestones into the 4 pillars
npm run docs:lint    # Validate all 10 living docs & 0 broken links in docs/INDEX.md
npx antigravity-memory-bank organize --dry-run   # Opt-in preview of root doc organization
```

---

## 5. Behavioral Testing Infrastructure & Non-Negotiable Quality Gates

Defined in `.agents/rules/testing-paradigm.md` and enforced by `scripts/lint-memory.mjs`:

1. **Zero "Grep-as-E2E" (`QA-782` Linter Guard)**: Checking source code with `fs.readFileSync().toContain()` is strictly a *Prebuild Static Config Guard*—it **never** counts as a unit, non-regression, or E2E test.
2. **Mandatory Dual-Test & Warm `N → N+1` Invariant for Every `BUG-*`**:
   - **Red-First Unit/State-Machine Non-Regression Test**: Reproduces the bug before the fix and verifies back-to-back warm sequential operations (`Op 1 → Op 2` without wiping session state mid-flow).
   - **Real End-to-End (E2E) Test**: Compiles and executes through the real toolchain (`node --test`, `swift test`, `gradle test`, `cargo test`, or Playwright/Simulator smoke gates).
3. **Live External Integration Gate**: Never mark OAuth, payment, or third-party integration tickets `done` until live credentials are configured and real provider HTTP requests pass end-to-end.
4. **Root Viewport & Compiled Bundle Proof for UI Layout Fixes**: Always verify layout/overflow fixes against the browser's root rendering context (`html`/`body` viewport) and inspect the compiled production bundle before closing.

---

## 6. Hexagonal Bricks, Trickle-Up Harvesting & GitHub CI

- **Shared Hexagonal Bricks (`npx antigravity-memory-bank brick`)**: Install cross-project capabilities (such as `user-profile` with 4-provider Google/Apple/Microsoft/Facebook OAuth) split into **Tier A (Headless Hooks)**, **Tier B (CSS/Theme Tokens)**, and **Tier C (Slot Overrides)**:
  ```bash
  npx antigravity-memory-bank brick list
  npx antigravity-memory-bank brick install user-profile --platforms web --with-schema
  npx antigravity-memory-bank brick doctor user-profile
  ```
- **Trickle-Up Fix Harvesting (`trickle-up`)**: Improvements made to shared Memory Bank scripts inside a downstream repo can trickle back upstream—auto-accepted for repo owner commits (protected by an `80%` minimum size guard against truncated stubs) or held as a `TO DO` review ticket with a `.patch` attachment for external contributors.
- **GitHub Actions CI (`.github/workflows/memory-bank-sync.yml`)**: Automatically audits line budgets, rule frontmatter, and `docs/INDEX.md` link integrity (ignoring ephemeral git-ignored `backlog.html`), with `concurrency:` serialization and `git pull --rebase --autostash` (`FEAT-159`) so parallel pushes never race.

---

## 7. MCP Servers Installation, Pre-Authorization & Live Examples

**Model Context Protocol (MCP)** servers connect Antigravity directly to your cloud providers, source control, design tools, OAuth portals, and knowledge bases. Rather than configuring credentials per repository, install MCP servers once globally in **`~/.gemini/config/mcp_config.json`** (or via the **Antigravity Plugins Manager**), and let Memory Bank's `init` / `upgrade` / `sync` automatically index them into `memory-bank/integrationsAndCustomizations.md` as `✅ AUTHENTICATED` so agents invoke `call_mcp_tool` without redundantly asking for logins or API keys.

### 7.1 How to Install & Wire an MCP Server into AGY + Memory Bank
1. **Register the Server in `~/.gemini/config/mcp_config.json`** (or install a Marketplace plugin via `search_marketplace`):
   - **Local Node / Python Bridge (`stdio`)**: Point `command` and `args` to a local script (e.g. `~/.gemini/antigravity/bin/apple_mcp.cjs` or `~/.gemini/antigravity/bin/ovh_mcp.py`).
   - **NPM Package (`npx`)**: Run official or partner MCP packages on demand (e.g. `npx @azure/mcp@latest`, `npx @cloudflare/mcp-server-cloudflare`, `npx resend-mcp`).
   - **Remote OAuth / HTTP MCP (`mcp-remote` or URL)**: Connect hosted MCP endpoints (e.g. `https://stitch.googleapis.com/mcp` or `npx mcp-remote https://mcp.lucid.app/mcp` with cached OAuth2 tokens in `~/.mcp-auth/mcp-remote-v1`).
2. **Store Credentials Outside Git**: Place tokens in `~/.github_token`, `~/.stripe_token`, `~/.ovh_credentials.json`, `~/.meta_credentials.json`, or CLI sessions (`~/.azure/`, `~/.linkedin_mcp/`, `~/.notebooklm-mcp-cli/`)—never inside committed `.env` files.
3. **Auto-Index into Memory Bank**: Run `npm run memory:sync` (or let `.agents/hooks.json` run automatically). Memory Bank reads `~/.gemini/config/mcp_config.json`, masks secrets, counts available tool schemas, and updates `memory-bank/integrationsAndCustomizations.md`.
4. **Verify Pre-Authorized Access**: Check `memory-bank/integrationsAndCustomizations.md` or run `/context` in chat to confirm `✅ AUTHENTICATED` status.

### 7.2 Complete Live MCP Server Inventory (Examples)

| Category | MCP Server | Bridge / Package | Tools | Auth Store / Session Example |
| :--- | :--- | :--- | :---: | :--- |
| **Apple & Mobile** | `apple` | `~/.gemini/antigravity/bin/apple_mcp.cjs` | 13 | Key `Y9V6TK5R8A` · `credentials/AuthKey.p8` (App Store Connect, TestFlight, Xcode Cloud) |
| **Apple Mail** | `apple-mail` | `~/.local/bin/apple-mail-mcp` | 8 | Local `stdio` session (mailboxes, threads, attachments) |
| **Cloud & Infra** | `azure-mcp` | `npx @azure/mcp@latest` | 74 | `~/.azure` CLI session (AKS, Key Vault, Postgres, Storage, Monitor) |
| **Cloud & Edge** | `cloudflare` | `npx @cloudflare/mcp-server-cloudflare` | 89 | `CLOUDFLARE_API_TOKEN` (Workers, KV, R2, D1, Queues, DNS, AI) |
| **Identity & OAuth** | `entra` | `~/.gemini/antigravity/bin/entra_mcp.cjs` | 4 | `az` Graph session `~/.azure` (Entra OAuth apps, redirect URIs, secrets) |
| **DNS & Domains** | `ovh` | `~/.gemini/antigravity/bin/ovh_mcp.py` | 8 | `~/.ovh_credentials.json` (`ovh-eu` DNS zones, records, nameservers) |
| **Source Control** | `github` | `@modelcontextprotocol/server-github` | 26 | `~/.github_token` PAT (repos, branches, PRs, issues, code search) |
| **Design Registry** | `bleeding-edge-design-registry` | `/opt/homebrew/bin/node` | 4 | Local `stdio` session (design bricks, route recommendations, interaction audit) |
| **Design & Diagrams** | `lucid` | `npx mcp-remote` (`https://mcp.lucid.app/mcp`) | 38 | OAuth2 cache `~/.mcp-auth/mcp-remote-v1` (ERDs, sequence & Mermaid diagrams) |
| **UI Prototyping** | `stitch` *(3 accounts)* | `https://stitch.googleapis.com/mcp` | 18 | Multi-account OAuth (`jbb@avilo.capital`, `jbb@designengineering.io`, `jbouquet@gmail.com`) |
| **Web & Sites** | `wix_mcp` | Wix Marketplace Plugin | 34 | Wix OAuth session (Headless, Studio Two, REST/SDK docs, site APIs) |
| **AI Knowledge** | `notebooklm` | `~/.local/bin/notebooklm-mcp` | 55 | `~/.notebooklm-mcp-cli/profiles/designengineering` (`jbb@designengineering.io`) |
| **Image Gen** | `midjourney` | `~/.gemini/antigravity/bin/midjourney_mcp.sh` | 25 | `~/Library/Application Support/mj` (Camoufox profile & `user_id`) |
| **Video Gen** | `kling-ai_kling-ai` | Kling AI Marketplace Plugin | 18 | Kling AI account session (text/image-to-video, motion control) |
| **Email & Comms** | `resend` | `npx resend-mcp` | 142 | `RESEND_API_KEY` (domains, templates, broadcasts, inbound threads, webhooks) |
| **Payments** | `stripe` | `~/.gemini/antigravity/bin/stripe_mcp_bridge.cjs` | 10 | `~/.stripe_token` API key (docs, API search/read/write, analytics) |
| **Social & Ads** | `meta` | `~/.gemini/antigravity/bin/meta_mcp.cjs` | 7 | `~/.meta_credentials.json` (Meta App permissions, test users, tokens) |
| **Social** | `instagram` | `node` | 1 | `CHROME_USER_DATA_DIR` → `~/.instagram-mcp-chrome` |
| **Professional** | `linkedin` | `~/.local/bin/linkedin-mcp` | 29 | `~/.linkedin_mcp` browser session (profile, posts, feed, messaging) |
| **Media & Audio** | `spotify` | `/opt/homebrew/bin/node` | 31 | Local `stdio` session (playlists, playback, search) |
| **NAS Storage** | `ugnas` | UGREEN NAS Plugin | — | Local NAS integration |

> **Multi-Account Tip**: When a plugin or MCP server has multiple connected accounts (such as `stitch`), inspect connected identities with `list_plugin_accounts` and select a specific account for CLI commands using `AGY_ACCOUNT=<account>`.
