#!/usr/bin/env node
/**
 * Antigravity Memory Bank Linter, Context Inspector & Credit-ROI Telemetry Engine
 * Supports:
 *   node scripts/lint-memory.mjs
 *   node scripts/lint-memory.mjs --clear
 *   node scripts/lint-memory.mjs --context
 *   node scripts/lint-memory.mjs --credits
 *   node scripts/lint-memory.mjs --usage
 *   node scripts/lint-memory.mjs --effort [low|medium|high|xhigh|auto]
 *   node scripts/lint-memory.mjs --advise [TICKET_ID]
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const ROOT_LINE_CAP = 50;
const MEMORY_LINE_CAP = 150;
const WATERMARK_PATH = path.join(REPO_ROOT, 'docs', 'planning', 'compaction_watermark.json');
const EFFORT_PATH = path.join(REPO_ROOT, 'docs', 'planning', 'effort_state.json');
const BACKLOG_PATH = path.join(REPO_ROOT, 'docs', 'backlog.json');

const REQUIRED_MEMORY_FILES = [
  'projectbrief.md',
  'productContext.md',
  'systemPatterns.md',
  'infrastructureInvariants.md',
  'integrationsAndCustomizations.md',
  'activeContext.md',
  'progress.md'
];

function countLines(filePath) {
  if (!fs.existsSync(filePath)) return 0;
  const content = fs.readFileSync(filePath, 'utf8');
  if (!content) return 0;
  return content.split(/\r?\n/).length;
}

function estimateTokens(bytes) {
  return Math.ceil(bytes / 4);
}

function loadBacklog() {
  if (!fs.existsSync(BACKLOG_PATH)) return { project: path.basename(REPO_ROOT), tasks: [] };
  try {
    return JSON.parse(fs.readFileSync(BACKLOG_PATH, 'utf8'));
  } catch {
    return { project: path.basename(REPO_ROOT), tasks: [] };
  }
}

function findActiveBrainSession() {
  const brainBase = path.join(os.homedir(), '.gemini', 'antigravity', 'brain');
  if (process.env.ANTIGRAVITY_BRAIN_DIR && fs.existsSync(process.env.ANTIGRAVITY_BRAIN_DIR)) {
    const tPath = path.join(process.env.ANTIGRAVITY_BRAIN_DIR, '.system_generated', 'logs', 'transcript.jsonl');
    const size = fs.existsSync(tPath) ? fs.statSync(tPath).size : 0;
    return { id: path.basename(process.env.ANTIGRAVITY_BRAIN_DIR), dir: process.env.ANTIGRAVITY_BRAIN_DIR, transcriptSize: size };
  }
  if (!fs.existsSync(brainBase)) {
    return { id: 'local-session', dir: '', transcriptSize: 0 };
  }
  try {
    const entries = fs.readdirSync(brainBase, { withFileTypes: true })
      .filter(e => e.isDirectory() && !e.name.startsWith('.') && e.name !== 'tempmediaStorage');
    let latest = { id: 'local-session', dir: '', transcriptSize: 0, mtime: 0 };
    for (const e of entries) {
      const dir = path.join(brainBase, e.name);
      const tPath = path.join(dir, '.system_generated', 'logs', 'transcript.jsonl');
      const statTarget = fs.existsSync(tPath) ? tPath : dir;
      const st = fs.statSync(statTarget);
      if (st.mtimeMs > latest.mtime) {
        latest = {
          id: e.name,
          dir,
          transcriptSize: fs.existsSync(tPath) ? fs.statSync(tPath).size : 0,
          mtime: st.mtimeMs
        };
      }
    }
    return latest;
  } catch {
    return { id: 'local-session', dir: '', transcriptSize: 0 };
  }
}

function getWatermarkState(session) {
  let wm = { sessionId: session.id, byteOffset: 0, updatedAt: new Date().toISOString() };
  if (fs.existsSync(WATERMARK_PATH)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(WATERMARK_PATH, 'utf8'));
      if (parsed.sessionId === session.id && typeof parsed.byteOffset === 'number') {
        wm = parsed;
      }
    } catch {}
  }
  const deltaBytes = Math.max(0, session.transcriptSize - wm.byteOffset);
  return { ...wm, archiveBytes: session.transcriptSize, deltaBytes, deltaTokens: estimateTokens(deltaBytes) };
}

function resetWatermark(session) {
  const wm = {
    sessionId: session.id,
    byteOffset: session.transcriptSize,
    archiveBytesPreserved: session.transcriptSize,
    updatedAt: new Date().toISOString()
  };
  fs.mkdirSync(path.dirname(WATERMARK_PATH), { recursive: true });
  fs.writeFileSync(WATERMARK_PATH, JSON.stringify(wm, null, 2) + '\n', 'utf8');
  if (session.dir && fs.existsSync(session.dir)) {
    try {
      fs.writeFileSync(path.join(session.dir, 'compaction_watermark.json'), JSON.stringify(wm, null, 2) + '\n', 'utf8');
    } catch {}
  }
  return wm;
}

function getEffortState() {
  if (fs.existsSync(EFFORT_PATH)) {
    try {
      return JSON.parse(fs.readFileSync(EFFORT_PATH, 'utf8'));
    } catch {}
  }
  return { level: 'medium', updatedAt: new Date().toISOString() };
}

function setEffortState(level) {
  const normalized = ['low', 'medium', 'high', 'xhigh'].includes(level) ? level : 'medium';
  const state = { level: normalized, updatedAt: new Date().toISOString() };
  fs.mkdirSync(path.dirname(EFFORT_PATH), { recursive: true });
  fs.writeFileSync(EFFORT_PATH, JSON.stringify(state, null, 2) + '\n', 'utf8');
  return state;
}

function inspectRulesAndMemory() {
  const agentsPath = path.join(REPO_ROOT, 'AGENTS.md');
  const agentsLines = countLines(agentsPath);
  const agentsBytes = fs.existsSync(agentsPath) ? fs.statSync(agentsPath).size : 0;

  const rulesDir = path.join(REPO_ROOT, '.agents', 'rules');
  const rules = [];
  if (fs.existsSync(rulesDir)) {
    for (const f of fs.readdirSync(rulesDir).filter(x => x.endsWith('.md')).sort()) {
      const full = path.join(rulesDir, f);
      const raw = fs.readFileSync(full, 'utf8');
      const triggerMatch = raw.match(/^trigger:\s*(\S+)/m);
      const descMatch = raw.match(/^description:\s*(.+)$/m);
      const bytes = Buffer.byteLength(raw, 'utf8');
      rules.push({
        file: `.agents/rules/${f}`,
        lines: countLines(full),
        bytes,
        tokens: estimateTokens(bytes),
        trigger: triggerMatch ? triggerMatch[1].trim() : 'missing',
        description: descMatch ? descMatch[1].trim().replace(/^["']|["']$/g, '') : ''
      });
    }
  }

  const memDir = path.join(REPO_ROOT, 'memory-bank');
  const memoryFiles = [];
  for (const f of REQUIRED_MEMORY_FILES) {
    const full = path.join(memDir, f);
    const exists = fs.existsSync(full);
    const lines = exists ? countLines(full) : 0;
    const bytes = exists ? fs.statSync(full).size : 0;
    memoryFiles.push({
      file: `memory-bank/${f}`,
      exists,
      lines,
      bytes,
      tokens: estimateTokens(bytes),
      underCap: exists && lines > 0 && lines < MEMORY_LINE_CAP
    });
  }

  return { agentsLines, agentsBytes, agentsTokens: estimateTokens(agentsBytes), rules, memoryFiles };
}

function printAdvise(ticketId = '') {
  const data = loadBacklog();
  const tasks = Array.isArray(data.tasks) ? data.tasks : [];
  let task = ticketId
    ? tasks.find(t => String(t.id).toLowerCase() === String(ticketId).toLowerCase())
    : tasks.find(t => t.status === 'in_progress' || t.status === 'ready' || t.status === 'todo');

  console.log('\n💰 ANTIGRAVITY QUALITY-TO-CREDIT (Q/C ROI) & MODEL ADVISOR');
  console.log('='.repeat(74));
  if (task) {
    const compCount = Array.isArray(task.components) ? task.components.length : 0;
    const prio = String(task.priority || 'medium').toLowerCase();
    const isComplex = compCount >= 3 || prio === 'high' || task.type === 'refactor';
    const isMicro = compCount <= 1 && prio === 'low';
    const effort = isComplex ? 'high' : isMicro ? 'low' : 'medium';

    console.log(`🎯 Target Ticket : [${task.id}] ${task.title} (${String(task.status || 'todo').toUpperCase()} · ${prio.toUpperCase()})`);
    console.log(`🧩 Components    : ${compCount > 0 ? task.components.join(', ') : '(Auto-scoped)'}`);
    console.log(`🔥 Effort Tier   : /effort ${effort} (${isComplex ? '≤ 8 turns · Two-Stage Split Routing' : isMicro ? '≤ 4 turns · Direct Execution' : '≤ 6 turns · Standard Workhorse'})`);
    console.log('-'.repeat(74));
    if (isComplex && task.status === 'todo') {
      console.log('📐 STAGE A (Plan -> READY)  : Gemini 4 Argon (High) [5–7x · Google Pool] or Claude Opus 5.5 (High) [External Pool]');
      console.log('💻 STAGE B (READY -> Code)  : Switch DOWN to Gemini 4 Neon (Medium) [2–3x] or Claude Sonnet 5.5 (Medium) -> Saves 55%–80% credits!');
      console.log(`🚀 Recommended Command      : /effort high /backlog-plan ${task.id}`);
    } else if (isMicro) {
      console.log('⚡ DIRECT EXECUTION         : Skip separate /plan -> Run on Gemini 3.8 Flash (Medium) [1.0x] or GPT-OSS 120B (Medium) [1.5x External]');
      console.log(`🚀 Recommended Command      : /effort low /backlog-start ${task.id}`);
    } else {
      console.log('💻 WORKHORSE EXECUTION      : Gemini 4 Neon (Medium) [2–3x · Google Pool] or Claude Sonnet 5.5 (Medium) [2.5–4x · External Pool]');
      console.log(`🚀 Recommended Command      : /effort medium /backlog-start ${task.id}`);
    }
  } else {
    console.log('ℹ️  No active ticket selected. Capture a 0-token ticket first via backlog.html or `npm run backlog add "<title>"`.');
  }
  console.log('-'.repeat(74));
  console.log('⚖️  Dual Quota-Pool Strategy : Pool 1 (Google Gemini 3.8/4 + Orchestrators) vs. Pool 2 (Claude Sonnet/Opus 5.5 + GPT-OSS 120B)');
  console.log('🛑 Overage Protection       : Keep Google One / Antigravity "Toggle for overage" OFF to enforce the 20x hard stop.');
  console.log('='.repeat(74) + '\n');
}

function main() {
  const args = process.argv.slice(2);
  const session = findActiveBrainSession();
  const audit = inspectRulesAndMemory();

  if (args.includes('--clear')) {
    const wm = resetWatermark(session);
    const archiveKb = (wm.archiveBytesPreserved / 1024).toFixed(1);
    console.log('🧹 SESSION CHECKPOINTED & CONTEXT DELTA WATERMARK RESET (/clear)');
    console.log(`   ✓ Active Post-Reset Delta : 0.0 KB (~0 tokens/turn · 🟢 OPTIMAL < 25k tokens/turn)`);
    console.log(`   ✓ Preserved Disk Archive  : ${archiveKb} KB in transcript.jsonl (100% history preserved on disk)`);
    console.log(`   ✓ Watermark File          : ${path.relative(REPO_ROOT, WATERMARK_PATH)}`);
    return;
  }

  if (args.includes('--context')) {
    const wm = getWatermarkState(session);
    const deferredTokens = audit.rules.filter(r => r.trigger === 'model_decision').reduce((s, r) => s + r.tokens, 0)
      + audit.memoryFiles.reduce((s, m) => s + m.tokens, 0);
    console.log('\n🔍 ANTIGRAVITY CONTEXT & PROGRESSIVE DISCLOSURE INSPECTOR (/context)');
    console.log('='.repeat(74));
    console.log(`1. Always-On Root Rules (< ${ROOT_LINE_CAP} lines cap):`);
    console.log(`   - AGENTS.md : ${audit.agentsLines}/${ROOT_LINE_CAP} lines (~${audit.agentsTokens} tokens/turn)`);
    console.log(`\n2. Tier 2 Progressive Disclosure Rules (.agents/rules/*.md):`);
    for (const r of audit.rules) {
      console.log(`   - ${r.file.padEnd(38)} | trigger: ${r.trigger.padEnd(14)} | ~${String(r.tokens).padStart(4)} tokens`);
    }
    console.log(`\n3. Tier 3 Memory Bank Files (< ${MEMORY_LINE_CAP} lines cap):`);
    for (const m of audit.memoryFiles) {
      console.log(`   - ${m.file.padEnd(44)} | ${String(m.lines).padStart(3)}/${MEMORY_LINE_CAP} lines | ~${String(m.tokens).padStart(4)} tokens`);
    }
    console.log(`\n4. Per-Turn Token Footprint & Delta Watermark:`);
    console.log(`   - Deferred On-Demand Memory Saved/Turn : ~${deferredTokens} tokens saved when not triggered`);
    console.log(`   - Active Post-/start Delta             : ${(wm.deltaBytes / 1024).toFixed(1)} KB (~${wm.deltaTokens} tokens · ${wm.deltaTokens < 25000 ? '🟢 OPTIMAL < 25k' : '⚠️ RUN /compact'})`);
    console.log(`   - Preserved Session Archive on Disk    : ${(wm.archiveBytes / 1024).toFixed(1)} KB (100% retained)`);
    console.log('='.repeat(74) + '\n');
    return;
  }

  if (args.includes('--credits')) {
    const wm = getWatermarkState(session);
    const deferredTokens = audit.memoryFiles.reduce((s, m) => s + m.tokens, 0);
    console.log('\n💎 ANTIGRAVITY QUALITY-TO-CREDIT ROI & QUOTA-POOL AUDIT (/credits)');
    console.log('='.repeat(74));
    console.log(`• Baseline Root Footprint     : ~${audit.agentsTokens} tokens/turn (AGENTS.md ${audit.agentsLines}/${ROOT_LINE_CAP} lines)`);
    console.log(`• Progressive Disclosure Save : ~${deferredTokens} tokens/turn deferred via model_decision rules`);
    console.log(`• Active Conversation Delta   : ${(wm.deltaBytes / 1024).toFixed(1)} KB (~${wm.deltaTokens} tokens/turn · ${wm.deltaTokens < 25000 ? '🟢 Optimal < 25k' : '🟡 Compact Recommended'})`);
    console.log(`• Preserved Session Archive   : ${(wm.archiveBytes / 1024).toFixed(1)} KB on disk (0% history lost)`);
    console.log(`• Two-Stage Split Routing     : Plan on Argon/Carbon/Opus (/backlog-plan -> READY) -> Code on Neon/Sonnet (/backlog-start) saves 55%–80%`);
    console.log(`• Dual Quota-Pool Balance     : Pool 1 [Google Gemini 3.8/4 + Orchestrators] <-> Pool 2 [Claude Sonnet/Opus 5.5 + GPT-OSS 120B]`);
    console.log(`• Overage Hard-Stop Status    : Keep Google One / Antigravity "Toggle for overage" OFF (stops at 20x limit)`);
    console.log('='.repeat(74));
    printAdvise();
    return;
  }

  if (args.includes('--usage')) {
    const wm = getWatermarkState(session);
    const effort = getEffortState();
    console.log('\n📊 ANTIGRAVITY SESSION TOKEN & MODEL USAGE TELEMETRY (/usage)');
    console.log('='.repeat(74));
    console.log(`• Active Conversation ID      : ${session.id}`);
    console.log(`• Active Post-/start Delta    : ${(wm.deltaBytes / 1024).toFixed(1)} KB (~${wm.deltaTokens} tokens/turn)`);
    console.log(`• Total Preserved Disk Log    : ${(wm.archiveBytes / 1024).toFixed(1)} KB (100% retained in transcript.jsonl)`);
    console.log(`• Active Effort Profile       : /effort ${effort.level} (Turn budget: ${effort.level === 'low' ? '≤ 4' : effort.level === 'high' ? '≤ 8' : '≤ 6'} tool turns)`);
    console.log('='.repeat(74));
    printAdvise();
    return;
  }

  if (args.includes('--effort')) {
    const idx = args.indexOf('--effort');
    const requested = (args[idx + 1] || 'auto').toLowerCase();
    const state = setEffortState(requested === 'auto' ? 'medium' : requested);
    console.log(`\n⚙️  ACTIVE REASONING EFFORT PROFILE: /effort ${state.level.toUpperCase()}`);
    printAdvise();
    return;
  }

  if (args.includes('--advise')) {
    const idx = args.indexOf('--advise');
    const targetId = args[idx + 1] || '';
    printAdvise(targetId);
    return;
  }

  // Default: Strict Memory Bank Linter
  let errors = 0;
  console.log('\n🛡️  Antigravity 3-Tier Memory Bank & Progressive Disclosure Audit');
  console.log('='.repeat(70));

  if (audit.agentsLines === 0) {
    console.error(`❌ AGENTS.md is missing!`);
    errors++;
  } else if (audit.agentsLines >= ROOT_LINE_CAP) {
    console.error(`❌ AGENTS.md exceeds ${ROOT_LINE_CAP}-line cap (${audit.agentsLines} lines).`);
    errors++;
  } else {
    console.log(`✅ Tier 3 Root AGENTS.md           : ${audit.agentsLines}/${ROOT_LINE_CAP} lines (~${audit.agentsTokens} tokens)`);
  }

  if (audit.rules.length === 0) {
    console.error('❌ No progressive disclosure rules found in .agents/rules/*.md');
    errors++;
  } else {
    for (const r of audit.rules) {
      if (r.trigger !== 'model_decision' && r.trigger !== 'always_on') {
        console.error(`❌ ${r.file} missing valid YAML frontmatter trigger: model_decision`);
        errors++;
      } else {
        console.log(`✅ Tier 2 Rule ${r.file.padEnd(28)}: trigger=${r.trigger} (${r.lines} lines)`);
      }
    }
  }

  for (const m of audit.memoryFiles) {
    if (!m.exists) {
      console.error(`❌ Missing required Memory Bank file: ${m.file}`);
      errors++;
    } else if (m.lines >= MEMORY_LINE_CAP) {
      console.error(`❌ ${m.file} exceeds ${MEMORY_LINE_CAP}-line cap (${m.lines} lines)`);
      errors++;
    } else {
      console.log(`✅ Tier 3 ${m.file.padEnd(36)}: ${m.lines}/${MEMORY_LINE_CAP} lines (~${m.tokens} tokens)`);
    }
  }

  if (!fs.existsSync(BACKLOG_PATH)) {
    console.error('❌ Missing docs/backlog.json');
    errors++;
  } else {
    const data = loadBacklog();
    console.log(`✅ Interactive Backlog Engine      : ${(data.tasks || []).length} ticket(s) in docs/backlog.json`);
  }

  console.log('='.repeat(70));
  if (errors > 0) {
    console.error(`❌ Memory Bank lint failed with ${errors} error(s).\n`);
    process.exit(1);
  }
  console.log('✅ All 3-Tier Memory Bank & Progressive Disclosure invariants passed!\n');
}

main();
