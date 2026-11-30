---
name: mbrick
description: Shared Hexagonal Brick engine and 3-Tier Pluggable UX/UI installer (/mbrick). Lists, installs, upgrades, and validates bricks/user-profile (Google, Apple, Facebook, Microsoft OAuth + headless hooks + token/slot UI) across Web, iOS, and Android while preserving host brand adapters.
license: MIT
compatibility: Requires Node.js >= 18 for bundled scripts. Compatible with Claude Code, Cursor, GitHub Copilot, Codex, Antigravity, and any Agent Skills client.
metadata:
  author: johnny-saigon
  version: "2.1.0"
  category: architecture-bricks
  tags: hexagonal-architecture,oauth,user-profile,ui-tokens,multi-platform
---

# Hexagonal Brick & 3-Tier Pluggable UX/UI Engine (`/mbrick`)

Install, upgrade, and validate reusable **Hexagonal Bricks** (including `user-profile` with 4-provider Social OAuth: Google, Facebook, Apple, Microsoft) across **Web, iOS, and Android**. See [BRICK_ARCHITECTURE_GUIDE.md](references/BRICK_ARCHITECTURE_GUIDE.md).

> **Bundled Script Location**: Locate `<skill_dir>` (the directory containing this `SKILL.md`) and run `node "<skill_dir>/scripts/mbrick.mjs" ...` from the target project root.

---

## Commands

```bash
# List available bricks and supported platforms/providers
node "<skill_dir>/scripts/mbrick.mjs" list

# Install user-profile brick for Web only (or web,ios,android) with SQL/Prisma schemas
node "<skill_dir>/scripts/mbrick.mjs" install user-profile --platforms web --with-schema
node "<skill_dir>/scripts/mbrick.mjs" install user-profile --platforms web,ios,android --with-schema

# Upgrade brick core/platforms non-destructively (100% preserves src/adapters/ host branding!)
node "<skill_dir>/scripts/mbrick.mjs" upgrade user-profile

# Verify core, headless & themed-ui structural integrity
node "<skill_dir>/scripts/mbrick.mjs" doctor user-profile
```

## 3-Tier Pluggable UX/UI Architecture
- **Tier A — Headless Hooks (`platforms/*/headless/`)**: Shared OAuth & profile state logic (`useSocialAuth()`, `useAvatarUploader()`, `useUserProfile()`) with zero CSS/colors/fonts.
- **Tier B — Token & Slot Shell (`platforms/*/themed-ui/`)**: Reads colors, typography, radii, and logos via `ProfileBrandThemePort` (`--ag-profile-*`) and `ProfileUISlotsPort`.
- **Tier C — Host Brand Adapter (`src/adapters/user-profile-theme.adapter.ts`)**: Repo-isolated theme/slot adapter preserved across every `upgrade`.
