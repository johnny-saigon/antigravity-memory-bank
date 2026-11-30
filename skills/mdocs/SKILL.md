---
name: mdocs
description: Canonical 10-document Living Documentation Hierarchy & Deep Codebase Harvester (/mdocs). Scaffolds docs/INDEX.md + 4 pillars (architecture, design, quality, operations), classifies legacy docs into docs/archive/, harvests README/memory-bank, and extracts routes/schemas/tokens.
license: MIT
compatibility: Requires Node.js >= 18 for bundled script. Compatible with Claude Code, Cursor, GitHub Copilot, Codex, Antigravity, and any Agent Skills client.
metadata:
  author: johnny-saigon
  version: "2.1.0"
  category: documentation
  tags: living-docs,architecture-docs,harvester,design-system,changelog
---

# Canonical Living Documentation & Deep Harvester (`/mdocs`)

Maintain deep, always-accurate living specs in `docs/` (`docs/INDEX.md` + 4 pillars) while keeping `memory-bank/*.md` strictly under **150 lines**.

> **Bundled Script Location**: Locate `<skill_dir>` (the directory containing this `SKILL.md`) and run `node "<skill_dir>/scripts/mdocs.mjs" ...` from the target project root (or `npm run docs:sync` / `npm run docs:lint` if installed).

---

## Commands

```bash
# Scaffold/sync all 10 canonical living docs, classify legacy docs & harvest codebase facts (0 AI tokens)
node "<skill_dir>/scripts/mdocs.mjs"

# Audit that all 10 canonical docs exist and 0 broken relative links exist in docs/INDEX.md
node "<skill_dir>/scripts/mdocs.mjs" --lint
```

## The 10 Canonical Documents Populated Automatically
1. `docs/INDEX.md` — Master TOC with live status badges & archive index
2. `docs/architecture/LOGICAL_ARCHITECTURE.md` — System context, Mermaid flows, Hexagonal Bricks & `FEAT-*` map
3. `docs/architecture/TECHNICAL_ARCHITECTURE.md` — Stack, HTTP routes (Next.js/Fastify/Express), Prisma/SQL tables & mobile schemes
4. `docs/architecture/SECURITY_AND_COMPLIANCE.md` — OAuth/PKCE rules, masked `.env*` keys & compliance contracts
5. `docs/design/DESIGN.md` — Unified Design System synthesized from `BRAND_BOOK.md`, `UX_BRIEF.md` & CSS/Tailwind tokens
6. `docs/design/UX_BRIEF.md` — Discovered screens/components (`.tsx`, `.swift`, `.kt`) & UX `.zip` bundles
7. `docs/design/BRAND_BOOK.md` — Brand tokens & component slot overrides
8. `docs/quality/TEST_PLAN_AND_SUITES.md` — Discovered unit, contract & E2E test suites
9. `docs/quality/BUG_FIX_RECORDS.md` — RCA log synced with `BUG-*` tickets & `fix:` commits
10. `docs/operations/MIGRATION_AND_RELEASE_LOG.md` — Milestones, DB migrations & release history

All auto-synced blocks sit inside `<!-- ag-section:...:start/end -->` markers so human-authored prose outside those markers is **100% preserved**.
