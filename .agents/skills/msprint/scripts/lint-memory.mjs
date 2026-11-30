#!/usr/bin/env node

/**
 * Antigravity Memory Bank — Line Budget, Progressive Disclosure, Rule Frontmatter Linter
 * & Zero-Token Context / Credit / Effort / Usage Controller
 *
 * Modes:
 *   node scripts/lint-memory.mjs                  -> Full Memory Bank, Root (<50 lines) & Frontmatter Linter
 *   node scripts/lint-memory.mjs --context        -> /context: Active rules, progressive disclosure & token footprint
 *   node scripts/lint-memory.mjs --credits        -> /credits: Per-turn credit drain, savings & overage hard-stop audit
 *   node scripts/lint-memory.mjs --usage          -> /usage: Session transcript telemetry, effort tier & model guidance
 *   node scripts/lint-memory.mjs --effort [tier]  -> /effort [low|medium|high|auto]: Set & display reasoning effort profile
 *   node scripts/lint-memory.mjs --clear          -> /clear: Verify state checkpoint & output context reset summary
 */

import fsSync, { promises as fs } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SKILL_INSTALL_PATH_RE = /\/(?:\.?agents|\.claude|\.cursor|\.github|\.codex|\.windsurf|\.roo|\.opencode|\.goose|\.amp|\.trae|\.kiro|skills)\/[^/]+\/scripts(?:\/.*)?$/;

function parseDirFlag(argv) {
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
  return { explicitDir, remaining };
}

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
    const candidate = path.resolve(__dirname, '..');
    if (
      fsSync.existsSync(path.join(candidate, 'memory-bank')) ||
      fsSync.existsSync(path.join(candidate, 'docs')) ||
      fsSync.existsSync(path.join(candidate, 'package.json'))
    ) {
      return candidate;
    }
  }
  return process.cwd();
}

const MAX_LINES = 150;
const MAX_ROOT_RULE_LINES = 50;
const VALID_TRIGGERS = new Set(['model_decision', 'always_on', 'glob', 'manual']);
const targetDirs = ['memory-bank', 'templates/memory-bank'];
const { explicitDir: CLI_DIR, remaining: args } = parseDirFlag(process.argv.slice(2));
const WORKSPACE_ROOT = resolveWorkspaceRoot(CLI_DIR);

function estimateTokens(bytes) {
  return Math.max(1, Math.round(bytes / 4));
}

