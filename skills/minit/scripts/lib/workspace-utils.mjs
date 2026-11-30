/**
 * Cross-Agent Workspace Resolver & Harness Bridge Utilities (`lib/workspace-utils.mjs`)
 *
 * Allows Memory Bank scripts and libraries to execute identically whether invoked:
 * 1. From `<repo>/scripts/` via `npm run` / `bin/cli.mjs`
 * 2. From a standalone Agensi.io / `npx skills` install directory such as:
 *    `.claude/skills/<name>/scripts/`, `.cursor/skills/<name>/scripts/`,
 *    `.github/skills/<name>/scripts/`, `.agents/skills/<name>/scripts/`,
 *    or global `~/.claude/skills/<name>/scripts/`, `~/.agents/skills/<name>/scripts/`
 */

import fsSync, { promises as fs } from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const SKILL_INSTALL_PATH_RE = /\/(?:\.?agents|\.claude|\.cursor|\.github|\.codex|\.windsurf|\.roo|\.opencode|\.goose|\.amp|\.trae|\.kiro|skills)\/[^/]+\/scripts(?:\/.*)?$/;

/**
 * Extract `--dir <path>` or `-d <path>` from CLI argv without mutating unrelated flags.
 */
export function parseDirArg(argv = process.argv.slice(2)) {
  let explicitDir = null;
  const remaining = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if ((a === '--dir' || a === '-d') && argv[i + 1]) {
      explicitDir = path.resolve(argv[++i]);
    } else if (a.startsWith('--dir=')) {
      explicitDir = path.resolve(a.slice('--dir='.length));
    } else {
      remaining.push(a);
    }
  }
  return { explicitDir, args: remaining };
}

/**
 * Walk upward from `startDir` to locate the nearest repository root.
 */
