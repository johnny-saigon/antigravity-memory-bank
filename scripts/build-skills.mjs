#!/usr/bin/env node

/**
 * Deterministic Self-Contained Agent Skill Packager & Verifier (`scripts/build-skills.mjs`)
 *
 * Packages all 11 `m*`-prefixed standalone skills in `skills/m*` from the single source of truth
 * (bin/, lib/, scripts/, templates/, bricks/, docs/), mirrors them to `.agents/skills/m*`,
 * and removes legacy unprefixed skill folders.
 *
 * Modes:
 *   node scripts/build-skills.mjs           -> Build & sync all 11 skill bundles + .agents/skills/
 *   node scripts/build-skills.mjs --verify  -> Verify 100% byte-parity across all bundles & mirrors
 */

import fsSync, { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, '..');

export const MANAGED_SKILLS = [
  'minit',
  'mstart',
  'msync',
  'mclear',
  'mcontext',
  'mbacklog',
  'mplan',
  'msprint',
  'mdocs',
  'morganize',
  'mbrick'
];

export const LEGACY_UNPREFIXED_SKILLS = [
  'start',
  'update-memory',
  'backlog-start',
  'backlog-plan',
  'context',
  'clear',
  'effort',
  'credits',
  'usage'
];

const ALL_LIB_FILES = [
  'workspace-utils.mjs',
  'context-scraper.mjs',
  'backlog-adapter.mjs',
  'customizations-scraper.mjs',
  'ingestion-checklist.mjs',
  'repo-organizer.mjs',
  'brick-engine.mjs',
  'docs-synthesizer.mjs'
];

/**
 * Declarative bundle manifest for each standalone skill.
 */
export const SKILL_BUNDLE_SPEC = {
  minit: {
    scripts: [
      { src: 'bin/cli.mjs', dest: 'scripts/minit.mjs', transform: 'script-imports' },
      { src: 'scripts/lint-memory.mjs', dest: 'scripts/lint-memory.mjs' },
      { src: 'scripts/sync-memory-context.mjs', dest: 'scripts/sync-memory-context.mjs' },
      { src: 'scripts/sync-living-docs.mjs', dest: 'scripts/sync-living-docs.mjs' },
      { src: 'scripts/backlog.mjs', dest: 'scripts/backlog.mjs' }
    ],
    libs: ALL_LIB_FILES,
    dirs: [
      { src: 'templates/memory-bank', dest: 'assets/templates/memory-bank' },
      { src: 'templates/rules', dest: 'assets/templates/rules' },
      { src: 'templates/git', dest: 'assets/templates/git' },
      { src: 'templates/github', dest: 'assets/templates/github' },
      { src: 'templates/docs', dest: 'assets/templates/docs' }
    ],
    files: [
      { src: 'templates/AGENTS.md.tpl', dest: 'assets/templates/AGENTS.md.tpl' },
      { src: 'rules/AGENTS.md', dest: 'assets/rules/AGENTS.md' },
      { src: 'plugin.json', dest: 'assets/plugin.json' }
    ]
  },
  mstart: {
    scripts: [{ src: 'scripts/mstart.mjs', dest: 'scripts/mstart.mjs' }]
  },
  msync: {
    scripts: [{ src: 'scripts/sync-memory-context.mjs', dest: 'scripts/msync.mjs' }]
  },
  mclear: {
    scripts: [{ src: 'scripts/mclear.mjs', dest: 'scripts/mclear.mjs' }]
  },
  mcontext: {
    scripts: [{ src: 'scripts/lint-memory.mjs', dest: 'scripts/mcontext.mjs' }],
    files: [{ src: 'docs/CREDITS_CHEATSHEET.md', dest: 'references/CREDITS_CHEATSHEET.md' }]
  },
  mbacklog: {
    scripts: [{ src: 'scripts/backlog.mjs', dest: 'scripts/mbacklog.mjs' }],
    files: [
      { src: 'templates/docs/backlog.json.tpl', dest: 'assets/templates/docs/backlog.json.tpl' },
      { src: 'docs/BACKLOG_GUIDE.md', dest: 'references/BACKLOG_GUIDE.md' }
    ]
  },
  mplan: {
    scripts: [{ src: 'scripts/backlog.mjs', dest: 'scripts/mplan.mjs' }],
    files: [{ src: 'docs/PLANNING_GUIDE.md', dest: 'references/PLANNING_GUIDE.md' }]
  },
  msprint: {
    scripts: [
      { src: 'scripts/backlog.mjs', dest: 'scripts/msprint.mjs' },
      { src: 'scripts/lint-memory.mjs', dest: 'scripts/lint-memory.mjs' }
    ]
  },
  mdocs: {
    scripts: [{ src: 'scripts/sync-living-docs.mjs', dest: 'scripts/mdocs.mjs' }],
    dirs: [{ src: 'templates/docs', dest: 'assets/templates/docs' }]
  },
  morganize: {
    scripts: [
      { src: 'scripts/morganize.mjs', dest: 'scripts/morganize.mjs', transform: 'script-imports' },
      { src: 'scripts/sync-living-docs.mjs', dest: 'scripts/sync-living-docs.mjs' }
    ],
    libs: ['workspace-utils.mjs', 'repo-organizer.mjs', 'docs-synthesizer.mjs'],
    dirs: [{ src: 'templates/docs', dest: 'assets/templates/docs' }],
    files: [
      { src: 'templates/github/workflows/memory-bank-sync.yml.tpl', dest: 'assets/templates/github/workflows/memory-bank-sync.yml.tpl' }
    ]
  },
  mbrick: {
    scripts: [{ src: 'scripts/mbrick.mjs', dest: 'scripts/mbrick.mjs', transform: 'script-imports' }],
    libs: ['workspace-utils.mjs', 'brick-engine.mjs'],
    dirs: [{ src: 'bricks/user-profile', dest: 'assets/bricks/user-profile' }],
    files: [{ src: 'docs/BRICK_ARCHITECTURE_GUIDE.md', dest: 'references/BRICK_ARCHITECTURE_GUIDE.md' }]
  }
};

