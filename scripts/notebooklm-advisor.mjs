#!/usr/bin/env node

/**
 * Antigravity Memory Bank — NotebookLM x Antigravity Strategy & Proactive Suggestion Engine (FEAT-160)
 *
 * Implements 5 selectable per-project strategies (S1-S5) stored in `.agents/notebooklm.json`:
 *   S1: Autonomous Deep Research & Dynamic Sourcing (research_start -> research_import)
 *   S2: Zero-Bloat Institutional Knowledge & SOP Offload (model_decision rule bridge)
 *   S3: Pre-Plan Decision, ADR Drift & Gap-Analysis Protocol (hooked into /backlog-plan)
 *   S4: Programmatic Multi-Format Studio Artifact Factory (confirm-gated studio_create)
 *   S5: Proactive Notebook & Source Suggestion Engine + SHA-256 Freshness Pipelines (Primary Accent)
 *
 * Strictly Read-Only & Suggest-First by Default:
 *   - `status`, `--compact`, and `suggest` NEVER upload, create external notebooks, or mutate project files (FEAT-156).
 *   - Mutations only occur on explicit user commands (`enable`, `disable`, `bind`, `dismiss`, `apply`, `pipelines --install`).
 */

import fsSync from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const ALL_STRATEGIES = ['S1', 'S2', 'S3', 'S4', 'S5'];

export const STRATEGY_META = {
  S1: {
    id: 'S1',
    name: 'Autonomous Deep Research & Dynamic Sourcing',
    summary: 'Auto-discover 10-40 web/Drive sources via research_start -> research_import into a ticket notebook.'
  },
  S2: {
    id: 'S2',
    name: 'Zero-Bloat Institutional Knowledge & SOP Offload',
    summary: 'Keep heavy specs (>150L) in NotebookLM and auto-generate .agents/rules/memory-notebooklm.md (model_decision).'
  },
  S3: {
    id: 'S3',
    name: 'Pre-Plan Decision, ADR Drift & Gap-Analysis Protocol',
    summary: 'Query bound project/fleet notebooks during /backlog-plan to catch spec drift before Proceed.'
  },
  S4: {
    id: 'S4',
    name: 'Programmatic Multi-Format Studio Artifact Factory',
    summary: 'Generate Briefing Docs, Mind Maps, Slide Decks, or Audio/Video Overviews (strictly confirm=true gated).'
  },
  S5: {
    id: 'S5',
    name: 'Proactive Notebook & Source Suggestion Engine + SHA-256 Pipelines',
    summary: 'Zero-token local scanner proposing Notebooks, heavy specs, ticket URLs, and SHA-256 stale-source refreshes.'
  }
};

const HEAVY_LINE_THRESHOLD = 150;
const HEAVY_BYTE_THRESHOLD = 12 * 1024;

const SUPPORTED_TEXT_EXTS = new Set(['.md', '.txt', '.yaml', '.yml', '.json', '.rst']);
const SUPPORTED_BINARY_EXTS = new Set([
  '.pdf', '.docx', '.pptx', '.csv', '.epub',
  '.png', '.jpg', '.jpeg', '.webp', '.svg',
  '.mp3', '.wav', '.m4a', '.mp4', '.webm'
]);

const EXCLUDED_FILES = new Set([
  'package.json',
  'package-lock.json',
  'pnpm-lock.yaml',
  'yarn.lock',
  'bun.lockb',
  'tsconfig.json',
  'CHANGELOG.md',
  'docs/backlog.json',
  'docs/backlog.html',
  'docs/BACKLOG.md',
  'docs/INDEX.md',
  'docs/CREDITS_CHEATSHEET.md',
  'docs/PLANNING_GUIDE.md',
  'docs/BACKLOG_GUIDE.md',
  'docs/BRICK_ARCHITECTURE_GUIDE.md',
  'docs/USER_GUIDE.md',
  'docs/user-guide/01-installation-and-setup.md',
  'docs/user-guide/02-project-management-infrastructure.md',
  'docs/user-guide/03-ai-workflows-and-notebooklm.md'
]);

const EXCLUDED_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', '.next', '.expo', 'coverage',
  'memory-backups', 'memory-bank', '.agents', '.venv', 'venv', 'target', '__pycache__',
  'planning', 'templates'
]);

export function slugifyProject(name) {
  return String(name || 'project')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'project';
}

export function sha256File(absPath) {
  const buf = fsSync.readFileSync(absPath);
  return crypto.createHash('sha256').update(buf).digest('hex');
}