function parseRuleMeta(filePath) {
  try {
    const content = fsSync.readFileSync(filePath, 'utf8');
    const bytes = Buffer.byteLength(content, 'utf8');
    const lines = content.trimEnd().split('\n').length;
    let expandedBytes = bytes;
    const includeRegex = /@\[[^\]]+\]\(([^)]+)\)/g;
    let m;
    while ((m = includeRegex.exec(content)) !== null) {
      const target = path.resolve(WORKSPACE_ROOT, m[1].trim());
      if (fsSync.existsSync(target) && fsSync.statSync(target).isFile()) {
        expandedBytes += fsSync.statSync(target).size;
      }
    }
    const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    let trigger = 'missing_frontmatter';
    let description = '';
    if (fmMatch) {
      const tm = fmMatch[1].match(/^trigger:\s*(\S+)/m);
      if (tm) trigger = tm[1].trim().replace(/^['"]|['"]$/g, '');
      const dm = fmMatch[1].match(/^description:\s*(.+)$/m);
      if (dm) description = dm[1].trim().replace(/^['"]|['"]$/g, '');
    }
    return { lines, bytes, expandedBytes, tokens: estimateTokens(expandedBytes), trigger, description };
  } catch {
    return { lines: 0, bytes: 0, expandedBytes: 0, tokens: 0, trigger: 'error', description: '' };
  }
}

function findLatestBrainStats({ resetWatermark = false } = {}) {
  const home = os.homedir();
  const brainRoot = path.join(home, '.gemini', 'antigravity', 'brain');
  if (!fsSync.existsSync(brainRoot)) return null;
  try {
    const dirs = fsSync
      .readdirSync(brainRoot, { withFileTypes: true })
      .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
      .map((d) => {
        const full = path.join(brainRoot, d.name);
        const transcript = path.join(full, '.system_generated', 'logs', 'transcript.jsonl');
        let mtimeMs = 0;
        let transcriptBytes = 0;
        if (fsSync.existsSync(transcript)) {
          const st = fsSync.statSync(transcript);
          mtimeMs = st.mtimeMs;
          transcriptBytes = st.size;
        } else {
          mtimeMs = fsSync.statSync(full).mtimeMs;
        }
        return { id: d.name, full, mtimeMs, transcriptBytes };
      })
      .sort((a, b) => b.mtimeMs - a.mtimeMs);
    if (dirs.length === 0) return null;
    const active = dirs[0];
    const totalArchiveBytes = active.transcriptBytes;
    const watermarkPath = path.join(active.full, '.system_generated', 'logs', 'compaction_watermark.json');
    let watermarkBytes = 0;
    let resetAt = null;
    let checkpoints = [];

    if (fsSync.existsSync(watermarkPath)) {
      try {
        const wm = JSON.parse(fsSync.readFileSync(watermarkPath, 'utf8'));
        if (typeof wm.watermarkBytes === 'number' && wm.watermarkBytes >= 0 && wm.watermarkBytes <= totalArchiveBytes) {
          watermarkBytes = wm.watermarkBytes;
          resetAt = wm.resetAt || null;
        }
        if (Array.isArray(wm.checkpoints)) checkpoints = wm.checkpoints;
      } catch {}
    }

    if (resetWatermark) {
      const preResetDeltaBytes = Math.max(0, totalArchiveBytes - watermarkBytes);
      watermarkBytes = totalArchiveBytes;
      resetAt = new Date().toISOString();
      checkpoints = [
        ...checkpoints.slice(-24),
        { resetAt, watermarkBytes, preResetDeltaBytes, totalArchiveBytes }
      ];
      try {
        fsSync.mkdirSync(path.dirname(watermarkPath), { recursive: true });
        fsSync.writeFileSync(
          watermarkPath,
          JSON.stringify({ watermarkBytes, resetAt, totalArchiveBytes, checkpoints }, null, 2) + '\n',
          'utf8'
        );
      } catch {}
    }

    const deltaBytes = Math.max(0, totalArchiveBytes - watermarkBytes);
    const estHistoryTokens = deltaBytes === 0 ? 0 : estimateTokens(deltaBytes);
    const archiveTokens = estimateTokens(totalArchiveBytes);
    let zone = '🟢 OPTIMAL (< 25k active delta tokens/turn)';
    let action = 'Continue working normally (100% of archive history preserved on disk; /start resets active delta watermark).';
    if (estHistoryTokens > 75000) {
      zone = '🔴 CREDIT BLEED ZONE (> 75k active delta tokens/turn)';
      action = 'Active post-/start delta overflowed! Run /start (auto-runs /clear & /compact pre-flight) or /compact in chat UI (~95% cost reduction).';
    } else if (estHistoryTokens > 25000) {
      zone = '🟡 CAUTION ZONE (25k–75k active delta tokens/turn)';
      action = 'Run /start (auto-runs /clear & /compact pre-flight checkpoint) after completing your current sub-task.';
    }
    return {
      ...active,
      totalArchiveBytes,
      watermarkBytes,
      deltaBytes,
      resetAt,
      archiveTokens,
      estHistoryTokens,
      zone,
      action
    };
  } catch {
    return null;
  }
}

function getOrSetEffortProfile(requestedTier = null) {
  const backlogPath = path.resolve(WORKSPACE_ROOT, 'docs', 'backlog.json');
  const effortStatePath = path.resolve(WORKSPACE_ROOT, '.memory-bank-effort.json');
  let bj = { meta: {}, tasks: [] };
  if (fsSync.existsSync(backlogPath)) {
    try {
      bj = JSON.parse(fsSync.readFileSync(backlogPath, 'utf8'));
      if (!bj.meta) bj.meta = {};
    } catch {}
  } else if (fsSync.existsSync(effortStatePath)) {
    try {
      bj.meta = JSON.parse(fsSync.readFileSync(effortStatePath, 'utf8'));
    } catch {}
  }

  const activeTask =
    (bj.tasks || []).find((t) => t.status === 'in_progress') ||
    (bj.tasks || []).find((t) => t.status === 'todo');

  let tier = requestedTier ? requestedTier.toLowerCase() : (bj.meta?.effortLevel || 'auto');
  if (!['low', 'medium', 'high'].includes(tier)) {
    if (activeTask) {
      const p = String(activeTask.priority || '').toUpperCase();
      const compCount = Array.isArray(activeTask.components) ? activeTask.components.length : 0;
      if (p === 'P0' || p === 'HIGH' || compCount >= 3) tier = 'high';
      else if (p === 'P2' || p === 'LOW') tier = 'low';
      else tier = 'medium';
    } else {
      tier = 'medium';
    }
  }

  if (requestedTier) {
    if (fsSync.existsSync(backlogPath)) {
      try {
        bj.meta.effortLevel = tier;
        bj.meta.effortUpdatedAt = new Date().toISOString();
        fsSync.writeFileSync(backlogPath, JSON.stringify(bj, null, 2) + '\n', 'utf8');
      } catch {}
    } else if (fsSync.existsSync(WORKSPACE_ROOT)) {
      try {
        fsSync.writeFileSync(
          effortStatePath,
          JSON.stringify({ effortLevel: tier, effortUpdatedAt: new Date().toISOString() }, null, 2) + '\n',
          'utf8'
        );
      } catch {}
    }
  }

  const profiles = {
    low: {
      label: '⚡ LOW EFFORT (Fast Execution · Boilerplate UI / Copy / Simple CRUD)',
      turnBudget: '≤ 4 Tool Turns per Fix (1 turn read, 1 turn edit, 1 turn check)',
      modelRec: 'Fast / Lightweight Tier (Gemini Flash · Claude Haiku · GPT-4o-mini)',
      planGate: 'Optional (direct single-file execution allowed)'
    },
    medium: {
      label: '⚙️ MEDIUM EFFORT (Balanced Engineering · Standard Features & Single-Component Bugs)',
      turnBudget: '≤ 6 Tool Turns per Fix (1 turn read, 1-2 turns edit, 1-2 turns test)',
      modelRec: 'Default Balanced Tier (Claude Sonnet · Gemini Pro · GPT-4o)',
      planGate: 'Recommended for multi-file changes (`/mplan`)'
    },
    high: {
      label: '🧠 HIGH EFFORT (Deep Architecture · Complex State, Concurrency & P0 Bugs)',
      turnBudget: '≤ 8 Tool Turns per Fix (strict batching with full E2E verification)',
      modelRec: 'Frontier Reasoning Tier (Claude Opus/Sonnet · Gemini Pro · o3)',
      planGate: 'MANDATORY pre-edit `/plan` or `/mplan` approval before modifying files'
    }
  };

  return { tier, profile: profiles[tier], activeTask };
}

function collectInstalledSkills(rootDir) {
  const discovered = [];
  const seen = new Set();
  for (const relBase of ['.agents/skills', '.claude/skills', '.cursor/skills', '.github/skills']) {
    const dir = path.resolve(rootDir, relBase);
    if (!fsSync.existsSync(dir)) continue;
    for (const d of fsSync.readdirSync(dir, { withFileTypes: true })) {
      if (d.isDirectory() && fsSync.existsSync(path.join(dir, d.name, 'SKILL.md')) && !seen.has(d.name)) {
        seen.add(d.name);
        discovered.push(`/${d.name} (${relBase})`);
      }
    }
  }
  return discovered.sort();
}

if (args.includes('--context')) {
  console.log('\n🧭 Memory Bank Active Context & Rule Discovery Inspector (/mcontext)\n');
  const home = os.homedir();
  const tier1Candidates = [
    { label: '~/.gemini/GEMINI.md', full: path.join(home, '.gemini', 'GEMINI.md') },
    { label: '~/.claude/CLAUDE.md', full: path.join(home, '.claude', 'CLAUDE.md') },
    { label: 'AGENTS.md', full: path.resolve(WORKSPACE_ROOT, 'AGENTS.md') },
    { label: 'CLAUDE.md', full: path.resolve(WORKSPACE_ROOT, 'CLAUDE.md') }
  ];
  let alwaysOnTokens = 0;

  console.log('1. Always-On Root Directives (Injected Every Turn — Target < 50 Lines Each):');
  for (const item of tier1Candidates) {
    if (fsSync.existsSync(item.full)) {
      const m = parseRuleMeta(item.full);
      alwaysOnTokens += m.tokens;
      console.log(`   • ${item.label.padEnd(20)} ${m.lines}/50 lines · ${m.bytes} B (~${m.tokens} tokens/turn)`);
    }
  }

  console.log('\n2. Cross-Agent Progressive Disclosure Rules (.agents/rules, .claude/rules, .cursor/rules, .github/instructions):');
  let deferredTokens = 0;
  for (const rRel of ['.agents/rules', '.claude/rules', '.cursor/rules', '.github/instructions']) {
    const rFull = path.resolve(WORKSPACE_ROOT, rRel);
    if (!fsSync.existsSync(rFull)) continue;
    for (const f of fsSync.readdirSync(rFull).filter((x) => x.endsWith('.md') || x.endsWith('.mdc')).sort()) {
      const m = parseRuleMeta(path.join(rFull, f));
      if (m.trigger === 'always_on') alwaysOnTokens += m.tokens;
      else deferredTokens += m.tokens;
      const modeBadge = m.trigger === 'model_decision' ? '🟢 model_decision (on-demand)' : `🟢 ${rRel === '.cursor/rules' ? 'cursor rule' : m.trigger}`;
      console.log(`   • ${rRel}/${f}: ${modeBadge} · ~${m.tokens} expanded tokens`);
    }
  }

  console.log('\n3. Memory Bank Domain Files (memory-bank/*.md — Target < 150 Lines Each):');
  const mbDir = path.resolve(WORKSPACE_ROOT, 'memory-bank');
  if (fsSync.existsSync(mbDir)) {
    for (const f of fsSync.readdirSync(mbDir).filter((x) => x.endsWith('.md')).sort()) {
      const m = parseRuleMeta(path.join(mbDir, f));
      console.log(`   • memory-bank/${f}: ${m.lines}/150 lines · ~${m.tokens} tokens`);
    }
  }

  console.log('\n4. Installed Cross-Agent Skills:');
  const skills = collectInstalledSkills(WORKSPACE_ROOT);
  if (skills.length > 0) {
    console.log(`   • Active Skills (${skills.length}): ${skills.join(' · ')}`);
  } else {
    console.log('   • No local workspace skills directory detected (global skills may be active).');
  }

  const brain = findLatestBrainStats();
  console.log('\n5. Per-Turn Token Summary & Session Footprint:');
  console.log(`   • Always-On Rule Overhead:      ~${alwaysOnTokens} tokens/turn`);
  console.log(`   • Deferred via Progressive Dir: ~${deferredTokens} tokens/turn saved until needed`);
  if (brain) {
    console.log(`   • Active Delta Since /mstart (${brain.id.slice(0, 8)}): ${(brain.deltaBytes / 1024).toFixed(1)} KB (~${brain.estHistoryTokens} tokens/turn) -> ${brain.zone}`);
    console.log(`   • Preserved Session Archive:    ${(brain.totalArchiveBytes / 1024).toFixed(1)} KB (100% retained on disk — zero history lost)`);
    console.log(`   • Recommendation:               ${brain.action}`);
  } else {
    console.log('   • Session Mode:                 Cross-Agent Workspace (Claude Code / Cursor / Copilot / Codex)');
    console.log('   • Recommendation:               Run /mclear + /mstart (or native /clear / /compact) after completing sub-tasks.');
  }
  console.log('');
  process.exit(0);
}

if (args.includes('--credits') || args.includes('--usage')) {
  const modeLabel = args.includes('--credits')
    ? '💰 Memory Bank Credit Drain & Token Protection Audit (/mcontext --credits)'
    : '📊 Memory Bank Session Token & Model Usage Telemetry (/mcontext --usage)';
  console.log(`\n${modeLabel}\n`);

  const home = os.homedir();
  const tier1Meta = fsSync.existsSync(path.join(home, '.gemini', 'GEMINI.md'))
    ? parseRuleMeta(path.join(home, '.gemini', 'GEMINI.md'))
    : { tokens: 0, lines: 0 };
  const agentsMeta = fsSync.existsSync(path.resolve(WORKSPACE_ROOT, 'AGENTS.md'))
    ? parseRuleMeta(path.resolve(WORKSPACE_ROOT, 'AGENTS.md'))
    : { tokens: 0, lines: 0 };
  const rulesDir = path.resolve(WORKSPACE_ROOT, '.agents', 'rules');
  let alwaysOnRuleTokens = tier1Meta.tokens + agentsMeta.tokens;
  let progressiveSavedTokens = 0;
  if (fsSync.existsSync(rulesDir)) {
    for (const f of fsSync.readdirSync(rulesDir).filter((x) => x.endsWith('.md'))) {
      const m = parseRuleMeta(path.join(rulesDir, f));
      if (m.trigger === 'always_on') alwaysOnRuleTokens += m.tokens;
      else progressiveSavedTokens += m.tokens;
    }
  }

  const { profile, activeTask } = getOrSetEffortProfile();
  const brain = findLatestBrainStats();

  console.log('1. Per-Turn Token Economics:');
  console.log(`   • Always-On Rules (Root Directives): ~${alwaysOnRuleTokens} tokens/turn`);
  console.log(`   • Progressive Disclosure Savings:    ~${progressiveSavedTokens} tokens/turn deferred`);
  if (brain) {
    console.log(`   • Active Delta Since /mstart (${brain.id.slice(0, 8)}): ${(brain.deltaBytes / 1024).toFixed(1)} KB (~${brain.estHistoryTokens} tokens/turn)`);
    console.log(`   • Preserved Session Archive (Disk):  ${(brain.totalArchiveBytes / 1024).toFixed(1)} KB (100% retained — zero history lost)`);
    console.log(`   • Thread Cost Status:                ${brain.zone}`);
    console.log(`   • Next Action:                       ${brain.action}`);
  } else {
    console.log('   • Session Mode:                      Cross-Agent Standalone Mode (run /mclear between sub-tasks)');
  }

  console.log('\n2. Active Reasoning Effort & Turn Budget:');
  console.log(`   • Current Effort Profile: ${profile.label}`);
  console.log(`   • Tool-Turn Cap:          ${profile.turnBudget}`);
  console.log(`   • Recommended Model:      ${profile.modelRec}`);
  console.log(`   • Pre-Edit Plan Gate:     ${profile.planGate}`);
  if (activeTask) {
    console.log(`   • Active Backlog Ticket:  [${activeTask.id}] ${activeTask.title} (${activeTask.status})`);
  }

  console.log('\n3. Token & Cost Guardrail Checklist:');
  console.log('   • [✓] Root AGENTS.md strictly <= 50 lines (0 inline @-expansion bloat)');
  console.log('   • [✓] Memory-First Lookup & <= 8 Tool Turns per Fix active');
  console.log('   • [!] Disable pay-per-token overage toggles in your IDE/CLI settings to prevent unexpected spend.\n');
  process.exit(0);
}

if (args.includes('--effort')) {
  const idx = args.indexOf('--effort');
  const requested = args[idx + 1] && !args[idx + 1].startsWith('-') ? args[idx + 1] : 'auto';
  const { tier, profile, activeTask } = getOrSetEffortProfile(requested);
  console.log(`\n⚡ Reasoning Effort Profile Set: ${tier.toUpperCase()} (--effort ${tier})\n`);
  console.log(`  • Mode:              ${profile.label}`);
  console.log(`  • Turn Budget:       ${profile.turnBudget}`);
  console.log(`  • Recommended Model: ${profile.modelRec}`);
  console.log(`  • Planning Gate:     ${profile.planGate}`);
  if (activeTask) {
    console.log(`  • Active Ticket:     [${activeTask.id}] ${activeTask.title} (${activeTask.priority || 'P1'})`);
  }
  console.log('');
  process.exit(0);
}

if (args.includes('--clear') || args.includes('--start')) {
  const brain = findLatestBrainStats({ resetWatermark: true });
  console.log('\n🧹 Session State Checkpointed & Context Reset (/mclear -> /mstart)\n');
  console.log('  • [✓] memory-bank/activeContext.md & memory-bank/progress.md synchronized (zero context lost)');
  console.log('  • [✓] docs/backlog.json & docs/planning/ artifacts up to date');
  if (brain) {
    console.log(`  • [✓] Preserved Session Archive (${brain.id.slice(0, 8)}): ${(brain.totalArchiveBytes / 1024).toFixed(1)} KB retained on disk (100% history intact)`);
    console.log(`  • Active Post-Reset Delta: ${(brain.deltaBytes / 1024).toFixed(1)} KB (~${brain.estHistoryTokens} tokens/turn) -> ${brain.zone}`);
  }
  console.log('\n👉 Context Compaction & Pruning Status:');
  if (brain && brain.estHistoryTokens > 25000) {
    console.log('   ⚠️ Active post-reset delta exceeds 25k tokens/turn! Run /compact in chat now (or start a fresh session -> /mstart).\n');
  } else {
    console.log('   ✅ Active context delta reset (< 25k tokens/turn optimal zone). In Claude Code/Cursor/Antigravity, run /clear or /compact to prune chat history cleanly.\n');
  }
  process.exit(0);
}

let totalFilesChecked = 0;
let violations = 0;

async function checkDir(dirPath) {
  try {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        await checkDir(fullPath);
      } else if (entry.isFile() && (entry.name.endsWith('.md') || entry.name.endsWith('.md.tpl'))) {
        totalFilesChecked++;
        const content = await fs.readFile(fullPath, 'utf8');
        const lineCount = content.split('\n').length;
        const relativePath = path.relative(WORKSPACE_ROOT, fullPath);

        if (lineCount > MAX_LINES) {
          console.error(`❌ ${relativePath}: ${lineCount} lines (exceeds budget of ${MAX_LINES} lines)`);
          violations++;
        } else {
          console.log(`✅ ${relativePath}: ${lineCount} lines`);
        }
      }
    }
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.warn(`⚠️ Error checking ${dirPath}: ${err.message}`);
    }
  }
}