function transformBundleContent(raw, mode) {
  if (mode === 'script-imports') {
    return raw.replace(/(['"])\.\.\/lib\//g, '$1./lib/');
  }
  if (mode === 'lib-imports') {
    return raw.replace(/(['"])\.\.\/scripts\//g, '$1../');
  }
  return raw;
}

function collectFilesRecursive(dirPath, relPrefix = '') {
  const out = [];
  if (!fsSync.existsSync(dirPath)) return out;
  for (const entry of fsSync.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      out.push(...collectFilesRecursive(full, rel));
    } else if (entry.isFile()) {
      out.push({ full, rel });
    }
  }
  return out;
}

function getExpectedEntriesForSkill(repoRoot, skillName) {
  const spec = SKILL_BUNDLE_SPEC[skillName] || {};
  const expected = [];

  for (const s of spec.scripts || []) {
    const srcFull = path.join(repoRoot, s.src);
    if (!fsSync.existsSync(srcFull)) continue;
    const raw = fsSync.readFileSync(srcFull, 'utf8');
    const content = Buffer.from(transformBundleContent(raw, s.transform), 'utf8');
    expected.push({ destRel: s.dest, content, executable: true });
  }

  for (const libName of spec.libs || []) {
    const srcFull = path.join(repoRoot, 'lib', libName);
    if (!fsSync.existsSync(srcFull)) continue;
    const raw = fsSync.readFileSync(srcFull, 'utf8');
    const content = Buffer.from(transformBundleContent(raw, 'lib-imports'), 'utf8');
    expected.push({ destRel: `scripts/lib/${libName}`, content, executable: false });
  }

  for (const f of spec.files || []) {
    const srcFull = path.join(repoRoot, f.src);
    if (!fsSync.existsSync(srcFull)) continue;
    expected.push({ destRel: f.dest, content: fsSync.readFileSync(srcFull), executable: f.dest.endsWith('.mjs') });
  }

  for (const d of spec.dirs || []) {
    const srcDir = path.join(repoRoot, d.src);
    for (const file of collectFilesRecursive(srcDir)) {
      expected.push({
        destRel: `${d.dest}/${file.rel}`,
        content: fsSync.readFileSync(file.full),
        executable: file.rel.endsWith('.mjs')
      });
    }
  }

  return expected;
}

export async function buildAllSkills(repoRoot = DEFAULT_ROOT, { quiet = false } = {}) {
  const resolved = path.resolve(repoRoot);
  let totalFiles = 0;

  // Clean legacy unprefixed folders from skills/ and .agents/skills/
  for (const legacy of LEGACY_UNPREFIXED_SKILLS) {
    await fs.rm(path.join(resolved, 'skills', legacy), { recursive: true, force: true });
    await fs.rm(path.join(resolved, '.agents', 'skills', legacy), { recursive: true, force: true });
  }

  for (const skillName of MANAGED_SKILLS) {
    const skillDir = path.join(resolved, 'skills', skillName);
    const agentSkillDir = path.join(resolved, '.agents', 'skills', skillName);
    await fs.mkdir(skillDir, { recursive: true });

    // Clean managed generated subdirs before rebuilding so deleted templates don't linger
    for (const sub of ['scripts', 'assets', 'references']) {
      await fs.rm(path.join(skillDir, sub), { recursive: true, force: true });
    }

    const entries = getExpectedEntriesForSkill(resolved, skillName);
    for (const item of entries) {
      const destFull = path.join(skillDir, item.destRel);
      await fs.mkdir(path.dirname(destFull), { recursive: true });
      await fs.writeFile(destFull, item.content);
      if (item.executable) {
        await fs.chmod(destFull, 0o755);
      }
      totalFiles++;
    }

    // Mirror entire skill folder cleanly into .agents/skills/<skillName>/
    await fs.rm(agentSkillDir, { recursive: true, force: true });
    await fs.mkdir(agentSkillDir, { recursive: true });
    for (const file of collectFilesRecursive(skillDir)) {
      const destFull = path.join(agentSkillDir, file.rel);
      await fs.mkdir(path.dirname(destFull), { recursive: true });
      await fs.copyFile(file.full, destFull);
      if (file.rel.endsWith('.mjs')) {
        await fs.chmod(destFull, 0o755);
      }
    }
  }

  if (!quiet) {
    console.log(`✅ Built & mirrored ${MANAGED_SKILLS.length} standalone skill bundles (${totalFiles} bundled files) in skills/ & .agents/skills/.`);
  }
  return { skillsCount: MANAGED_SKILLS.length, totalFiles };
}

export async function verifySkillBundles(repoRoot = DEFAULT_ROOT) {
  const resolved = path.resolve(repoRoot);
  const errors = [];
  let checked = 0;

  for (const skillName of MANAGED_SKILLS) {
    const skillDir = path.join(resolved, 'skills', skillName);
    const agentSkillDir = path.join(resolved, '.agents', 'skills', skillName);
    const entries = getExpectedEntriesForSkill(resolved, skillName);

    for (const item of entries) {
      const targetFull = path.join(skillDir, item.destRel);
      checked++;
      if (!fsSync.existsSync(targetFull)) {
        errors.push(`Missing bundled file: skills/${skillName}/${item.destRel} (run: npm run skills:build)`);
        continue;
      }
      const actual = await fs.readFile(targetFull);
      if (Buffer.compare(actual, item.content) !== 0) {
        errors.push(`Out-of-sync bundle: skills/${skillName}/${item.destRel} (run: npm run skills:build)`);
      }

      const mirrorFull = path.join(agentSkillDir, item.destRel);
      checked++;
      if (!fsSync.existsSync(mirrorFull)) {
        errors.push(`Missing mirror file: .agents/skills/${skillName}/${item.destRel}`);
      } else {
        const mirrorBuf = await fs.readFile(mirrorFull);
        if (Buffer.compare(mirrorBuf, item.content) !== 0) {
          errors.push(`Out-of-sync mirror: .agents/skills/${skillName}/${item.destRel}`);
        }
      }
    }
  }

  return { ok: errors.length === 0, checked, errors };
}

let resolvedArgv1 = '';
try {
  resolvedArgv1 = process.argv[1] ? fsSync.realpathSync(process.argv[1]) : '';
} catch {
  resolvedArgv1 = process.argv[1] ? path.resolve(process.argv[1]) : '';
}

if (resolvedArgv1 && import.meta.url === pathToFileURL(resolvedArgv1).href) {
  const cliArgs = process.argv.slice(2);
  if (cliArgs.includes('--verify')) {
    const res = await verifySkillBundles(DEFAULT_ROOT);
    if (!res.ok) {
      for (const e of res.errors) console.error(`❌ ${e}`);
      process.exit(1);
    }
    console.log(`✅ All ${res.checked} standalone skill bundle & mirror files match canonical sources.`);
  } else {
    await buildAllSkills(DEFAULT_ROOT, { quiet: cliArgs.includes('--quiet') });
  }
}
