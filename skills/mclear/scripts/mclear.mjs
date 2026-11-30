#!/usr/bin/env node

/**
 * Memory Bank Context Checkpoint & Reset (`/mclear`)
 *
 * Persists git/memory/backlog state to disk with zero history loss and resets
 * active delta tracking across Antigravity, Claude Code, Cursor, Copilot, and Codex.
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
  execSync(`"${process.execPath}" "${lintScript}" --clear --dir "${rootDir}"`, { cwd: rootDir, stdio: 'inherit' });
} else {
  console.log('\n🧹 Memory Bank Checkpoint Complete (/mclear)');
  console.log('  • [✓] Disk memory-bank/ & docs/backlog.json preserved.');
  console.log('  • Next: Run native `/clear` (Claude Code), `/compact` (Antigravity), or start a new chat thread -> `/mstart`.\n');
}