export function findNearestRepoRoot(startDir = process.cwd()) {
  let cur = path.resolve(startDir);
  while (true) {
    if (
      fsSync.existsSync(path.join(cur, '.git')) ||
      fsSync.existsSync(path.join(cur, 'docs', 'backlog.json')) ||
      fsSync.existsSync(path.join(cur, 'memory-bank')) ||
      fsSync.existsSync(path.join(cur, 'package.json'))
    ) {
      return cur;
    }
    const parent = path.dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  return path.resolve(startDir);
}

/**
 * Resolve the target project workspace root safely regardless of whether the caller lives
 * in `<repo>/scripts/` or inside a standalone `.claude/skills/<name>/scripts/` folder.
 */
export function resolveWorkspaceRoot(explicitDir = null, scriptDir = null) {
  if (explicitDir) return path.resolve(explicitDir);
  if (process.env.MEMORY_BANK_ROOT) return path.resolve(process.env.MEMORY_BANK_ROOT);

  const cwd = process.cwd();
  const cwdRoot = findNearestRepoRoot(cwd);
  if (
    fsSync.existsSync(path.join(cwdRoot, 'memory-bank')) ||
    fsSync.existsSync(path.join(cwdRoot, 'docs', 'backlog.json')) ||
    fsSync.existsSync(path.join(cwdRoot, '.git')) ||
    fsSync.existsSync(path.join(cwdRoot, 'package.json'))
  ) {
    return cwdRoot;
  }

  if (scriptDir) {
    const normalized = path.resolve(scriptDir).replace(/\\/g, '/');
    if (!SKILL_INSTALL_PATH_RE.test(normalized) && path.basename(normalized) === 'scripts') {
      const candidate = path.resolve(scriptDir, '..');
      if (
        fsSync.existsSync(path.join(candidate, 'memory-bank')) ||
        fsSync.existsSync(path.join(candidate, 'docs')) ||
        fsSync.existsSync(path.join(candidate, 'package.json'))
      ) {
        return candidate;
      }
    }
  }

  return path.resolve(cwd);
}

/**
 * Locate bundled `templates/` either inside a standalone skill's `assets/templates/`
 * or at the upstream package root (`templates/`).
 */
export function resolveBundledTemplatesDir(pkgOrSkillRoot) {
  const candidates = [
    path.join(pkgOrSkillRoot, 'assets', 'templates'),
    path.join(pkgOrSkillRoot, 'templates'),
    path.resolve(pkgOrSkillRoot, '..', 'assets', 'templates'),
    path.resolve(pkgOrSkillRoot, '..', 'templates')
  ];
  for (const c of candidates) {
    if (fsSync.existsSync(c)) return c;
  }
  return path.join(pkgOrSkillRoot, 'templates');
}

/**
 * Locate bundled `bricks/` either inside a standalone skill's `assets/bricks/`
 * or at the upstream package root (`bricks/`).
 */
export function resolveBundledBricksDir(pkgOrSkillRoot) {
  const candidates = [
    path.join(pkgOrSkillRoot, 'assets', 'bricks'),
    path.join(pkgOrSkillRoot, 'bricks'),
    path.resolve(pkgOrSkillRoot, '..', 'assets', 'bricks'),
    path.resolve(pkgOrSkillRoot, '..', 'bricks')
  ];
  for (const c of candidates) {
    if (fsSync.existsSync(c)) return c;
  }
  return path.join(pkgOrSkillRoot, 'bricks');
}

/**
 * Detect which AI coding agent harnesses are active in the workspace or home directory.
 */
export function detectAgentHarnesses(rootDir) {
  const resolved = path.resolve(rootDir);
  const home = os.homedir();
  const has = (p) => fsSync.existsSync(p);

  const claude =
    has(path.join(resolved, '.claude')) ||
    has(path.join(resolved, 'CLAUDE.md')) ||
    has(path.join(home, '.claude'));
  const cursor =
    has(path.join(resolved, '.cursor')) ||
    has(path.join(resolved, '.cursorrules')) ||
    has(path.join(home, '.cursor'));
  const copilot =
    has(path.join(resolved, '.github', 'copilot-instructions.md')) ||
    has(path.join(resolved, '.github', 'instructions')) ||
    has(path.join(resolved, '.github', 'skills')) ||
    has(path.join(home, '.copilot'));
  const antigravity =
    has(path.join(resolved, '.agents')) ||
    has(path.join(home, '.gemini', 'antigravity'));
  const codex =
    has(path.join(resolved, '.codex')) ||
    has(path.join(home, '.codex'));

  return {
    universal: true,
    claude,
    cursor,
    copilot,
    antigravity,
    codex,
    activeNames: [
      'agents-md',
      claude ? 'claude-code' : null,
      cursor ? 'cursor' : null,
      copilot ? 'github-copilot' : null,
      antigravity ? 'antigravity' : null,
      codex ? 'codex' : null
    ].filter(Boolean)
  };
}

/**
 * Non-destructively scaffold progressive-disclosure rule bridges for detected agent harnesses
 * (Claude Code `.claude/rules/`, Cursor `.cursor/rules/`, GitHub Copilot `.github/instructions/`)
 * without creating redundant root pointer stubs (`CLAUDE.md` -> `AGENTS.md`).
 */
export async function syncCrossAgentRules(rootDir, projectName = '', harnessesArg = null) {
  const resolved = path.resolve(rootDir);
  const displayProject = projectName || path.basename(resolved);
  const harnesses = harnessesArg || detectAgentHarnesses(resolved);
  const written = [];

  if (!fsSync.existsSync(path.join(resolved, 'memory-bank'))) {
    return written;
  }

  const ruleBody = [
    `# ${displayProject} — Three-Tier Memory Bank & Living Specs`,
    '',
    '- **Root Contract**: Follow [AGENTS.md](AGENTS.md) (`<= 50 lines`, no inline bloat).',
    '- **Passive Context (`memory-bank/*.md`, `< 150 lines`)**: Read `activeContext.md`, `progress.md`, `systemPatterns.md`, `projectbrief.md`, `productContext.md`, `infrastructureInvariants.md`, and `integrationsAndCustomizations.md` on demand.',
    '- **Operational Backlog (`docs/backlog.json`)**: Never track active tickets in `memory-bank/*.md`; use `docs/backlog.json` (`mbacklog`, `mplan`, `msprint`).',
    '- **Deep Living Specs (`docs/INDEX.md`)**: Consult `docs/{architecture,design,quality,operations}/` for routes, schemas, design tokens, and RCA logs (`mdocs`).',
    ''
  ].join('\n');

  if (harnesses.cursor) {
    const cursorRulesDir = path.join(resolved, '.cursor', 'rules');
    await fs.mkdir(cursorRulesDir, { recursive: true });
    const mdcPath = path.join(cursorRulesDir, 'memory-bank.mdc');
    const mdcContent = [
      '---',
      `description: "Progressive disclosure bridge for ${displayProject} Three-Tier Memory Bank, docs/backlog.json, and docs/INDEX.md living specs."`,
      'alwaysApply: false',
      '---',
      '',
      ruleBody
    ].join('\n');
    await fs.writeFile(mdcPath, mdcContent, 'utf8');
    written.push('.cursor/rules/memory-bank.mdc');
  }

  if (harnesses.claude) {
    const claudeRulesDir = path.join(resolved, '.claude', 'rules');
    await fs.mkdir(claudeRulesDir, { recursive: true });
    const claudeRulePath = path.join(claudeRulesDir, 'memory-bank.md');
    const claudeRuleContent = [
      '---',
      'paths:',
      '  - "**/*"',
      '---',
      '',
      ruleBody
    ].join('\n');
    await fs.writeFile(claudeRulePath, claudeRuleContent, 'utf8');
    written.push('.claude/rules/memory-bank.md');
  }

  if (harnesses.copilot) {
    const copilotDir = path.join(resolved, '.github', 'instructions');
    await fs.mkdir(copilotDir, { recursive: true });
    const copilotPath = path.join(copilotDir, 'memory-bank.instructions.md');
    const copilotContent = [
      '---',
      'applyTo: "**"',
      '---',
      '',
      ruleBody
    ].join('\n');
    await fs.writeFile(copilotPath, copilotContent, 'utf8');
    written.push('.github/instructions/memory-bank.instructions.md');
  }

  return written;
}
