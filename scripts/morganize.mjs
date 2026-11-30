#!/usr/bin/env node

/**
 * Standalone AI-Native Repository Organizer Runner (`/morganize`)
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseDirArg, resolveWorkspaceRoot } from '../lib/workspace-utils.mjs';
import { organizeRepositoryStructure } from '../lib/repo-organizer.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const pkgRoot = path.resolve(__dirname, '..');

const { explicitDir, args } = parseDirArg(process.argv.slice(2));
const positionalDir = args.find((a) => !a.startsWith('-'));
const targetDir = resolveWorkspaceRoot(explicitDir || (positionalDir ? path.resolve(positionalDir) : null), __dirname);

const dryRun = args.includes('--dry-run');
const quiet = args.includes('--quiet') || args.includes('-q');

organizeRepositoryStructure(targetDir, {
  pkgRoot,
  projectName: path.basename(targetDir),
  dryRun,
  quiet
}).catch((err) => {
  console.error('❌ Repository organize error:', err.message);
  process.exit(1);
});
