#!/usr/bin/env node

/**
 * Standalone Hexagonal Brick Engine Runner (`/mbrick`)
 *
 * Commands:
 *   list
 *   install [brickName] [--platforms web,ios,android] [--with-schema] [--dir <path>]
 *   upgrade [brickName] [--platforms ...] [--with-schema] [--dir <path>]
 *   doctor [brickName] [--dir <path>]
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseDirArg, resolveWorkspaceRoot } from '../lib/workspace-utils.mjs';
import { printBrickList, installOrUpgradeBrick, runBrickDoctor } from '../lib/brick-engine.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const pkgRoot = path.resolve(__dirname, '..');

const { explicitDir, args } = parseDirArg(process.argv.slice(2));

let action = 'list';
let brickName = 'user-profile';
let platformsArg = null;
let withSchema = args.includes('--with-schema');
let positionalTarget = null;

for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (['list', 'install', 'upgrade', 'update', 'doctor'].includes(a)) {
    action = a === 'update' ? 'upgrade' : a;
  } else if (a === '--platforms' && args[i + 1]) {
    platformsArg = args[++i];
  } else if (!a.startsWith('-')) {
    if (brickName === 'user-profile' && a === 'user-profile') {
      brickName = a;
    } else if (!positionalTarget && (a.includes('/') || a.includes('\\') || a === '.')) {
      positionalTarget = path.resolve(a);
    } else {
      brickName = a;
    }
  }
}

const targetDir = resolveWorkspaceRoot(explicitDir || positionalTarget, __dirname);

async function run() {
  if (action === 'list') {
    printBrickList(pkgRoot);
    return;
  }
  if (action === 'doctor') {
    const res = runBrickDoctor({ pkgRoot, targetDir, brickName });
    if (!res.ok) process.exit(1);
    return;
  }
  await installOrUpgradeBrick({
    pkgRoot,
    targetDir,
    brickName,
    platformsArg,
    withSchema,
    isUpgrade: action === 'upgrade'
  });
}

run().catch((err) => {
  console.error('❌ Brick engine error:', err.message);
  process.exit(1);
});