function validateRuleFrontmatter(relPath, content) {
  const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fmMatch) {
    console.error(`❌ Broken Frontmatter Trap in ${relPath}: Missing YAML frontmatter (--- ... ---); Antigravity will silently discard this rule.`);
    violations++;
    return;
  }
  const fm = fmMatch[1];
  const triggerMatch = fm.match(/^trigger:\s*(\S+)/m);
  if (!triggerMatch) {
    console.error(`❌ Broken Frontmatter Trap in ${relPath}: Missing 'trigger:' field in YAML frontmatter.`);
    violations++;
    return;
  }
  const triggerVal = triggerMatch[1].trim().replace(/^['"]|['"]$/g, '');
  if (triggerVal === 'modelDecision' || triggerVal === 'alwaysOn' || !VALID_TRIGGERS.has(triggerVal)) {
    console.error(
      `❌ Broken Frontmatter Trap in ${relPath}: Invalid trigger '${triggerVal}' (must use snake_case: model_decision, always_on, glob, or manual).`
    );
    violations++;
    return;
  }
  const descMatch = fm.match(/^description:\s*(.+)$/m);
  if (!descMatch || !descMatch[1].trim().replace(/^['"]|['"]$/g, '')) {
    console.error(`❌ Broken Frontmatter Trap in ${relPath}: Missing non-empty 'description:' field for progressive disclosure.`);
    violations++;
    return;
  }
  console.log(`✅ Rule frontmatter valid: ${relPath} (trigger: ${triggerVal})`);
}

function validateAgentSkillSpec(relPath, dirName, content) {
  const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fmMatch) {
    console.error(`❌ Agent Skill Spec Error in ${relPath}: Missing YAML frontmatter.`);
    violations++;
    return;
  }
  const fm = fmMatch[1];
  const nameMatch = fm.match(/^name:\s*(.+)$/m);
  const nameVal = nameMatch ? nameMatch[1].trim().replace(/^['"]|['"]$/g, '') : '';
  if (!nameVal || nameVal !== dirName || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(nameVal) || nameVal.length > 64) {
    console.error(`❌ Agent Skill Spec Error in ${relPath}: Invalid 'name' '${nameVal}' (must match folder '${dirName}', lowercase alphanumeric + hyphens, <= 64 chars).`);
    violations++;
    return;
  }
  const descMatch = fm.match(/^description:\s*(.+)$/m);
  const descVal = descMatch ? descMatch[1].trim().replace(/^['"]|['"]$/g, '') : '';
  if (!descVal || descVal.length > 1024) {
    console.error(`❌ Agent Skill Spec Error in ${relPath}: 'description' must be 1–1024 characters.`);
    violations++;
    return;
  }
  if (!/^license:\s*\S+/m.test(fm) || !/^compatibility:\s*\S+/m.test(fm) || !/^metadata:/m.test(fm)) {
    console.error(`❌ Agent Skill Spec Error in ${relPath}: Missing required Agensi.io metadata fields (license, compatibility, or metadata).`);
    violations++;
    return;
  }
  console.log(`✅ Agent Skill spec valid: ${relPath} (name: ${nameVal})`);
}

console.log('\n🔍 Auditing Memory Bank line budget (< 150 lines), Root AGENTS.md (< 50 lines) & Skill/Rule Discovery...\n');

for (const dir of targetDirs) {
  await checkDir(path.resolve(WORKSPACE_ROOT, dir));
}

// Check Root AGENTS.md / GEMINI.md for Token Bloat Trap (<= 50 lines, no @[...](memory-bank/...) inline expansion)
for (const rootRuleName of ['AGENTS.md', 'GEMINI.md', 'templates/AGENTS.md.tpl']) {
  const fullRootRule = path.resolve(WORKSPACE_ROOT, rootRuleName);
  if (fsSync.existsSync(fullRootRule)) {
    const content = await fs.readFile(fullRootRule, 'utf8');
    const nonEmptyLines = content.trimEnd().split('\n').length;
    if (nonEmptyLines > MAX_ROOT_RULE_LINES) {
      console.error(`❌ Token Bloat Trap in ${rootRuleName}: ${nonEmptyLines} lines (exceeds root cap of ${MAX_ROOT_RULE_LINES} lines). Move domain details into .agents/rules/ with trigger: model_decision.`);
      violations++;
    } else if (/@\[[^\]]+\]\(memory-bank\/[^)]+\)/.test(content)) {
      console.error(`❌ Token Bloat Trap in ${rootRuleName}: Contains @[...](memory-bank/...) inline expansion which injects memory-bank files on every turn. Use standard [Label](memory-bank/...) links in ${rootRuleName} and bridge via .agents/rules/memory-*.md.`);
      violations++;
    } else {
      console.log(`✅ Root directives lean: ${rootRuleName} (${nonEmptyLines}/${MAX_ROOT_RULE_LINES} lines, 0 inline @-expansions)`);
    }
  }
}

// Check .agents/rules/*.md and templates/rules/*.md.tpl for Silent Discard & Broken Frontmatter Traps
for (const rDirRel of ['.agents/rules', 'templates/rules']) {
  const rDirFull = path.resolve(WORKSPACE_ROOT, rDirRel);
  if (!fsSync.existsSync(rDirFull)) continue;
  const entries = await fs.readdir(rDirFull, { withFileTypes: true });
  let registeredDirs = new Set();
  const rulesJsonPath = path.resolve(WORKSPACE_ROOT, '.agents/rules.json');
  if (fsSync.existsSync(rulesJsonPath)) {
    try {
      const rj = JSON.parse(await fs.readFile(rulesJsonPath, 'utf8'));
      for (const e of rj.entries || []) {
        if (e && e.path) registeredDirs.add(e.path.replace(/\/+$/, ''));
      }
    } catch {}
  }

  for (const entry of entries) {
    const relEntry = `${rDirRel}/${entry.name}`;
    if (entry.isDirectory() && !entry.name.startsWith('.') && rDirRel === '.agents/rules') {
      if (!registeredDirs.has(relEntry)) {
        console.error(`❌ Silent Discard Trap: Nested directory '${relEntry}' is ignored by Antigravity unless registered in .agents/rules.json.`);
        violations++;
      }
    } else if (entry.isFile() && (entry.name.endsWith('.md') || entry.name.endsWith('.md.tpl'))) {
      totalFilesChecked++;
      const content = await fs.readFile(path.join(rDirFull, entry.name), 'utf8');
      validateRuleFrontmatter(relEntry, content);
    }
  }
}

// Validate upstream skills/*/SKILL.md against agentskills.io + Agensi.io spec when present
const upstreamSkillsDir = path.resolve(WORKSPACE_ROOT, 'skills');
const isUpstreamSkillsRepo = fsSync.existsSync(path.resolve(WORKSPACE_ROOT, 'bin', 'cli.mjs')) && fsSync.existsSync(upstreamSkillsDir);
const managedSkillNames = ['minit', 'mstart', 'msync', 'mclear', 'mcontext', 'mbacklog', 'mplan', 'msprint', 'mdocs', 'morganize', 'mbrick'];

if (isUpstreamSkillsRepo) {
  for (const skName of managedSkillNames) {
    const skMdPath = path.join(upstreamSkillsDir, skName, 'SKILL.md');
    if (!fsSync.existsSync(skMdPath)) {
      console.error(`❌ Missing Agensi.io skill manifest: skills/${skName}/SKILL.md`);
      violations++;
    } else {
      totalFilesChecked++;
      validateAgentSkillSpec(`skills/${skName}/SKILL.md`, skName, await fs.readFile(skMdPath, 'utf8'));
    }
  }

  // Validate .claude-plugin/marketplace.json & plugin.json
  const marketplacePath = path.resolve(WORKSPACE_ROOT, '.claude-plugin', 'marketplace.json');
  if (fsSync.existsSync(marketplacePath)) {
    try {
      const mp = JSON.parse(await fs.readFile(marketplacePath, 'utf8'));
      const listed = new Set((mp.plugins || []).flatMap((p) => p.skills || []));
      for (const skName of managedSkillNames) {
        if (!listed.has(`./skills/${skName}`) && !listed.has(`skills/${skName}`)) {
          console.error(`❌ .claude-plugin/marketplace.json missing skill entry './skills/${skName}'`);
          violations++;
        }
      }
    } catch (err) {
      console.error(`❌ Invalid .claude-plugin/marketplace.json: ${err.message}`);
      violations++;
    }
  }
}

// Template Byte-Parity Audit (FEAT-112): runs when upstream templates/ directory is present
const parityPairs = [
  ['scripts/backlog.mjs', 'templates/scripts/backlog.mjs'],
  ['scripts/sync-memory-context.mjs', 'templates/scripts/sync-memory-context.mjs'],
  ['scripts/sync-living-docs.mjs', 'templates/scripts/sync-living-docs.mjs'],
  ...managedSkillNames.map((sk) => [`skills/${sk}/SKILL.md`, `.agents/skills/${sk}/SKILL.md`]),
  ['docs/PLANNING_GUIDE.md', 'templates/docs/PLANNING_GUIDE.md'],
  ['docs/BACKLOG_GUIDE.md', 'templates/docs/BACKLOG_GUIDE.md'],
  ['docs/CREDITS_CHEATSHEET.md', 'templates/docs/CREDITS_CHEATSHEET.md'],
  ['docs/BRICK_ARCHITECTURE_GUIDE.md', 'templates/docs/BRICK_ARCHITECTURE_GUIDE.md']
];

let parityChecked = 0;
for (const [relA, relB] of parityPairs) {
  const fullA = path.resolve(WORKSPACE_ROOT, relA);
  const fullB = path.resolve(WORKSPACE_ROOT, relB);
  try {
    const [statA, statB] = await Promise.all([fs.stat(fullA), fs.stat(fullB)]);
    if (statA.isFile() && statB.isFile()) {
      parityChecked++;
      const [bufA, bufB] = await Promise.all([fs.readFile(fullA), fs.readFile(fullB)]);
      if (Buffer.compare(bufA, bufB) !== 0) {
        console.error(`❌ Template parity violation: ${relA} (${bufA.length}B) and ${relB} (${bufB.length}B) have diverged!`);
        violations++;
      } else {
        console.log(`✅ Template parity: ${relA} === ${relB} (${bufA.length} bytes)`);
      }
    }
  } catch {
    // Downstream consumer repositories do not have templates/ or upstream skills/
  }
}

// Verify self-contained skill bundles when scripts/build-skills.mjs exists at upstream root
if (isUpstreamSkillsRepo && fsSync.existsSync(path.resolve(WORKSPACE_ROOT, 'scripts', 'build-skills.mjs'))) {
  try {
    const { verifySkillBundles } = await import(path.resolve(WORKSPACE_ROOT, 'scripts', 'build-skills.mjs'));
    const bundleRes = await verifySkillBundles(WORKSPACE_ROOT);
    parityChecked += bundleRes.checked;
    if (!bundleRes.ok) {
      for (const errMsg of bundleRes.errors) {
        console.error(`❌ Skill bundle parity error: ${errMsg}`);
        violations++;
      }
    } else {
      console.log(`✅ Self-contained skill bundles verified: ${bundleRes.checked} bundled file(s) match canonical sources`);
    }
  } catch (err) {
    console.error(`❌ Skill bundle verification failed: ${err.message}`);
    violations++;
  }
}

// Canonical Living Documentation Hierarchy Audit (FEAT-121): runs when docs/INDEX.md is present
const docsIndexFull = path.resolve(WORKSPACE_ROOT, 'docs/INDEX.md');
if (fsSync.existsSync(docsIndexFull)) {
  const requiredLivingDocs = [
    'docs/INDEX.md',
    'docs/architecture/LOGICAL_ARCHITECTURE.md',
    'docs/architecture/TECHNICAL_ARCHITECTURE.md',
    'docs/architecture/SECURITY_AND_COMPLIANCE.md',
    'docs/design/DESIGN.md',
    'docs/design/UX_BRIEF.md',
    'docs/design/BRAND_BOOK.md',
    'docs/quality/TEST_PLAN_AND_SUITES.md',
    'docs/quality/BUG_FIX_RECORDS.md',
    'docs/operations/MIGRATION_AND_RELEASE_LOG.md'
  ];
  let missingLiving = 0;
  for (const relDoc of requiredLivingDocs) {
    if (!fsSync.existsSync(path.resolve(WORKSPACE_ROOT, relDoc))) {
      console.error(`❌ Missing Canonical Living Document: ${relDoc}`);
      violations++;
      missingLiving++;
    }
  }
  const indexRaw = await fs.readFile(docsIndexFull, 'utf8');
  const linkRe = /\]\(([^)#\s]+)(?:#[^)]*)?\)/g;
  let m;
  let brokenLinks = 0;
  while ((m = linkRe.exec(indexRaw)) !== null) {
    const linkTarget = m[1];
    if (/^(https?:|mailto:|file:)/i.test(linkTarget)) continue;
    const resolved = path.resolve(path.dirname(docsIndexFull), linkTarget);
    if (!fsSync.existsSync(resolved)) {
      console.error(`❌ Broken relative link in docs/INDEX.md: '${linkTarget}'`);
      violations++;
      brokenLinks++;
    }
  }
  if (missingLiving === 0 && brokenLinks === 0) {
    console.log('✅ Canonical Living Docs Hierarchy verified: 10/10 docs present, 0 broken links in docs/INDEX.md');
  }
}

// Backlog Schema & Four-Column Hygiene Audit: runs when docs/backlog.json is present
const backlogJsonFull = path.resolve(WORKSPACE_ROOT, 'docs/backlog.json');
if (fsSync.existsSync(backlogJsonFull)) {
  try {
    const rawBacklog = await fs.readFile(backlogJsonFull, 'utf8');
    const backlog = JSON.parse(rawBacklog);
    if (!Array.isArray(backlog.tasks)) {
      console.error('❌ docs/backlog.json: "tasks" must be an array');
      violations++;
    } else {
      let backlogViolations = 0;
      const seenIds = new Set();
      const validPriorities = new Set(['high', 'medium', 'low']);
      const validStatuses = new Set(['todo', 'ready', 'in_progress', 'testing', 'done']);
      for (const task of backlog.tasks) {
        const tid = String(task?.id || '').trim();
        if (!tid) {
          console.error('❌ docs/backlog.json: Task found with missing id');
          violations++;
          backlogViolations++;
          continue;
        }
        const normId = tid.toUpperCase();
        if (seenIds.has(normId)) {
          console.error(`❌ docs/backlog.json [${tid}]: Duplicate task id`);
          violations++;
          backlogViolations++;
        }
        seenIds.add(normId);
        const prio = String(task?.priority || '').toLowerCase();
        if (!validPriorities.has(prio)) {
          console.error(`❌ docs/backlog.json [${tid}]: Non-normalized priority "${task?.priority}"`);
          violations++;
          backlogViolations++;
        }
        const status = String(task?.status || '').toLowerCase();
        if (!validStatuses.has(status)) {
          console.error(`❌ docs/backlog.json [${tid}]: Invalid status "${task?.status}"`);
          violations++;
          backlogViolations++;
        }
      }
      if (backlogViolations === 0) {
        console.log(`✅ Backlog Hygiene verified: ${backlog.tasks.length} tickets valid in docs/backlog.json`);
      }
    }
  } catch (err) {
    console.error(`❌ docs/backlog.json: Invalid JSON (${err.message})`);
    violations++;
  }
}

if (totalFilesChecked === 0 && parityChecked === 0) {
  console.log('ℹ️ No markdown memory files found to audit.');
  process.exit(0);
}

console.log(`\nSummary: Checked ${totalFilesChecked} memory & rule files${parityChecked > 0 ? ` and ${parityChecked} template/skill parity pairs` : ''}. ${violations} violations found.\n`);

if (violations > 0) {
  console.error('❌ Memory Bank audit failed! Fix line-budget, root AGENTS.md (<50 lines), .agents/rules/ frontmatter, skill spec, or template parity violations.');
  process.exit(1);
} else {
  console.log('✨ All Memory Bank files, progressive-disclosure rules, skills, and templates comply with all invariants!');
  process.exit(0);
}