export function detectNlmBinary() {
  const candidates = [
    path.join(os.homedir(), '.local', 'bin', 'nlm'),
    '/opt/homebrew/bin/nlm',
    '/usr/local/bin/nlm'
  ];
  for (const c of candidates) {
    if (fsSync.existsSync(c)) return c;
  }
  return null;
}

export function detectDefaultNlmProfile() {
  try {
    const profDir = path.join(os.homedir(), '.notebooklm-mcp-cli', 'profiles');
    if (fsSync.existsSync(profDir)) {
      const entries = fsSync.readdirSync(profDir, { withFileTypes: true }).filter((d) => d.isDirectory());
      if (entries.length > 0) return entries[0].name;
    }
  } catch {}
  return 'default';
}

export function getConfigPath(rootDir) {
  return path.join(rootDir, '.agents', 'notebooklm.json');
}

export function loadConfig(rootDir) {
  const cfgPath = getConfigPath(rootDir);
  const projectSlug = slugifyProject(path.basename(path.resolve(rootDir)));
  const defaults = {
    version: '1.0.0',
    project: projectSlug,
    preferredProfile: detectDefaultNlmProfile(),
    enabledStrategies: [...ALL_STRATEGIES],
    notebooks: [],
    ingestedSources: {},
    dismissedSuggestions: []
  };
  if (!fsSync.existsSync(cfgPath)) return defaults;
  try {
    const parsed = JSON.parse(fsSync.readFileSync(cfgPath, 'utf8'));
    return {
      ...defaults,
      ...parsed,
      enabledStrategies: Array.isArray(parsed.enabledStrategies)
        ? parsed.enabledStrategies.map((s) => String(s).toUpperCase()).filter((s) => ALL_STRATEGIES.includes(s))
        : defaults.enabledStrategies,
      notebooks: Array.isArray(parsed.notebooks) ? parsed.notebooks : [],
      ingestedSources: parsed.ingestedSources && typeof parsed.ingestedSources === 'object' ? parsed.ingestedSources : {},
      dismissedSuggestions: Array.isArray(parsed.dismissedSuggestions) ? parsed.dismissedSuggestions : []
    };
  } catch {
    return defaults;
  }
}

export function saveConfig(rootDir, config) {
  const cfgPath = getConfigPath(rootDir);
  fsSync.mkdirSync(path.dirname(cfgPath), { recursive: true });
  fsSync.writeFileSync(cfgPath, JSON.stringify(config, null, 2) + '\n', 'utf8');
  return cfgPath;
}

export function syncNotebookLmRule(rootDir, config) {
  const rulePath = path.join(rootDir, '.agents', 'rules', 'memory-notebooklm.md');
  const s2Enabled = config.enabledStrategies.includes('S2');
  const notebooks = Array.isArray(config.notebooks) ? config.notebooks : [];

  if (!s2Enabled || notebooks.length === 0) {
    return null;
  }

  const lines = [
    '---',
    'trigger: model_decision',
    'description: "Apply whenever needing deep specification details, design or brand playbooks, external API contracts, research dossiers, or ADR history indexed in this project\'s bound NotebookLM notebooks."',
    '---',
    `# Tier 4: Grounded NotebookLM Corpus (${config.project})`,
    '',
    'This project offloads heavy reference specifications (`> 150` lines / `> 12 KB`), PDFs, and research dossiers to **NotebookLM** (`S2` Zero-Bloat Grounding) so coding turns avoid re-serializing massive raw docs.',
    '',
    '## Bound Project Notebooks',
    ...notebooks.map((nb) => {
      const tagsStr = Array.isArray(nb.tags) && nb.tags.length > 0 ? ` · tags: \`${nb.tags.join(',')}\`` : '';
      return `- **\`${nb.alias}\`** (\`${nb.role || 'architecture'}\` · ID: \`${nb.notebookId}\`${tagsStr}): ${nb.title || nb.alias}`;
    }),
    '',
    '## Usage Directives',
    '- Prefer `call_mcp_tool("notebooklm", "notebook_query", { notebook_id, query })` over reading full heavy reference specs into active context.',
    '- For cross-project architectural patterns, query via `cross_notebook_query` with `tags: "fleet,architecture"`.',
    '- Run `node scripts/notebooklm-advisor.mjs suggest` to check for stale SHA-256 local sources or new ingestion candidates (never upload without user confirmation).'
  ];

  const ingestedEntries = Object.entries(config.ingestedSources || {});
  if (ingestedEntries.length > 0) {
    lines.push('', '## Indexed Sources');
    for (const [srcKey, meta] of ingestedEntries.slice(0, 30)) {
      lines.push(`- \`${srcKey}\` → notebook \`${meta.notebookAlias || 'default'}\` (${meta.sourceType || 'file'})`);
    }
  }

  fsSync.mkdirSync(path.dirname(rulePath), { recursive: true });
  fsSync.writeFileSync(rulePath, lines.join('\n') + '\n', 'utf8');
  return rulePath;
}

