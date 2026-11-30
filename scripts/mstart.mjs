#!/usr/bin/env node

/**
 * Memory Bank Session Bootstrap (`/mstart`)
 *
 * Standalone, cross-agent session initializer:
 * 1. Runs pre-flight state checkpoint (sync + backlog render + clear watermark) if workspace scripts exist
 * 2. Summarizes memory-bank/*.md line counts, docs/backlog.json active tasks, git state & effort profile
 * 3. Outputs a concise, zero-noise session readiness summary for Claude Code, Cursor, Copilot, Codex, or Antigravity
 */

import fsSync from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SKILL_INSTALL_PATH_RE = /\/(?:\.?agents|\.claude|\.cursor|\.github|\.codex|\.windsurf|\.roo|\.opencode|\.goose|\.amp|\.trae|\.kiro|skills)\/[^/]+\/scripts(?:\/.*)?$/;

function resolveWorkspaceRoot(explicitDir = null) {
  if (explicitDir) return path.resolve(explicitDir);
  if (process.env.MEMORY_BANK_ROOT) return path.resolve(process.env.MEMORY_BANK_ROOT);
  let cur = process.cwd();
  while (true) {
    if (
      fsSync.existsSync(path.join(cur, 'memory-bank')) ||
      fsSync.existsSync(path.join(cur, 'docs', 'backlog.json')) ||
      fsSync.existsSync(path.join(cur, '.git')) ||
      fsSync.existsSync(path.join(cur, 'package.json'))
    ) {
      return cur;
    }
    const parent = path.dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  const normalized = path.resolve(__dirname).replace(/\\/g, '/');
  if (!SKILL_INSTALL_PATH_RE.test(normalized) && path.basename(normalized) === 'scripts') {
    return path.resolve(__dirname, '..');
  }
  return process.cwd();
}

function findScript(rootDir, scriptName, fallbackSkill, fallbackScriptName = scriptName) {
  const candidates = [
    path.join(rootDir, 'scripts', scriptName),
    path.resolve(__dirname, '..', '..', fallbackSkill, 'scripts', fallbackScriptName)
  ];
  return candidates.find((p) => fsSync.existsSync(p)) || null;
}

const args = process.argv.slice(2);
let explicitDir = null;
for (let i = 0; i < args.length; i++) {
  if ((args[i] === '--dir' || args[i] === '-d') && args[i + 1]) explicitDir = args[++i];
  else if (args[i].startsWith('--dir=')) explicitDir = args[i].slice('--dir='.length);
}

const rootDir = resolveWorkspaceRoot(explicitDir);
const syncScript = findScript(rootDir, 'sync-memory-context.mjs', 'msync', 'msync.mjs');
const backlogScript = findScript(rootDir, 'backlog.mjs', 'mbacklog', 'mbacklog.mjs');
const lintScript = findScript(rootDir, 'lint-memory.mjs', 'mcontext', 'mcontext.mjs');

if (syncScript && fsSync.existsSync(path.join(rootDir, 'memory-bank'))) {
  try {
    execSync(`"${process.execPath}" "${syncScript}" --dir "${rootDir}" --quiet`, { cwd: rootDir, stdio: 'ignore' });
  } catch {}
}
if (backlogScript && fsSync.existsSync(path.join(rootDir, 'docs', 'backlog.json'))) {
  try {
    execSync(`"${process.execPath}" "${backlogScript}" render --dir "${rootDir}"`, { cwd: rootDir, stdio: 'ignore' });
  } catch {}
}
if (lintScript) {
  try {
    execSync(`"${process.execPath}" "${lintScript}" --clear --dir "${rootDir}"`, { cwd: rootDir, stdio: 'inherit' });
  } catch {}
}

console.log(`\n🚀 Memory Bank Session Ready (${path.basename(rootDir)})`);
console.log(`📍 Workspace: ${rootDir}`);

// Git summary
try {
  const branch = execSync('git rev-parse --abbrev-ref HEAD', { cwd: rootDir, stdio: 'pipe' }).toString().trim();
  const statusLines = execSync('git status --porcelain', { cwd: rootDir, stdio: 'pipe' }).toString().trim().split('\n').filter(Boolean);
  const commits = execSync('git log -n 3 --oneline', { cwd: rootDir, stdio: 'pipe' }).toString().trim();
  console.log(`🌿 Git: branch \`${branch}\` (${statusLines.length} uncommitted change(s))`);
  if (commits) {
    for (const c of commits.split('\n')) console.log(`   • ${c}`);
  }
} catch {}

// Memory Bank summary
const mbDir = path.join(rootDir, 'memory-bank');
if (fsSync.existsSync(mbDir)) {
  const files = fsSync.readdirSync(mbDir).filter((f) => f.endsWith('.md')).sort();
  console.log(`\n🧠 Memory Bank (${files.length} files):`);
  for (const f of files) {
    const lines = fsSync.readFileSync(path.join(mbDir, f), 'utf8').split('\n').length;
    console.log(`   • memory-bank/${f} (${lines}/150 lines)`);
  }
} else {
  console.log('\nℹ️  No memory-bank/ directory found yet. Run /minit to bootstrap Three-Tier Memory.');
}

// Backlog summary
const backlogPath = path.join(rootDir, 'docs', 'backlog.json');
if (fsSync.existsSync(backlogPath)) {
  try {
    const bj = JSON.parse(fsSync.readFileSync(backlogPath, 'utf8'));
    const tasks = Array.isArray(bj.tasks) ? bj.tasks : [];
    const inProg = tasks.filter((t) => t.status === 'in_progress' || t.status === 'testing');
    const todo = tasks.filter((t) => t.status === 'todo');
    const done = tasks.filter((t) => t.status === 'done');
    console.log(`\n📋 Backlog: ${inProg.length} in progress · ${todo.length} todo · ${done.length} done`);
    for (const t of inProg.slice(0, 5)) console.log(`   ⚡ [${t.id}] (${(t.priority || 'med').toUpperCase()}) ${t.title}`);
    for (const t of todo.slice(0, 3)) console.log(`   📋 [${t.id}] (${(t.priority || 'med').toUpperCase()}) ${t.title}`);
    if (bj.meta?.effortLevel) {
      console.log(`   ⚙️  Effort Tier: ${String(bj.meta.effortLevel).toUpperCase()}`);
    }
  } catch {}
}
console.log('');