function classifyRole(relPath) {
  const lower = relPath.toLowerCase();
  if (/(design|brand|ux|ui|playbook|style|figma|stitch)/.test(lower)) return 'design';
  if (/(research|competitor|market|paper|substack|youtube)/.test(lower)) return 'research';
  return 'architecture';
}

function classifyUrlType(url) {
  const lower = url.toLowerCase();
  if (/docs\.google\.com|drive\.google\.com/.test(lower)) return 'drive';
  if (/youtube\.com|youtu\.be/.test(lower)) return 'youtube';
  if (/substack\.com/.test(lower)) return 'substack';
  return 'url';
}

function walkDocsDir(dirAbs, rootDir, results, maxDepth = 4, depth = 0) {
  if (depth > maxDepth || !fsSync.existsSync(dirAbs)) return;
  let entries = [];
  try {
    entries = fsSync.readdirSync(dirAbs, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dirAbs, entry.name);
    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.has(entry.name)) continue;
      walkDocsDir(full, rootDir, results, maxDepth, depth + 1);
    } else if (entry.isFile()) {
      const rel = path.relative(rootDir, full).replace(/\\/g, '/');
      results.push({ rel, full });
    }
  }
}

export function scanWorkspaceNotebookOpportunities(rootDir, opts = {}) {
  const resolvedRoot = path.resolve(rootDir);
  const config = loadConfig(resolvedRoot);
  const slug = config.project || slugifyProject(path.basename(resolvedRoot));
  const dismissed = new Set(config.dismissedSuggestions || []);
  const ingested = config.ingestedSources || {};
  const ticketFilter = opts.ticket ? String(opts.ticket).toUpperCase() : null;

  const suggestions = [];
  let seq = 1;
  const nextId = (prefix) => `${prefix}-${seq++}`;

  // Collect candidate files from repo root (depth 1) + docs/ (recursive)
  const candidates = [];
  try {
    for (const entry of fsSync.readdirSync(resolvedRoot, { withFileTypes: true })) {
      if (!entry.isFile() || entry.name.startsWith('.')) continue;
      const full = path.join(resolvedRoot, entry.name);
      candidates.push({ rel: entry.name, full });
    }
  } catch {}
  walkDocsDir(path.join(resolvedRoot, 'docs'), resolvedRoot, candidates, 4, 0);

  const rolesNeeded = new Set();

  // Detector 1 & 2: heavy_markdown_spec & binary_media_asset
  for (const { rel, full } of candidates) {
    if (EXCLUDED_FILES.has(rel) || dismissed.has(rel) || ingested[rel]) continue;
    if (rel.startsWith('docs/planning/')) continue;
    if (ticketFilter && rel.startsWith('docs/attachments/') && !rel.toUpperCase().includes(`/${ticketFilter}/`)) {
      continue;
    }

    const ext = path.extname(rel).toLowerCase();
    let st;
    try {
      st = fsSync.statSync(full);
    } catch {
      continue;
    }
    if (!st.isFile() || st.size === 0) continue;

    if (SUPPORTED_TEXT_EXTS.has(ext)) {
      let lineCount = 0;
      try {
        const text = fsSync.readFileSync(full, 'utf8');
        lineCount = text.split(/\r?\n/).length;
      } catch {
        continue;
      }
      if (lineCount > HEAVY_LINE_THRESHOLD || st.size > HEAVY_BYTE_THRESHOLD) {
        const role = classifyRole(rel);
        rolesNeeded.add(role);
        const estTokens = Math.max(1, Math.round(st.size / 4));
        suggestions.push({
          id: nextId('SRC'),
          detector: 'heavy_markdown_spec',
          action: 'ingest_source',
          priority: st.size > 24 * 1024 || lineCount > 300 ? 'high' : 'medium',
          role,
          targetNotebookAlias: `${slug}-${role}`,
          sourceType: 'file',
          key: rel,
          path: rel,
          bytes: st.size,
          lines: lineCount,
          estTokensSavedPerTurn: estTokens,
          reason: `Heavy spec (${lineCount} lines, ${(st.size / 1024).toFixed(1)} KB) — offloading via S2 saves ~${estTokens.toLocaleString()} tokens/turn.`
        });
      }
    } else if (SUPPORTED_BINARY_EXTS.has(ext)) {
      const role = classifyRole(rel);
      rolesNeeded.add(role);
      suggestions.push({
        id: nextId('BIN'),
        detector: 'binary_media_asset',
        action: 'ingest_source',
        priority: rel.startsWith('docs/attachments/') ? 'high' : 'medium',
        role,
        targetNotebookAlias: `${slug}-${role}`,
        sourceType: 'file',
        key: rel,
        path: rel,
        bytes: st.size,
        estTokensSavedPerTurn: Math.max(500, Math.round(st.size / 8)),
        reason: `Rich media/binary asset (${ext}, ${(st.size / 1024).toFixed(1)} KB) supported natively by NotebookLM source_add.`
      });
    }
  }

  // Detector 3: backlog_external_urls
  const backlogPath = path.join(resolvedRoot, 'docs', 'backlog.json');
  if (fsSync.existsSync(backlogPath)) {
    try {
      const bj = JSON.parse(fsSync.readFileSync(backlogPath, 'utf8'));
      const openStatuses = new Set(['todo', 'ready', 'in_progress', 'testing']);
      const seenUrls = new Set();
      const urlRe = /https?:\/\/[^\s<>"'`)\]]+/gi;
      for (const task of bj.tasks || []) {
        const tid = String(task.id || '').toUpperCase();
        if (ticketFilter && tid !== ticketFilter) continue;
        if (!ticketFilter && !openStatuses.has(String(task.status || '').toLowerCase())) continue;
        const blob = `${task.title || ''}\n${task.description || ''}\n${task.spec || ''}\n${(task.acceptanceCriteria || []).join('\n')}`;
        let m;
        while ((m = urlRe.exec(blob)) !== null) {
          const cleanUrl = m[0].replace(/[.,;:!?]+$/, '');
          if (/^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)/i.test(cleanUrl)) continue;
          if (seenUrls.has(cleanUrl) || dismissed.has(cleanUrl) || ingested[cleanUrl]) continue;
          seenUrls.add(cleanUrl);
          const urlType = classifyUrlType(cleanUrl);
          const role = ticketFilter ? 'research' : 'architecture';
          rolesNeeded.add(role);
          suggestions.push({
            id: nextId('URL'),
            detector: 'backlog_external_urls',
            action: 'ingest_source',
            priority: ticketFilter ? 'high' : 'medium',
            role,
            ticketId: tid,
            targetNotebookAlias: ticketFilter ? `${slug}-research-${ticketFilter.toLowerCase()}` : `${slug}-${role}`,
            sourceType: urlType === 'drive' ? 'drive' : 'url',
            urlType,
            key: cleanUrl,
            url: cleanUrl,
            estTokensSavedPerTurn: 1200,
            reason: `External ${urlType} reference in open ticket [${tid}] not yet indexed in NotebookLM.`
          });
        }
      }
    } catch {}
  }

  // Detector 4: stale_ingested_source (SHA-256 drift)
  for (const [srcKey, meta] of Object.entries(ingested)) {
    if (dismissed.has(`stale:${srcKey}`)) continue;
    if (meta && meta.sourceType && meta.sourceType !== 'file') continue;
    const abs = path.join(resolvedRoot, srcKey);
    if (!fsSync.existsSync(abs)) continue;
    try {
      const currentSha = sha256File(abs);
      if (meta.sha256 && currentSha !== meta.sha256) {
        const st = fsSync.statSync(abs);
        suggestions.push({
          id: nextId('STALE'),
          detector: 'stale_ingested_source',
          action: 'refresh_source',
          priority: 'high',
          role: classifyRole(srcKey),
          targetNotebookAlias: meta.notebookAlias || `${slug}-architecture`,
          sourceType: 'file',
          key: srcKey,
          path: srcKey,
          previousSha256: meta.sha256,
          currentSha256: currentSha,
          bytes: st.size,
          estTokensSavedPerTurn: Math.max(1, Math.round(st.size / 4)),
          reason: `Local file modified since last ingestion (SHA-256 drifted) — refresh source to prevent stale NotebookLM answers.`
        });
      }
    } catch {}
  }

  // Detector 5: notebook_cluster_bootstrap
  const boundRoles = new Set((config.notebooks || []).map((n) => n.role || 'architecture'));
  const boundAliases = new Set((config.notebooks || []).map((n) => n.alias));
  for (const role of rolesNeeded) {
    const alias = ticketFilter && role === 'research'
      ? `${slug}-research-${ticketFilter.toLowerCase()}`
      : `${slug}-${role}`;
    const dismissKey = `notebook:${alias}`;
    if (boundRoles.has(role) || boundAliases.has(alias) || dismissed.has(dismissKey)) continue;
    const roleTitle = role === 'design'
      ? `${slug} — Design, UX & Brand Playbooks`
      : role === 'research'
        ? `${slug} — Deep Research (${ticketFilter || 'Sprint'})`
        : `${slug} — Architecture, Specs & ADRs`;
    suggestions.unshift({
      id: nextId('NB'),
      detector: 'notebook_cluster_bootstrap',
      action: 'create_notebook',
      priority: 'high',
      role,
      alias,
      title: roleTitle,
      tags: ['fleet', slug, role],
      key: dismissKey,
      estTokensSavedPerTurn: 0,
      reason: `No '${role}' NotebookLM notebook bound yet — create '${alias}' with tags [fleet, ${slug}, ${role}].`
    });
  }

  const totalEstTokensSaved = suggestions.reduce((sum, s) => sum + (s.estTokensSavedPerTurn || 0), 0);

  return {
    project: slug,
    rootDir: resolvedRoot,
    configExists: fsSync.existsSync(getConfigPath(resolvedRoot)),
    preferredProfile: config.preferredProfile,
    enabledStrategies: config.enabledStrategies,
    boundNotebooks: config.notebooks,
    nlmBinary: detectNlmBinary(),
    suggestions,
    counts: {
      total: suggestions.length,
      notebooks: suggestions.filter((s) => s.action === 'create_notebook').length,
      sources: suggestions.filter((s) => s.action === 'ingest_source').length,
      stale: suggestions.filter((s) => s.action === 'refresh_source').length
    },
    totalEstTokensSavedPerTurn: totalEstTokensSaved
  };
}

function installNlmPipelines() {
  const pipeDir = path.join(os.homedir(), '.notebooklm-mcp-cli', 'pipelines');
  fsSync.mkdirSync(pipeDir, { recursive: true });
  const pipelines = {
    'agy-project-corpus.yaml': `name: agy-project-corpus
description: Ingest local architecture specs into a project NotebookLM notebook and generate a briefing doc.
steps:
  - action: source_add
    args:
      notebook_id: "{{notebook_id}}"
      source_type: file
      file_path: "{{file_path}}"
      wait: true
  - action: notebook_query
    args:
      notebook_id: "{{notebook_id}}"
      query: "Summarize key architectural invariants and breaking constraints from the newly added source."
`,
    'agy-ticket-research.yaml': `name: agy-ticket-research
description: Run Strategy S1 deep web/Drive research for a backlog ticket and import top sources.
steps:
  - action: research_start
    args:
      notebook_id: "{{notebook_id}}"
      query: "{{query}}"
      mode: deep
  - action: research_status
    args:
      notebook_id: "{{notebook_id}}"
      task_id: "{{task_id}}"
`,
    'agy-sprint-briefing.yaml': `name: agy-sprint-briefing
description: Generate Strategy S4 executive briefing report and architecture mind map from a bound notebook.
steps:
  - action: studio_create
    args:
      notebook_id: "{{notebook_id}}"
      artifact_type: report
      report_format: "Briefing Doc"
      confirm: true
  - action: studio_create
    args:
      notebook_id: "{{notebook_id}}"
      artifact_type: mind_map
      confirm: true
`
  };
  const written = [];
  for (const [fileName, content] of Object.entries(pipelines)) {
    const dest = path.join(pipeDir, fileName);
    fsSync.writeFileSync(dest, content, 'utf8');
    written.push(dest);
  }
  return written;
}

function printSuggestReport(report) {
  console.log(`\n📚 NotebookLM × Antigravity Proactive Advisor (${report.project})`);
  console.log(`   Strategies: [${report.enabledStrategies.join(', ')}] · Bound Notebooks: ${report.boundNotebooks.length} · Profile: ${report.preferredProfile}`);
  if (report.counts.total === 0) {
    console.log('   ✨ No new NotebookLM suggestions right now (all heavy specs & open ticket URLs are up to date).\n');
    return;
  }

  console.log(
    `   💡 ${report.counts.total} suggestion(s): ${report.counts.notebooks} notebook(s) to create · ${report.counts.sources} new source(s) · ${report.counts.stale} stale refresh(es) · Est. ~${report.totalEstTokensSavedPerTurn.toLocaleString()} tokens/turn saved\n`
  );

  const groups = [
    { title: '1. Suggested Notebooks to Create (Cluster Bootstrap)', items: report.suggestions.filter((s) => s.action === 'create_notebook') },
    { title: '2. Stale Sources to Re-Sync (SHA-256 Drift)', items: report.suggestions.filter((s) => s.action === 'refresh_source') },
    { title: '3. Suggested New Sources to Ingest', items: report.suggestions.filter((s) => s.action === 'ingest_source') }
  ];

  for (const g of groups) {
    if (g.items.length === 0) continue;
    console.log(`  ${g.title}:`);
    for (const item of g.items) {
      const target = item.alias || item.key;
      const badge = item.priority === 'high' ? '🔴' : '🟡';
      console.log(`   ${badge} [${item.id}] (${item.detector}) -> ${target}`);
      console.log(`      ${item.reason}`);
    }
    console.log('');
  }

  console.log('  🛡️  Zero Unapproved Uploads: Nothing was uploaded or created.');
  console.log('  👉 To apply approved items: `node scripts/notebooklm-advisor.mjs apply --id <ID>` (or `/notebooklm sync` in chat).');
  console.log('  👉 To mute a suggestion:    `node scripts/notebooklm-advisor.mjs dismiss "<key>"`\n');
}

function runCli(argv) {
  const rootDir = process.cwd();
  const args = argv.slice(2);
  const cmd = args[0] || 'status';

  const getFlag = (flag) => {
    const idx = args.indexOf(flag);
    return idx !== -1 && args[idx + 1] ? args[idx + 1] : null;
  };
  const hasFlag = (flag) => args.includes(flag);

  if (cmd === '--compact') {
    const config = loadConfig(rootDir);
    if (!config.enabledStrategies.includes('S5')) return;
    const report = scanWorkspaceNotebookOpportunities(rootDir);
    if (report.counts.total === 0) return;
    const parts = [];
    if (report.counts.notebooks > 0) parts.push(`${report.counts.notebooks} notebook(s)`);
    if (report.counts.sources > 0) parts.push(`${report.counts.sources} source(s)`);
    if (report.counts.stale > 0) parts.push(`${report.counts.stale} stale refresh(es)`);
    console.log(
      `📚 NotebookLM Suggestions (S5 · 0 tokens · read-only): ${parts.join(', ')} (~${report.totalEstTokensSavedPerTurn.toLocaleString()} tok/turn ROI) -> run \`npm run notebooklm:suggest\` or \`/notebooklm suggest\``
    );
    return;
  }

  if (cmd === 'status') {
    const config = loadConfig(rootDir);
    const report = scanWorkspaceNotebookOpportunities(rootDir);
    if (hasFlag('--json')) {
      console.log(JSON.stringify(report, null, 2));
      return;
    }
    console.log(`\n📚 NotebookLM × Antigravity Status (${report.project})`);
    console.log(`   Config:   ${report.configExists ? '.agents/notebooklm.json (active)' : 'defaults (not yet persisted)'}`);
    console.log(`   Profile:  ${report.preferredProfile} · nlm CLI: ${report.nlmBinary || 'not found (MCP fallback)'}`);
    console.log('   Strategies:');
    for (const sId of ALL_STRATEGIES) {
      const on = config.enabledStrategies.includes(sId);
      console.log(`     ${on ? '✅' : '⬜'} ${sId}: ${STRATEGY_META[sId].name}`);
    }
    console.log(`   Bound Notebooks (${report.boundNotebooks.length}): ${report.boundNotebooks.map((n) => `${n.alias} [${n.role}]`).join(', ') || 'none'}`);
    console.log(`   Pending S5 Suggestions: ${report.counts.total} (${report.counts.notebooks} notebooks, ${report.counts.sources} sources, ${report.counts.stale} stale)\n`);
    return;
  }

  if (cmd === 'suggest') {
    const ticket = getFlag('--ticket');
    const report = scanWorkspaceNotebookOpportunities(rootDir, { ticket });
    if (hasFlag('--json')) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      printSuggestReport(report);
    }
    return;
  }

  if (cmd === 'enable' || cmd === 'disable') {
    const rawList = args.slice(1).filter((a) => !a.startsWith('-')).join(',');
    const targets = rawList
      .split(/[,\s]+/)
      .map((s) => s.trim().toUpperCase())
      .filter((s) => ALL_STRATEGIES.includes(s));
    if (targets.length === 0) {
      console.error(`❌ Specify one or more strategies: ${ALL_STRATEGIES.join(', ')}`);
      process.exit(1);
    }
    const config = loadConfig(rootDir);
    const set = new Set(config.enabledStrategies);
    for (const t of targets) {
      if (cmd === 'enable') set.add(t);
      else set.delete(t);
    }
    config.enabledStrategies = ALL_STRATEGIES.filter((s) => set.has(s));
    saveConfig(rootDir, config);
    if (config.enabledStrategies.includes('S2') && config.notebooks.length > 0) {
      syncNotebookLmRule(rootDir, config);
    }
    console.log(`✅ Updated .agents/notebooklm.json — enabledStrategies: [${config.enabledStrategies.join(', ')}]`);
    return;
  }

  if (cmd === 'bind') {
    const alias = args[1];
    const notebookId = args[2];
    if (!alias || !notebookId || alias.startsWith('-') || notebookId.startsWith('-')) {
      console.error('❌ Usage: node scripts/notebooklm-advisor.mjs bind <alias> <notebookId> [--role architecture|design|research] [--title "..."]');
      process.exit(1);
    }
    const role = getFlag('--role') || 'architecture';
    const title = getFlag('--title') || `${alias} (${role})`;
    const config = loadConfig(rootDir);
    const idx = config.notebooks.findIndex((n) => n.alias === alias || n.notebookId === notebookId);
    const entry = {
      alias,
      notebookId,
      title,
      role,
      tags: ['fleet', config.project, role]
    };
    if (idx >= 0) config.notebooks[idx] = entry;
    else config.notebooks.push(entry);
    saveConfig(rootDir, config);
    const rulePath = syncNotebookLmRule(rootDir, config);
    console.log(`✅ Bound NotebookLM notebook '${alias}' (${notebookId}, role: ${role}).`);
    if (rulePath) {
      console.log(`✅ Generated progressive-disclosure rule: .agents/rules/memory-notebooklm.md (trigger: model_decision)`);
    }
    return;
  }

  if (cmd === 'record-source') {
    const srcKey = args[1];
    const notebookAlias = args[2];
    if (!srcKey || !notebookAlias) {
      console.error('❌ Usage: node scripts/notebooklm-advisor.mjs record-source <pathOrUrl> <notebookAlias> [--source-id <id>] [--type file|url|drive]');
      process.exit(1);
    }
    const sourceId = getFlag('--source-id') || '';
    const sourceType = getFlag('--type') || (/^https?:\/\//i.test(srcKey) ? 'url' : 'file');
    const config = loadConfig(rootDir);
    const abs = path.join(rootDir, srcKey);
    let sha256 = null;
    let bytes = 0;
    if (sourceType === 'file' && fsSync.existsSync(abs)) {
      sha256 = sha256File(abs);
      bytes = fsSync.statSync(abs).size;
    }
    config.ingestedSources[srcKey] = {
      notebookAlias,
      sourceId,
      sourceType,
      sha256,
      bytes,
      ingestedAt: new Date().toISOString()
    };
    saveConfig(rootDir, config);
    syncNotebookLmRule(rootDir, config);
    console.log(`✅ Recorded ingested source '${srcKey}' -> notebook '${notebookAlias}'${sha256 ? ` (sha256: ${sha256.slice(0, 12)}…)` : ''}`);
    return;
  }

  if (cmd === 'dismiss') {
    const key = args[1];
    if (!key) {
      console.error('❌ Usage: node scripts/notebooklm-advisor.mjs dismiss "<path-or-url-or-notebook:alias>"');
      process.exit(1);
    }
    const config = loadConfig(rootDir);
    if (!config.dismissedSuggestions.includes(key)) {
      config.dismissedSuggestions.push(key);
    }
    saveConfig(rootDir, config);
    console.log(`✅ Dismissed NotebookLM suggestion: ${key}`);
    return;
  }

  if (cmd === 'pipelines') {
    if (hasFlag('--install')) {
      const files = installNlmPipelines();
      console.log(`✅ Installed ${files.length} Antigravity NotebookLM pipelines:`);
      for (const f of files) console.log(`   - ${f}`);
      return;
    }
    console.log('Usage: node scripts/notebooklm-advisor.mjs pipelines --install');
    return;
  }

  if (cmd === 'apply') {
    const targetId = getFlag('--id');
    const applyAll = hasFlag('--all');
    const dryRun = hasFlag('--dry-run');
    if (!targetId && !applyAll) {
      console.error('❌ Explicit confirmation required: pass `--id <SUGGESTION_ID>` or `--all` (add `--dry-run` to preview MCP/nlm actions).');
      process.exit(1);
    }
    const report = scanWorkspaceNotebookOpportunities(rootDir);
    const selected = applyAll
      ? report.suggestions
      : report.suggestions.filter((s) => s.id.toUpperCase() === targetId.toUpperCase());
    if (selected.length === 0) {
      console.log('ℹ️ No matching suggestions found to apply.');
      return;
    }
    const nlmBin = report.nlmBinary;
    const config = loadConfig(rootDir);

    for (const item of selected) {
      if (item.action === 'create_notebook') {
        if (dryRun || !nlmBin) {
          console.log(`[PLAN] notebook_create(title="${item.title}") -> alias="${item.alias}", tags="${item.tags.join(',')}"`);
          continue;
        }
        try {
          const out = execFileSync(nlmBin, ['notebook', 'create', item.title, '--json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
          const parsed = JSON.parse(out);
          const nbId = parsed.id || parsed.notebook_id || '';
          if (nbId) {
            try { execFileSync(nlmBin, ['alias', 'set', item.alias, nbId, '--type', 'notebook'], { stdio: 'pipe' }); } catch {}
            try { execFileSync(nlmBin, ['tag', 'add', nbId, '--tags', item.tags.join(',')], { stdio: 'pipe' }); } catch {}
            config.notebooks.push({ alias: item.alias, notebookId: nbId, title: item.title, role: item.role, tags: item.tags });
            console.log(`✅ Created & bound NotebookLM notebook '${item.alias}' (${nbId})`);
          }
        } catch (err) {
          console.warn(`⚠️ nlm notebook create failed for '${item.alias}': ${err.message}`);
        }
      } else if (item.action === 'ingest_source' || item.action === 'refresh_source') {
        const nb = config.notebooks.find((n) => n.alias === item.targetNotebookAlias) || config.notebooks[0];
        if (dryRun || !nlmBin || !nb) {
          console.log(`[PLAN] source_add(notebook="${nb?.alias || item.targetNotebookAlias}", type="${item.sourceType}", target="${item.key}")`);
          continue;
        }
        try {
          const nlmArgs = item.sourceType === 'file'
            ? ['source', 'add', nb.notebookId, '--file', path.join(rootDir, item.path), '--wait']
            : ['source', 'add', nb.notebookId, '--url', item.url, '--wait'];
          execFileSync(nlmBin, nlmArgs, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
          const abs = item.sourceType === 'file' ? path.join(rootDir, item.path) : null;
          config.ingestedSources[item.key] = {
            notebookAlias: nb.alias,
            sourceId: '',
            sourceType: item.sourceType,
            sha256: abs && fsSync.existsSync(abs) ? sha256File(abs) : null,
            bytes: item.bytes || 0,
            ingestedAt: new Date().toISOString()
          };
          console.log(`✅ Ingested '${item.key}' into NotebookLM '${nb.alias}'`);
        } catch (err) {
          console.warn(`⚠️ nlm source add failed for '${item.key}': ${err.message}`);
        }
      }
    }

    if (!dryRun) {
      saveConfig(rootDir, config);
      syncNotebookLmRule(rootDir, config);
    }
    return;
  }

  console.log(`
📚 Antigravity Memory Bank — NotebookLM Advisor (FEAT-160)

Usage:
  node scripts/notebooklm-advisor.mjs status [--json]
  node scripts/notebooklm-advisor.mjs suggest [--ticket <ID>] [--json]
  node scripts/notebooklm-advisor.mjs --compact
  node scripts/notebooklm-advisor.mjs enable <S1,S2,...>
  node scripts/notebooklm-advisor.mjs disable <S1,S2,...>
  node scripts/notebooklm-advisor.mjs bind <alias> <notebookId> [--role architecture|design|research] [--title "..."]
  node scripts/notebooklm-advisor.mjs record-source <pathOrUrl> <notebookAlias> [--source-id <id>] [--type file|url|drive]
  node scripts/notebooklm-advisor.mjs dismiss "<key>"
  node scripts/notebooklm-advisor.mjs apply --id <SUGGESTION_ID> | --all [--dry-run]
  node scripts/notebooklm-advisor.mjs pipelines --install
`);
}

const isMain = (() => {
  if (!process.argv[1]) return false;
  try {
    return fsSync.realpathSync(process.argv[1]) === fsSync.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
  }
})();
if (isMain) {
  runCli(process.argv);
}
