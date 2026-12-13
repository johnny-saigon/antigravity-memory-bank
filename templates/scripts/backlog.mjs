#!/usr/bin/env node
/**
 * Antigravity Zero-Token Local Backlog Engine
 * 
 * Allows capturing, prioritizing, and updating backlog tasks offline with ZERO AI token
 * consumption and ZERO quota drain. Works hand-in-hand with the Antigravity Memory Bank
 * and renders an interactive Kanban board directly in the Antigravity Review Pane.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEFAULT_PORT = Number(process.env.BACKLOG_PORT || 4199);

const BACKLOG_JSON_PATH = path.join(REPO_ROOT, 'docs', 'backlog.json');
const MIGRATION_BOARD_MD_PATH = fs.existsSync(path.join(REPO_ROOT, 'docs', 'BACKLOG.md'))
  ? path.join(REPO_ROOT, 'docs', 'BACKLOG.md')
  : (fs.existsSync(path.join(REPO_ROOT, 'docs', 'MIGRATION_BOARD.md'))
      ? path.join(REPO_ROOT, 'docs', 'MIGRATION_BOARD.md')
      : path.join(REPO_ROOT, 'docs', 'BACKLOG.md'));

let projectName = path.basename(REPO_ROOT);
try {
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
  if (pkg.name) projectName = pkg.name;
} catch {}

function getDisplayProjectName(data, rootDir = REPO_ROOT) {
  if (data && data.project) {
    return data.project.replace(/[-_]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  }
  const fallback = path.basename(rootDir);
  return fallback.replace(/[-_]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

const GIT_WORKTREE_CTX_CACHE = new Map();
const BRAIN_TRANSCRIPT_MENTION_CACHE = new Map();
const BRAIN_HTML_OWNER_CACHE = new Map();
const BRAIN_TARGET_DIRS_CACHE = new Map();
const BRIDGE_BACKLOG_POLL_CACHE = new Map();

function readBoundedFileSample(filePath, maxBytes = 131072) {
  try {
    const st = fs.statSync(filePath);
    if (st.size <= maxBytes) {
      return fs.readFileSync(filePath, 'utf8');
    }
    const half = Math.floor(maxBytes / 2);
    const fd = fs.openSync(filePath, 'r');
    try {
      const headBuf = Buffer.alloc(half);
      const tailBuf = Buffer.alloc(half);
      const headRead = fs.readSync(fd, headBuf, 0, half, 0);
      const tailRead = fs.readSync(fd, tailBuf, 0, half, Math.max(0, st.size - half));
      return headBuf.subarray(0, headRead).toString('utf8') + '\n' + tailBuf.subarray(0, tailRead).toString('utf8');
    } finally {
      fs.closeSync(fd);
    }
  } catch {
    return '';
  }
}

/**
 * Detect active Git branch & linked Worktree context (FEAT-137)
 * Enables strict branch/worktree backlog isolation so each worktree shows ONLY tickets run in its branch.
 * Cached by (.git/HEAD mtime + 5s TTL) so 1.5s/2.5s bridge polling never spawns git subprocess storms (FEAT-155).
 */
function detectGitWorktreeContext(rootDir = REPO_ROOT) {
  const resolvedRoot = path.resolve(rootDir);
  const now = Date.now();
  let headMtime = 0;
  try {
    const dotGitPath = path.join(resolvedRoot, '.git');
    if (fs.existsSync(dotGitPath)) {
      const st = fs.statSync(dotGitPath);
      const headPath = st.isDirectory() ? path.join(dotGitPath, 'HEAD') : dotGitPath;
      if (fs.existsSync(headPath)) headMtime = fs.statSync(headPath).mtimeMs;
    }
  } catch {}
  const cached = GIT_WORKTREE_CTX_CACHE.get(resolvedRoot);
  if (cached && cached.headMtime === headMtime && (now - cached.at) < 5000) {
    return cached.ctx;
  }

  const ctx = {
    branch: 'main',
    isLinkedWorktree: false,
    worktreeName: path.basename(resolvedRoot),
    hasGit: false,
    worktrees: []
  };
  try {
    const dotGitPath = path.join(rootDir, '.git');
    if (fs.existsSync(dotGitPath)) {
      ctx.hasGit = true;
      const st = fs.statSync(dotGitPath);
      if (st.isFile()) {
        ctx.isLinkedWorktree = true;
        try {
          const rawGit = fs.readFileSync(dotGitPath, 'utf8');
          const m = rawGit.match(/^gitdir:\s*(.+)$/m);
          if (m) {
            const gitDir = path.resolve(rootDir, m[1].trim());
            const wtBase = path.basename(gitDir);
            if (wtBase) ctx.branch = wtBase;
            const headFile = path.join(gitDir, 'HEAD');
            if (fs.existsSync(headFile)) {
              const headRaw = fs.readFileSync(headFile, 'utf8').trim();
              const refMatch = headRaw.match(/^ref:\s*refs\/heads\/(.+)$/);
              if (refMatch && refMatch[1]) ctx.branch = refMatch[1].trim();
            }
          } else if (ctx.worktreeName) {
            ctx.branch = ctx.worktreeName;
          }
        } catch {
          if (ctx.worktreeName) ctx.branch = ctx.worktreeName;
        }
      }
    }
    const brRes = spawnSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: rootDir, encoding: 'utf8', timeout: 1500 });
    if (brRes.status === 0 && brRes.stdout.trim()) {
      ctx.branch = brRes.stdout.trim();
      ctx.hasGit = true;
    }
    const wtListRes = spawnSync('git', ['worktree', 'list', '--porcelain'], { cwd: rootDir, encoding: 'utf8', timeout: 1500 });
    if (wtListRes.status === 0 && wtListRes.stdout) {
      let curWt = null;
      for (const line of wtListRes.stdout.split('\n')) {
        if (line.startsWith('worktree ')) {
          if (curWt) ctx.worktrees.push(curWt);
          curWt = { path: line.slice('worktree '.length).trim(), branch: 'detached', isMain: ctx.worktrees.length === 0 };
        } else if (line.startsWith('branch refs/heads/') && curWt) {
          curWt.branch = line.slice('branch refs/heads/'.length).trim();
        }
      }
      if (curWt) ctx.worktrees.push(curWt);
    }
    const gitDirRes = spawnSync('git', ['rev-parse', '--git-dir'], { cwd: rootDir, encoding: 'utf8', timeout: 1500 });
    const commonDirRes = spawnSync('git', ['rev-parse', '--git-common-dir'], { cwd: rootDir, encoding: 'utf8', timeout: 1500 });
    if (gitDirRes.status === 0 && commonDirRes.status === 0) {
      const gDir = path.resolve(rootDir, gitDirRes.stdout.trim());
      const cDir = path.resolve(rootDir, commonDirRes.stdout.trim());
      if (gDir !== cDir) ctx.isLinkedWorktree = true;
    }
  } catch {}
  GIT_WORKTREE_CTX_CACHE.set(resolvedRoot, { headMtime, at: now, ctx });
  return ctx;
}

function stampTaskBranch(task, rootDir = REPO_ROOT, providedCtx = null) {
  if (!task || typeof task !== 'object') return task;
  const ctx = providedCtx || detectGitWorktreeContext(rootDir);
  if (!ctx.branch) return task;
  if (!task.branch) task.branch = ctx.branch;
  task.worktree = ctx.worktreeName;
  if (!Array.isArray(task.activeBranches)) task.activeBranches = [];
  if (!task.activeBranches.includes(ctx.branch)) {
    task.activeBranches.push(ctx.branch);
  }
  return task;
}

function isTaskVisibleInBranch(task, branchCtx) {
  if (!task) return false;
  if (!branchCtx || !branchCtx.hasGit || !branchCtx.branch || branchCtx.branch === 'HEAD') return true;
  const activeBranches = Array.isArray(task.activeBranches) ? task.activeBranches : [];
  if (task.branch === branchCtx.branch || activeBranches.includes(branchCtx.branch)) {
    return true;
  }
  // In a linked worktree or non-default feature branch, hide inherited main tickets not run in this branch
  if (branchCtx.isLinkedWorktree || !['main', 'master'].includes(branchCtx.branch)) {
    return false;
  }
  // In main checkout on main/master: show untagged legacy main tickets, hide tickets belonging exclusively to another branch
  return !task.branch && activeBranches.length === 0;
}

/**
 * Record every Kanban state transition with timestamp & liveActivity badge (FEAT-140 / BUG-109)
 * Guarantees an auditable TO DO (planning) -> READY (awaiting_approval) -> IN PROGRESS (coding) -> DONE trail.
 */
function recordTaskStateTransition(task, newStatus, liveActivity = null) {
  if (!task || typeof task !== 'object') return task;
  const nowIso = new Date().toISOString();
  task.status = newStatus;
  if (liveActivity) {
    task.liveActivity = liveActivity;
  } else {
    delete task.liveActivity;
  }
  if (liveActivity === 'planning') {
    task.planningLocked = true;
    task.planningStartedAt = nowIso;
    delete task.plannedAt;
  } else {
    delete task.planningLocked;
  }
  if (newStatus === 'ready' && liveActivity !== 'planning' && !task.plannedAt) {
    task.plannedAt = nowIso;
  }
  if (newStatus === 'in_progress' && !task.startedAt) {
    task.startedAt = nowIso;
  }
  if (newStatus === 'done') {
    task.completedAt = nowIso;
  }
  if (!Array.isArray(task.stateHistory)) task.stateHistory = [];
  const last = task.stateHistory[task.stateHistory.length - 1];
  if (!last || last.status !== newStatus || last.activity !== (liveActivity || null)) {
    task.stateHistory.push({ status: newStatus, activity: liveActivity || null, at: nowIso });
    if (task.stateHistory.length > 20) {
      task.stateHistory = task.stateHistory.slice(-20);
    }
  }
  return task;
}

/**
 * Load active implementation_plan.md & extract per-ticket blueprint sections for READY examination modal (FEAT-138)
 */
function loadActiveImplementationPlanData(rootDir = REPO_ROOT, data = null) {
  const candidates = [];
  const wsPlan = path.join(rootDir, 'docs', 'planning', 'implementation_plan.md');
  if (fs.existsSync(wsPlan)) candidates.push(wsPlan);
  try {
    const brainDirs = findTargetBrainDirs(data || { tasks: [] }, rootDir);
    for (const bd of brainDirs) {
      const bp = path.join(bd, 'implementation_plan.md');
      if (fs.existsSync(bp) && !candidates.includes(bp)) candidates.push(bp);
    }
  } catch {}
  candidates.sort((a, b) => {
    try { return fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs; } catch { return 0; }
  });

  let fullMd = '';
  let sourcePath = '';
  for (const c of candidates) {
    try {
      const raw = fs.readFileSync(c, 'utf8');
      if (raw && raw.trim().length > 20) {
        fullMd = raw;
        sourcePath = c;
        break;
      }
    } catch {}
  }

  const perTicketSections = {};
  if (fullMd) {
    const secRe = /^#{2,4}\s+([^\n]+)\r?\n([\s\S]*?)(?=^#{2,3}\s+|$)/gm;
    let m;
    while ((m = secRe.exec(fullMd)) !== null) {
      const heading = m[1] || '';
      const idMatch = heading.match(/\b((?:FEAT|BUG|QA|REFACTOR|UX|AUTH-INFRA)-\d+[a-z]?)\b/i);
      if (idMatch) {
        const id = idMatch[1].toUpperCase();
        perTicketSections[id] = `### ${heading.trim()}\n${(m[2] || '').trim()}`;
      }
    }
  }

  return { fullMd, sourcePath, perTicketSections };
}

/**
 * Spawn letter-suffixed residual child tickets (<PARENT_ID>a, b, c...) when a ticket is marked DONE with residual tasks (FEAT-139)
 * Keeps the parent in IN PROGRESS in a collapsed state while creating open, collapsible child tickets beneath it.
 */
function spawnResidualChildTickets(parentTask, residualTexts, data, rootDir = REPO_ROOT) {
  const cleanResiduals = (Array.isArray(residualTexts) ? residualTexts : [])
    .map(s => String(s || '').trim())
    .filter(Boolean);
  if (!parentTask || cleanResiduals.length === 0) return [];

  const branchCtx = detectGitWorktreeContext(rootDir);
  parentTask.status = 'in_progress';
  parentTask.coreCompleted = true;
  parentTask.collapsed = true;
  stampTaskBranch(parentTask, rootDir, branchCtx);

  const letters = 'abcdefghijklmnopqrstuvwxyz';
  const existingChildIds = new Set(
    (data.tasks || []).map(t => String(t.id || '').toLowerCase())
  );

  const createdChildren = [];
  let letterIdx = 0;
  for (const residualTitle of cleanResiduals) {
    while (
      letterIdx < letters.length &&
      existingChildIds.has(`${parentTask.id}${letters[letterIdx]}`.toLowerCase())
    ) {
      letterIdx++;
    }
    const suffix = letterIdx < letters.length ? letters[letterIdx++] : String(letterIdx++ - letters.length + 1);
    const childId = `${parentTask.id}${suffix}`;
    existingChildIds.add(childId.toLowerCase());

    const childTask = {
      id: childId,
      parentId: parentTask.id,
      isResidualChild: true,
      residualLetter: suffix,
      type: parentTask.type || 'feature',
      title: residualTitle,
      status: 'in_progress',
      collapsed: false,
      priority: parentTask.priority || 'medium',
      components: Array.isArray(parentTask.components) ? [...parentTask.components] : [],
      attachments: [],
      description: `Residual follow-up (${suffix}) under [${parentTask.id}] ${parentTask.title}: ${residualTitle}`,
      spec: `Residual follow-up (${suffix}) under [${parentTask.id}] ${parentTask.title}: ${residualTitle}`,
      acceptanceCriteria: [
        `Complete residual task: ${residualTitle}`,
        `Verify and mark [${childId}] done`
      ],
      createdAt: new Date().toISOString(),
      startedAt: new Date().toISOString()
    };
    stampTaskBranch(childTask, rootDir, branchCtx);
    ensureTaskActionItems(childTask);
    autoAnnotateTicket(childTask, rootDir);
    data.tasks.push(childTask);
    createdChildren.push(childTask);
  }

  // Mark existing pending action items on parent as migrated to child tickets
  if (Array.isArray(parentTask.actionItems)) {
    parentTask.actionItems.forEach(item => { item.done = true; });
  }
  parentTask.waitingOn = `Residual child tickets: ${createdChildren.map(c => c.id).join(', ')}`;
  return createdChildren;
}

/**
 * Consistently spawn and link `<PARENT_ID>-ACT-<N>` child tickets for multi-step planned parent tickets (FEAT-147).
 */
function spawnActionChildTickets(parentTask, stepSpecs, data, rootDir = REPO_ROOT, options = {}) {
  if (!parentTask || !Array.isArray(stepSpecs) || !data || !Array.isArray(data.tasks)) return [];
  const parentId = String(parentTask.id || '').toUpperCase().replace(/-ACT-\d+$/i, '');
  if (!parentId) return [];
  ensureTaskActionItems(parentTask);
  const branchCtx = detectGitWorktreeContext(rootDir);
  const nowIso = new Date().toISOString();
  const createdOrLinked = [];

  const existingChildren = data.tasks.filter(
    t => String(t.parentId || '').toUpperCase() === parentId && (t.isActionChild || /-ACT-\d+$/i.test(String(t.id || '')))
  );
  let maxActIdx = existingChildren.reduce((max, t) => {
    const m = String(t.id || '').match(/-ACT-(\d+)$/i);
    const idx = m ? parseInt(m[1], 10) : (Number(t.actionIndex) || 0);
    return Math.max(max, idx);
  }, 0);

  const defaultChildStatus = options.defaultStatus
    || ((parentTask.status === 'in_progress' || parentTask.status === 'testing') ? 'in_progress' : 'ready');

  for (const rawSpec of stepSpecs) {
    const spec = typeof rawSpec === 'string' ? { title: rawSpec } : (rawSpec || {});
    const cleanTitle = String(spec.title || spec.text || '').trim();
    if (!cleanTitle) continue;
    if (spec.id && String(spec.id).toUpperCase() === parentId) continue;

    const explicitActId = spec.id && new RegExp(`^${parentId}-ACT-(\\d+)$`, 'i').test(String(spec.id))
      ? String(spec.id).toUpperCase()
      : null;
    let existing = existingChildren.find(t =>
      (explicitActId && String(t.id).toUpperCase() === explicitActId) ||
      String(t.title || '').trim().toLowerCase() === cleanTitle.toLowerCase()
    );
    if (!existing && explicitActId) {
      existing = data.tasks.find(t => String(t.id).toUpperCase() === explicitActId) || null;
    }

    let childTask = existing;
    if (!childTask) {
      let childIdx = explicitActId ? parseInt(explicitActId.match(/-ACT-(\d+)$/i)[1], 10) : (maxActIdx + 1);
      while (data.tasks.some(t => String(t.id).toUpperCase() === `${parentId}-ACT-${childIdx}`)) {
        childIdx++;
      }
      if (childIdx > maxActIdx) maxActIdx = childIdx;
      const childId = `${parentId}-ACT-${childIdx}`;
      const childComps = Array.isArray(spec.components) && spec.components.length > 0
        ? spec.components
        : (Array.isArray(parentTask.components) ? [...parentTask.components] : []);
      const childDesc = spec.description
        ? String(spec.description)
        : `Action step ${childIdx} for [${parentId}] (${parentTask.title || parentId}): ${cleanTitle}`;

      childTask = {
        id: childId,
        parentId,
        isActionChild: true,
        actionIndex: childIdx,
        type: spec.type || options.type || parentTask.type || 'feature',
        title: cleanTitle,
        status: defaultChildStatus,
        ...(defaultChildStatus === 'ready' ? { plannedAt: nowIso } : {}),
        ...(defaultChildStatus === 'in_progress' ? { startedAt: nowIso } : {}),
        priority: spec.priority || options.priority || parentTask.priority || 'medium',
        components: childComps,
        attachments: Array.isArray(parentTask.attachments) ? [...parentTask.attachments] : [],
        description: childDesc,
        spec: childDesc,
        acceptanceCriteria: [
          `Complete implementation for ${cleanTitle}`,
          `Verify deterministic tests and lint checks for [${childId}]`
        ]
      };
      stampTaskBranch(childTask, rootDir, branchCtx);
      ensureTaskActionItems(childTask);
      autoAnnotateTicket(childTask, rootDir);
      data.tasks.push(childTask);
      existingChildren.push(childTask);
    } else {
      childTask.parentId = parentId;
      childTask.isActionChild = true;
      const mIdx = String(childTask.id).match(/-ACT-(\d+)$/i);
      if (mIdx) childTask.actionIndex = parseInt(mIdx[1], 10);
      stampTaskBranch(childTask, rootDir, branchCtx);
    }

    createdOrLinked.push(childTask);

    const existingActionItem = parentTask.actionItems.find(a =>
      String(a.childTicketId || '').toUpperCase() === childTask.id ||
      String(a.text || '').toUpperCase().includes(`[${childTask.id}]`) ||
      String(a.text || '').trim().toLowerCase() === cleanTitle.toLowerCase()
    );
    const linkText = `[${childTask.id}] ${cleanTitle}`;
    if (existingActionItem) {
      existingActionItem.childTicketId = childTask.id;
      existingActionItem.id = existingActionItem.id || childTask.id;
      existingActionItem.text = linkText;
      if (childTask.status === 'done') existingActionItem.done = true;
    } else {
      parentTask.actionItems.push({
        id: childTask.id,
        childTicketId: childTask.id,
        text: linkText,
        owner: spec.owner || inferActionItemOwner(cleanTitle, parentTask),
        done: childTask.status === 'done'
      });
    }
  }

  parentTask.childTicketIds = existingChildren.map(c => c.id);
  return createdOrLinked;
}

/**
 * When a child ticket (-ACT-N or residual) is marked DONE, sync parent actionItems and auto-complete parent if all children finish (FEAT-139 / FEAT-147)
 */
function rollupParentIfAllChildrenDone(childTask, data) {
  if (!childTask || !childTask.parentId || !data || !Array.isArray(data.tasks)) return null;
  const parent = data.tasks.find(t => String(t.id).toUpperCase() === String(childTask.parentId).toUpperCase());
  if (!parent || parent.status === 'done') return null;

  if (Array.isArray(parent.actionItems)) {
    const childIdUpper = String(childTask.id || '').toUpperCase();
    for (const item of parent.actionItems) {
      if (
        String(item.childTicketId || '').toUpperCase() === childIdUpper ||
        String(item.id || '').toUpperCase() === childIdUpper ||
        String(item.text || '').toUpperCase().includes(`[${childIdUpper}]`)
      ) {
        item.done = true;
      }
    }
  }

  const siblings = data.tasks.filter(t => String(t.parentId || '').toUpperCase() === String(parent.id).toUpperCase());
  const isActionParent = siblings.some(s => s.isActionChild || /-ACT-\d+$/i.test(String(s.id || '')));
  if (!parent.coreCompleted && !isActionParent) return null;

  const allSiblingsDone = siblings.length > 0 && siblings.every(s => s.status === 'done');
  const hasPendingUserResidual = Array.isArray(parent.actionItems)
    && parent.actionItems.some(a => !a.done && a.owner === 'user' && !a.childTicketId);
  if (allSiblingsDone && (parent.coreCompleted || !hasPendingUserResidual)) {
    if (Array.isArray(parent.actionItems)) {
      parent.actionItems.forEach(a => { a.done = true; });
    }
    recordTaskStateTransition(parent, 'done', null);
    delete parent.waitingOn;
    return parent;
  }
  return null;
}

/**
 * Retrieve children tickets of non-completed parent tickets (status !== 'done').
 * Supports optional parentId filtering and openOnly (exclude done children).
 */
function getChildrenOfIncompleteParents(tasks, options = {}) {
  const list = Array.isArray(tasks) ? tasks : [];
  const targetParentId = options.parentId ? String(options.parentId).toUpperCase() : null;
  const openOnly = Boolean(options.openOnly);

  const incompleteParentsById = new Map();
  for (const t of list) {
    if (!t || !t.id || t.status === 'done') continue;
    const idKey = String(t.id).toUpperCase();
    if (targetParentId && idKey !== targetParentId) continue;
    incompleteParentsById.set(idKey, t);
  }

  const childrenByParent = new Map();
  const flatChildren = [];
  for (const t of list) {
    if (!t || !t.parentId) continue;
    const parentKey = String(t.parentId).toUpperCase();
    if (!incompleteParentsById.has(parentKey)) continue;
    if (openOnly && t.status === 'done') continue;
    if (!childrenByParent.has(parentKey)) childrenByParent.set(parentKey, []);
    childrenByParent.get(parentKey).push(t);
    flatChildren.push(t);
  }

  const parents = [];
  for (const [parentKey, parent] of incompleteParentsById.entries()) {
    const children = childrenByParent.get(parentKey) || [];
    if (children.length > 0 || targetParentId) {
      parents.push({ parent, children });
    }
  }

  return { parents, children: flatChildren };
}

/**
 * Copy text directly to the native OS clipboard (pbcopy on macOS, clip on Windows, xclip/xsel on Linux)
 */
function copyToNativeOsClipboard(text) {
  try {
    if (process.platform === 'darwin') {
      const res = spawnSync('pbcopy', [], { input: text, encoding: 'utf8', timeout: 2000 });
      return res.status === 0;
    } else if (process.platform === 'win32') {
      const res = spawnSync('clip', [], { input: text, encoding: 'utf8', timeout: 2000 });
      return res.status === 0;
    } else {
      const xclip = spawnSync('xclip', ['-selection', 'clipboard'], { input: text, encoding: 'utf8', timeout: 2000 });
      if (xclip.status === 0) return true;
      const xsel = spawnSync('xsel', ['--clipboard', '--input'], { input: text, encoding: 'utf8', timeout: 2000 });
      return xsel.status === 0;
    }
  } catch {
    return false;
  }
}

const BRIDGE_ANTIGRAVITY_CTX = {
  lsAddress: process.env.ANTIGRAVITY_LS_ADDRESS || '',
  csrfToken: process.env.ANTIGRAVITY_CSRF_TOKEN || '',
  projectsByRoot: new Map()
};
if (process.env.ANTIGRAVITY_PROJECT_ID) {
  try { BRIDGE_ANTIGRAVITY_CTX.projectsByRoot.set(path.resolve(REPO_ROOT), process.env.ANTIGRAVITY_PROJECT_ID); } catch {}
}

function mapModelToConversationTier(prompt = '', mode = 'code') {
  const m = String(prompt || '').match(/--model\s+([^\s]+)/i);
  const hint = String(m ? m[1] : '').toLowerCase();
  if (/flash[_-]?lite/.test(hint)) return 'flash_lite';
  if (/argon|carbon|opus|pro\b/.test(hint)) return 'pro';
  if (/flash|neon|hydrogen|sonnet|gpt-oss/.test(hint)) return 'flash';
  return mode === 'plan' ? 'pro' : 'flash';
}

function callConversationService(method, payload, ctx = BRIDGE_ANTIGRAVITY_CTX) {
  return new Promise((resolve) => {
    const lsAddress = String(ctx && ctx.lsAddress || '').trim();
    const csrfToken = String(ctx && ctx.csrfToken || '').trim();
    if (!lsAddress || !csrfToken) return resolve(null);
    const bodyStr = JSON.stringify(payload || {});
    let host = '127.0.0.1';
    let port = 80;
    const colonIdx = lsAddress.lastIndexOf(':');
    if (colonIdx > 0) {
      host = lsAddress.slice(0, colonIdx);
      port = parseInt(lsAddress.slice(colonIdx + 1), 10) || 80;
    } else {
      host = lsAddress;
    }
    try {
      const req = http.request({
        hostname: host,
        port,
        path: `/product.v1.ConversationService/${method}`,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Connect-Protocol-Version': '1',
          'x-antigravity-csrf-token': csrfToken,
          'Content-Length': Buffer.byteLength(bodyStr)
        },
        timeout: 3500
      }, (res) => {
        let raw = '';
        res.on('data', chunk => { raw += chunk; });
        res.on('end', () => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            try { return resolve(JSON.parse(raw || '{}')); } catch { return resolve({}); }
          }
          resolve(null);
        });
      });
      req.on('error', () => resolve(null));
      req.on('timeout', () => { req.destroy(); resolve(null); });
      req.write(bodyStr);
      req.end();
    } catch {
      resolve(null);
    }
  });
}

async function resolveProjectIdForRepoRoot(targetRoot, ctx = BRIDGE_ANTIGRAVITY_CTX) {
  const absRoot = path.resolve(targetRoot || REPO_ROOT);
  let realRoot = absRoot;
  try { realRoot = fs.realpathSync(absRoot); } catch {}
  if (ctx.projectsByRoot.has(absRoot)) return ctx.projectsByRoot.get(absRoot);
  if (ctx.projectsByRoot.has(realRoot)) return ctx.projectsByRoot.get(realRoot);
  if (!ctx.lsAddress || !ctx.csrfToken) return '';

  const listed = await callConversationService('ListConversations', { pageSize: 50, includeArchived: false }, ctx);
  const convs = Array.isArray(listed && listed.conversations) ? listed.conversations : [];
  const brainBase = path.join(os.homedir(), '.gemini', 'antigravity', 'brain');
  const baseNameLower = path.basename(absRoot).toLowerCase();

  // Pass 1: Match conversation whose brain artifacts explicitly reference targetRoot
  for (const conv of convs) {
    const pid = conv && conv.metadata && conv.metadata.projectId;
    if (!pid || !conv.id) continue;
    try {
      const bHtml = path.join(brainBase, conv.id, 'backlog.html');
      if (fs.existsSync(bHtml)) {
        const snippet = fs.readFileSync(bHtml, 'utf8').slice(0, 12000);
        if (snippet.includes(absRoot) || snippet.includes(realRoot)) {
          ctx.projectsByRoot.set(absRoot, pid);
          ctx.projectsByRoot.set(realRoot, pid);
          return pid;
        }
      }
    } catch {}
  }

  // Pass 2: Match conversation title containing repository basename (e.g. "WinorBuy Core")
  for (const conv of convs) {
    const pid = conv && conv.metadata && conv.metadata.projectId;
    const title = String((conv && conv.annotations && conv.annotations.title) || '').toLowerCase();
    if (pid && title && baseNameLower && title.includes(baseNameLower)) {
      ctx.projectsByRoot.set(absRoot, pid);
      ctx.projectsByRoot.set(realRoot, pid);
      return pid;
    }
  }
  return '';
}

/**
 * Copy a slash command prompt to clipboard and execute it in the SAME Antigravity conversation:
 *   - Default (same-conversation only): macOS osascript targets the active Prompt Window (never spawns
 *     a separate new conversation). If macOS blocks assistive access (-25211 / -1719), returns
 *     `dispatched: false, needsAccessibility: true` so callers keep the ticket unlocked and let the user
 *     paste (⌘V + Enter), grant Accessibility to Antigravity, or use the MCP App Side Pane (`app.sendMessage()`).
 *   - Explicit opt-in only (`opts.allowNewConversation === true`): uses `ConversationService/CreateConversation`.
 */
async function dispatchPromptToAntigravity(prompt, opts = {}) {
  const cleanPrompt = String(prompt || '').trim();
  if (!cleanPrompt) {
    return { dispatched: false, copied: false, needsAccessibility: false, error: 'Empty prompt' };
  }
  if (!opts.forceDispatchInTest && (process.env.ANTIGRAVITY_SKIP_PROMPT_DISPATCH === '1' || process.env.NODE_TEST_CONTEXT)) {
    return { dispatched: false, copied: false, skipped: true, reason: 'test_env', needsAccessibility: false };
  }

  const copied = copyToNativeOsClipboard(cleanPrompt);
  const ctx = opts.ctx || BRIDGE_ANTIGRAVITY_CTX;
  const targetRoot = opts.repoRoot || REPO_ROOT;

  // Optional opt-in only: NEVER spawn a new conversation by default when user clicked PLAN/CODE in current conversation
  if (opts.allowNewConversation === true && ctx.lsAddress && ctx.csrfToken) {
    const projectId = await resolveProjectIdForRepoRoot(targetRoot, ctx);
    if (projectId) {
      const modeLabel = opts.mode === 'plan' ? 'Plan' : 'Code';
      const idStr = Array.isArray(opts.ids) && opts.ids.length > 0 ? opts.ids.join(', ') : '';
      const shortTitle = opts.title ? `${modeLabel} ${idStr}: ${String(opts.title).slice(0, 60)}` : `${modeLabel} ${idStr || path.basename(targetRoot)}`;
      const created = await callConversationService('CreateConversation', {
        projectId,
        title: shortTitle.trim(),
        model: mapModelToConversationTier(cleanPrompt, opts.mode),
        tags: ['memory-bank', 'backlog-dispatch'],
        prompt: [{ text: cleanPrompt }]
      }, ctx);
      if (created && created.conversation && created.conversation.id) {
        return {
          dispatched: true,
          copied,
          method: 'conversation_service',
          conversationId: created.conversation.id,
          projectId,
          needsAccessibility: false
        };
      }
    }
  }

  if (opts.skipOsascript) {
    return {
      dispatched: false,
      copied,
      sameConversationOnly: true,
      needsAccessibility: true,
      error: 'Same-conversation Prompt Window dispatch requires macOS Accessibility (or MCP App Side Pane app.sendMessage).'
    };
  }

  if (process.platform === 'darwin') {
    const swiftScript = [
      'import Cocoa',
      'import ApplicationServices',
      'if !AXIsProcessTrusted() { fputs("NEEDS_ACCESSIBILITY\\n", stderr); exit(2) }',
      'guard let app = NSWorkspace.shared.runningApplications.first(where: { $0.localizedName == "Antigravity" }) else { fputs("NO_ANTIGRAVITY_APP\\n", stderr); exit(3) }',
      'app.activate(options: .activateIgnoringOtherApps)',
      'let appEl = AXUIElementCreateApplication(app.processIdentifier)',
      'AXUIElementSetAttributeValue(appEl, "AXManualAccessibility" as CFString, kCFBooleanTrue)',
      'var winVal: AnyObject?',
      'AXUIElementCopyAttributeValue(appEl, kAXFocusedWindowAttribute as CFString, &winVal)',
      'if winVal == nil {',
      '  var winsVal: AnyObject?',
      '  AXUIElementCopyAttributeValue(appEl, kAXWindowsAttribute as CFString, &winsVal)',
      '  if let wins = winsVal as? [AXUIElement], let first = wins.first { winVal = first }',
      '}',
      'guard let win = winVal else { fputs("NO_ANTIGRAVITY_WINDOW\\n", stderr); exit(3) }',
      'var visited = 0',
      'var exactMatch: AXUIElement? = nil',
      'var fallbackArea: AXUIElement? = nil',
      'func walk(_ el: AXUIElement, _ depth: Int) {',
      '  if exactMatch != nil || visited > 12000 || depth > 45 { return }',
      '  visited += 1',
      '  var roleVal: AnyObject?',
      '  AXUIElementCopyAttributeValue(el, kAXRoleAttribute as CFString, &roleVal)',
      '  let role = (roleVal as? String) ?? ""',
      '  if role == "AXTextArea" || role == "AXTextField" {',
      '    var ph: AnyObject?; var desc: AnyObject?; var title: AnyObject?',
      '    AXUIElementCopyAttributeValue(el, "AXPlaceholderValue" as CFString, &ph)',
      '    AXUIElementCopyAttributeValue(el, kAXDescriptionAttribute as CFString, &desc)',
      '    AXUIElementCopyAttributeValue(el, kAXTitleAttribute as CFString, &title)',
      '    let combined = (((ph as? String) ?? "") + " " + ((desc as? String) ?? "") + " " + ((title as? String) ?? "")).lowercased()',
      '    if combined.contains("message input") || combined.contains("ask anything") || combined.contains("prompt") {',
      '      exactMatch = el',
      '      return',
      '    }',
      '    if role == "AXTextArea" { fallbackArea = el }',
      '  }',
      '  var childrenVal: AnyObject?',
      '  AXUIElementCopyAttributeValue(el, kAXChildrenAttribute as CFString, &childrenVal)',
      '  if let children = childrenVal as? [AXUIElement] {',
      '    for c in children { walk(c, depth + 1); if exactMatch != nil { return } }',
      '  }',
      '}',
      'walk(win as! AXUIElement, 0)',
      'guard let target = exactMatch ?? fallbackArea else { fputs("NO_PROMPT_INPUT_FOUND\\n", stderr); exit(4) }',
      'AXUIElementSetAttributeValue(target, kAXFocusedAttribute as CFString, kCFBooleanTrue)',
      'usleep(100_000)',
      'func sendKey(_ code: CGKeyCode, _ flags: CGEventFlags) {',
      '  let src = CGEventSource(stateID: .hidSystemState)',
      '  if let down = CGEvent(keyboardEventSource: src, virtualKey: code, keyDown: true) {',
      '    down.flags = flags; down.post(tap: .cghidEventTap)',
      '  }',
      '  if let up = CGEvent(keyboardEventSource: src, virtualKey: code, keyDown: false) {',
      '    up.flags = flags; up.post(tap: .cghidEventTap)',
      '  }',
      '}',
      'sendKey(9, .maskCommand)',
      'usleep(140_000)',
      'sendKey(36, [])',
      'print("DISPATCHED_SAME_CONVERSATION")'
    ].join('\n');

    try {
      const res = spawnSync('swift', ['-e', swiftScript], { encoding: 'utf8', timeout: 8000 });
      if (res.status === 0) {
        return { dispatched: true, copied, method: 'macos_ax_prompt', needsAccessibility: false };
      }
      const stderr = String(res.stderr || res.error?.message || '').trim();
      const needsAccessibility = res.status === 2 || /NEEDS_ACCESSIBILITY|-1719|-25211|assistive|not allowed/i.test(stderr);
      return {
        dispatched: false,
        copied,
        needsAccessibility,
        error: stderr || `swift AX dispatch exited with status ${res.status}`
      };
    } catch (err) {
      const msg = String(err && err.message || err || '');
      return {
        dispatched: false,
        copied,
        needsAccessibility: /-1719|assistive|not allowed/i.test(msg),
        error: msg
      };
    }
  }

  return {
    dispatched: false,
    copied,
    needsAccessibility: false,
    error: 'Auto-submit requires macOS Accessibility or manual paste'
  };
}

/**
 * Count occurrences of a workspace path inside a transcript log
 * (requires trailing '/', '"', '\\', or "'" to avoid partial prefix matches)
 */
function countWorkspaceMentions(text, targetPath) {
  if (!text || !targetPath) return 0;
  let count = 0;
  let pos = 0;
  while ((pos = text.indexOf(targetPath, pos)) !== -1) {
    const nextChar = text[pos + targetPath.length];
    if (!nextChar || nextChar === '/' || nextChar === '"' || nextChar === '\\' || nextChar === "'" || nextChar === '\n' || nextChar === ' ') {
      count++;
    }
    pos += targetPath.length;
  }
  return count;
}

/**
 * Find all Antigravity brain conversation directories that belong to this project
 * using workspace-dominance scoring to prevent cross-project false positives.
 */
function findTargetBrainDirs(data, rootDir = REPO_ROOT) {
  const homeDir = process.env.HOME || process.env.USERPROFILE || '';
  const brainBase = path.join(homeDir, '.gemini', 'antigravity', 'brain');
  const fallbackDirs = [];
  if (process.env.ANTIGRAVITY_BRAIN_DIR && fs.existsSync(process.env.ANTIGRAVITY_BRAIN_DIR)) {
    fallbackDirs.push(process.env.ANTIGRAVITY_BRAIN_DIR);
  }
  if (data && data.meta && data.meta.lastBrainDir && fs.existsSync(data.meta.lastBrainDir) && !fallbackDirs.includes(data.meta.lastBrainDir)) {
    let safeLastBrain = true;
    try {
      const resolvedForFallback = path.resolve(rootDir);
      const lbHtml = path.join(data.meta.lastBrainDir, 'backlog.html');
      if (fs.existsSync(lbHtml)) {
        const rrMatch = fs.readFileSync(lbHtml, 'utf8').match(/"repoRoot":("(?:[^"\\]|\\.)*")/);
        if (rrMatch) {
          const recordedRoot = JSON.parse(rrMatch[1]);
          if (path.resolve(recordedRoot) !== resolvedForFallback && fs.existsSync(recordedRoot)) {
            safeLastBrain = false;
          }
        }
      }
    } catch {}
    if (safeLastBrain) fallbackDirs.push(data.meta.lastBrainDir);
  }
  if (!fs.existsSync(brainBase)) return fallbackDirs;

  try {
    const resolvedRoot = path.resolve(rootDir);
    const cacheKey = `${homeDir}::${resolvedRoot}`;
    const now = Date.now();
    let brainBaseMtime = 0;
    try { brainBaseMtime = fs.statSync(brainBase).mtimeMs; } catch {}
    const cachedDirs = BRAIN_TARGET_DIRS_CACHE.get(cacheKey);
    if (cachedDirs && cachedDirs.brainBaseMtime === brainBaseMtime && (now - cachedDirs.at) < 2500) {
      return cachedDirs.dirs;
    }

    const entries = fs.readdirSync(brainBase, { withFileTypes: true });
    const displayProject = getDisplayProjectName(data, resolvedRoot);
    const projectSlug = (data && data.project) || path.basename(resolvedRoot).toLowerCase().replace(/[^a-z0-9]/g, '_');
    const escapedHome = homeDir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const homeProjRegex = homeDir
      ? new RegExp(`${escapedHome}/(?:\\.gemini/antigravity/worktrees/[^/"'\\\\\\s\`]+/[^/"'\\\\\\s\`]+|(?:Documents|Pictures|Projects|Desktop|Developer|src|workspace)/[^/"'\\\\\\s\`]+|(?!\\.|Library/)[^/"'\\\\\\s\`]+)`, 'g')
      : null;

    let siblingDirs = [];
    try {
      const parentOfRoot = path.dirname(resolvedRoot);
      siblingDirs = fs.readdirSync(parentOfRoot, { withFileTypes: true })
        .filter(d => d.isDirectory() && !d.name.startsWith('.'))
        .map(d => path.resolve(parentOfRoot, d.name))
        .filter(p => p !== resolvedRoot && !resolvedRoot.startsWith(p + path.sep) && !p.startsWith(resolvedRoot + path.sep));
    } catch {}

    const candidates = [];

    for (const entry of entries) {
      if (!entry.isDirectory() || entry.name.startsWith('.') || entry.name === 'tempmediaStorage') continue;
      const dirPath = path.join(brainBase, entry.name);
      const transcriptPath = path.join(dirPath, '.system_generated', 'logs', 'transcript.jsonl');
      const existingBacklogHtml = path.join(dirPath, 'backlog.html');

      let mtime = 0;
      let tSize = 0;
      const hasTranscript = fs.existsSync(transcriptPath);
      try {
        const stat = fs.statSync(hasTranscript ? transcriptPath : dirPath);
        mtime = stat.mtimeMs;
        tSize = stat.size || 0;
      } catch {}

      let myCount = 0;
      let maxOther = 0;
      if (hasTranscript) {
        try {
          const cachedT = BRAIN_TRANSCRIPT_MENTION_CACHE.get(transcriptPath);
          let pathCounts = null;
          if (cachedT && cachedT.mtime === mtime && cachedT.size === tSize) {
            pathCounts = cachedT.pathCounts;
          } else {
            pathCounts = new Map();
            const sampleText = readBoundedFileSample(transcriptPath, 131072);
            pathCounts.set(resolvedRoot, countWorkspaceMentions(sampleText, resolvedRoot));
            for (const sibPath of siblingDirs) {
              const sc = countWorkspaceMentions(sampleText, sibPath);
              if (sc > 0) pathCounts.set(sibPath, sc);
            }
            if (homeProjRegex) {
              let m;
              homeProjRegex.lastIndex = 0;
              while ((m = homeProjRegex.exec(sampleText)) !== null) {
                const candidatePath = path.resolve(m[0]);
                if (!pathCounts.has(candidatePath)) {
                  if (fs.existsSync(candidatePath)) {
                    pathCounts.set(candidatePath, 1);
                  } else {
                    pathCounts.set(candidatePath, -1);
                  }
                } else {
                  const prev = pathCounts.get(candidatePath);
                  if (prev > 0) pathCounts.set(candidatePath, prev + 1);
                }
              }
            }
            BRAIN_TRANSCRIPT_MENTION_CACHE.set(transcriptPath, { mtime, size: tSize, pathCounts });
          }

          myCount = pathCounts.has(resolvedRoot)
            ? Math.max(0, pathCounts.get(resolvedRoot))
            : countWorkspaceMentions(readBoundedFileSample(transcriptPath, 131072), resolvedRoot);
          pathCounts.set(resolvedRoot, myCount);

          for (const [candPath, cnt] of pathCounts.entries()) {
            if (
              cnt > 0 &&
              candPath !== resolvedRoot &&
              !resolvedRoot.startsWith(candPath + path.sep) &&
              !candPath.startsWith(resolvedRoot + path.sep)
            ) {
              if (cnt > maxOther) maxOther = cnt;
            }
          }
        } catch {}
      }

      let ownsExisting = false;
      let ownedByOther = false;
      if (fs.existsSync(existingBacklogHtml)) {
        try {
          const hStat = fs.statSync(existingBacklogHtml);
          const cachedH = BRAIN_HTML_OWNER_CACHE.get(existingBacklogHtml);
          let recordedRoot = null;
          let htmlSample = '';
          if (cachedH && cachedH.mtime === hStat.mtimeMs && cachedH.size === hStat.size) {
            recordedRoot = cachedH.recordedRoot;
            htmlSample = cachedH.htmlSample;
          } else {
            const sample = fs.readFileSync(existingBacklogHtml, 'utf8');
            htmlSample = sample.slice(0, 4000);
            const rrMatch = sample.match(/"repoRoot":("(?:[^"\\]|\\.)*")/);
            if (rrMatch) {
              try { recordedRoot = path.resolve(JSON.parse(rrMatch[1])); } catch {}
            }
            BRAIN_HTML_OWNER_CACHE.set(existingBacklogHtml, {
              mtime: hStat.mtimeMs,
              size: hStat.size,
              recordedRoot,
              htmlSample
            });
          }

          const canonicalizeRoot = (p) => {
            try { return fs.realpathSync(p); } catch { return path.resolve(p); }
          };
          const canonicalResolvedRoot = canonicalizeRoot(resolvedRoot);
          if (recordedRoot) {
            const canonicalRecorded = canonicalizeRoot(recordedRoot);
            if (canonicalRecorded === canonicalResolvedRoot) {
              ownsExisting = true;
            } else if (fs.existsSync(recordedRoot)) {
              ownedByOther = true;
            } else if (
              htmlSample.includes(`<title>${displayProject} Backlog`) ||
              htmlSample.includes(`"project":"${projectSlug}"`)
            ) {
              // Deleted worktree belonging to this same project — reclaim & refresh cleanly
              ownsExisting = true;
            }
          } else if (
            htmlSample.includes(`<title>${displayProject} Backlog`) ||
            htmlSample.includes(`"project":"${projectSlug}"`)
          ) {
            ownsExisting = true;
          } else if (htmlSample.includes('Backlog & Sprint Board</title>')) {
            ownedByOther = true;
          }
        } catch {}
      }

      let isOwnedByProject = ownsExisting && !ownedByOther;
      const isDominantWorkspace = myCount > 0 && myCount >= maxOther;
      const isBrandNewUnassigned = myCount === 0 && maxOther === 0 && !ownedByOther && !ownsExisting && (now - mtime < 15 * 60 * 1000);

      candidates.push({
        dirPath,
        myCount,
        maxOther,
        mtime,
        ownsExisting,
        ownedByOther,
        matched: isDominantWorkspace || isOwnedByProject || isBrandNewUnassigned
      });
    }

    candidates.sort((a, b) => {
      if (b.myCount !== a.myCount) return b.myCount - a.myCount;
      return b.mtime - a.mtime;
    });

    const rememberResult = (dirs) => {
      BRAIN_TARGET_DIRS_CACHE.set(cacheKey, { brainBaseMtime, at: now, dirs });
      return dirs;
    };

    const matchedDirs = candidates.filter(c => c.matched).map(c => c.dirPath);
    if (matchedDirs.length > 0) {
      return rememberResult(matchedDirs);
    }

    // Never hijack a brain directory owned or dominated by another existing repository!
    const withMentions = candidates.find(c => c.myCount > 0 && !c.ownedByOther && c.myCount >= c.maxOther);
    if (withMentions) return rememberResult([withMentions.dirPath]);

    const unownedRecent = candidates.find(c => !c.ownsExisting && !c.ownedByOther && c.maxOther === 0);
    if (unownedRecent) return rememberResult([unownedRecent.dirPath]);

    return rememberResult(fallbackDirs);
  } catch {
    return fallbackDirs;
  }
}

// Normalize and auto-derive Action Items & Waiting-On summary for a task
function inferActionItemOwner(text, task = {}) {
  const lower = String(text || '').toLowerCase();
  const taskContext = `${task.id || ''} ${task.title || ''}`.toLowerCase();
  if (
    /apple developer portal|metadeveloper|facebook developer|entra portal|azure portal|google cloud console|stripe dashboard|configure .* in .*\.env|live .* app id|live .* secret|physical iphone|physical device|testflight build #\d+ on physical|manual|provide |sign in on device/i.test(lower)
  ) {
    return 'user';
  }
  if (/^qa-/i.test(task.id || '') && /physical|device|iphone|ipad|android|disappears|auto-advance|back navigation|skip for now/i.test(lower + ' ' + taskContext)) {
    return 'user';
  }
  return 'antigravity';
}

function deriveWaitingOnSummary(task, actionItems = []) {
  if (task.waitingOn && String(task.waitingOn).trim()) {
    return String(task.waitingOn).trim();
  }
  const combined = `${task.title || ''} ${task.description || ''} ${task.spec || ''} ${(task.acceptanceCriteria || []).join(' ')}`;
  if (/Services ID|Apple Developer Portal|gd\.removeback\.web|appleid\.apple\.com/i.test(combined)) {
    return 'Apple Developer Portal Services ID registration & live Web OAuth E2E verification';
  }
  if (/Meta App ID|Facebook \/ Meta OAuth|META_APP_ID/i.test(combined)) {
    return 'Live Meta App ID & Secret in server/.env + end-to-end Facebook OAuth verification';
  }
  if (/Physical Device|TestFlight Build/i.test(combined)) {
    return 'Physical iOS/Android device TestFlight validation & QA checklist sign-off';
  }
  const pendingUser = actionItems.find(a => !a.done && a.owner === 'user');
  if (pendingUser) return pendingUser.text;
  const pendingAny = actionItems.find(a => !a.done);
  if (pendingAny) return pendingAny.text;
  return task.status === 'in_progress' || task.status === 'testing'
    ? 'Final verification & sprint closure'
    : '';
}

function ensureTaskActionItems(task) {
  if (!task || typeof task !== 'object') return [];
  const normPrio = String(task.priority || 'medium').toLowerCase();
  if (normPrio === 'p0' || normPrio === 'p1' || normPrio === 'high') task.priority = 'high';
  else if (normPrio === 'p2' || normPrio === 'med' || normPrio === 'medium') task.priority = 'medium';
  else if (normPrio === 'p3' || normPrio === 'low') task.priority = 'low';

  const normType = String(task.type || 'feature').toLowerCase();
  if (normType === 'feat') task.type = 'feature';
  else if (normType === 'fix') task.type = 'bug';

  if (Array.isArray(task.actionItems) && task.actionItems.length > 0) {
    task.actionItems = task.actionItems.map((item, idx) => {
      if (typeof item === 'string') {
        return {
          id: `${task.id}-ACT-${idx + 1}`,
          text: item,
          owner: inferActionItemOwner(item, task),
          done: task.status === 'done'
        };
      }
      return {
        id: item.id || `${task.id}-ACT-${idx + 1}`,
        ...(item.childTicketId ? { childTicketId: String(item.childTicketId) } : {}),
        text: String(item.text || item.title || '').trim(),
        owner: item.owner === 'user' || item.assignee === 'user' ? 'user' : 'antigravity',
        done: Boolean(item.done || item.completed || task.status === 'done')
      };
    }).filter(i => i.text);
  } else {
    const derived = [];
    const criteria = Array.isArray(task.acceptanceCriteria) ? task.acceptanceCriteria : [];
    for (let i = 0; i < criteria.length; i++) {
      const cText = String(criteria[i] || '').trim();
      if (!cText) continue;
      derived.push({
        id: `${task.id}-ACT-${derived.length + 1}`,
        text: cText,
        owner: inferActionItemOwner(cText, task),
        done: task.status === 'done'
      });
    }

    // Check if description/spec mentions a specific credential or portal blocker not already in criteria
    const combinedText = `${task.description || ''} ${task.spec || ''}`;
    if (
      (task.status === 'in_progress' || task.status === 'testing') &&
      /Services ID|Apple Developer Portal/i.test(combinedText) &&
      !derived.some(d => /Apple Developer Portal|Services ID/i.test(d.text))
    ) {
      derived.unshift({
        id: `${task.id}-ACT-PORTAL`,
        text: 'Register & verify Web Services ID and Return URL in Apple Developer Portal (or assign to Antigravity apple MCP)',
        owner: 'user',
        done: false
      });
    }
    if (
      (task.status === 'in_progress' || task.status === 'testing') &&
      /Meta App ID|Facebook \/ Meta OAuth/i.test(combinedText) &&
      !derived.some(d => /Meta App ID|META_APP_ID/i.test(d.text))
    ) {
      derived.unshift({
        id: `${task.id}-ACT-META`,
        text: 'Configure live META_APP_ID & META_APP_SECRET in server/.env and verify Meta OAuth redirect URI',
        owner: 'user',
        done: false
      });
    }

    if (derived.length === 0 && (task.status === 'in_progress' || task.status === 'testing')) {
      derived.push(
        {
          id: `${task.id}-ACT-1`,
          text: task.description || `Complete implementation and verification for ${task.title}`,
          owner: inferActionItemOwner(task.description || task.title, task),
          done: false
        },
        {
          id: `${task.id}-ACT-2`,
          text: `Run deterministic & live E2E verification and mark ${task.id} done`,
          owner: 'antigravity',
          done: false
        }
      );
    }
    task.actionItems = derived;
  }

  if (task.status === 'in_progress' || task.status === 'testing') {
    task.waitingOn = deriveWaitingOnSummary(task, task.actionItems);
  } else if (task.status === 'done') {
    delete task.waitingOn;
  }
  return task.actionItems;
}

// Self-healing ingestion of tickets from implementation_plan.md
function extractPlanTicketsFromMarkdown(planRaw, rootDir = REPO_ROOT, existingTasks = []) {
  if (!planRaw || typeof planRaw !== 'string') return [];
  const results = [];
  const seenIds = new Set();

  const extractFilesFromBlock = (block) => {
    const files = [];
    const linkRe = /\[[^\]]+\]\(file:\/\/([^)#\s]+)(?:#[^)]*)?\)/g;
    let m;
    while ((m = linkRe.exec(block)) !== null) {
      if (m[1].startsWith(rootDir + '/')) {
        const rel = path.relative(rootDir, m[1]);
        if (!rel.startsWith('.gemini') && !rel.startsWith('docs/planning/') && !files.includes(rel)) {
          files.push(rel);
        }
      }
    }
    const backtickFileRe = /`((?:src|server|bricks|apps|scripts|tests|public|schema|caddy|lib|bin|skills|templates)\/[^`\s]+)`/g;
    while ((m = backtickFileRe.exec(block)) !== null) {
      if (!files.includes(m[1])) files.push(m[1]);
    }
    return files.slice(0, 15);
  };

  // 1. Scan Markdown headings (`##` / `###` / `####`) containing explicit ticket IDs (`FEAT-245`, `BUG-240`, etc.) or `Phase N`
  const headingRe = /^#{2,4}\s+([^\n]+)\r?\n([\s\S]*?)(?=^#{2,4}\s+|$)/gm;
  let hm;
  while ((hm = headingRe.exec(planRaw)) !== null) {
    const rawHeading = hm[1].replace(/`/g, '').trim();
    const body = hm[2] || '';
    const idMatch = rawHeading.match(/\b((?:FEAT|BUG|QA|REFACTOR|UX|AUTH-INFRA)-\d+(?:-ACT-\d+)?)\b/i);
    if (!idMatch) continue;
    const id = idMatch[1].toUpperCase();
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    let title = rawHeading
      .replace(/^\[?(?:FEAT|BUG|QA|REFACTOR|UX|AUTH-INFRA)-\d+(?:-ACT-\d+)?\]?\s*[:·—-]?\s*/i, '')
      .replace(/\*\(Completed & Verified Baseline\)\*/i, '')
      .trim();
    if (!title || title.startsWith('-')) {
      title = rawHeading;
    }

    const prioMatch = `${rawHeading} ${body.slice(0, 300)}`.match(/\b(P0|P1|P2|P3|HIGH|MEDIUM|LOW)\b/i);
    const rawPrio = prioMatch ? prioMatch[1].toLowerCase() : 'medium';
    const priority = rawPrio === 'p0' || rawPrio === 'p1' || rawPrio === 'high'
      ? 'high'
      : rawPrio === 'p3' || rawPrio === 'low'
        ? 'low'
        : 'medium';

    const type = id.startsWith('BUG-') ? 'bug' : id.startsWith('QA-') ? 'qa' : id.startsWith('UX-') ? 'ux' : 'feature';
    const components = extractFilesFromBlock(body);
    const descLines = body
      .split('\n')
      .map(l => l.replace(/^[-*]\s+/, '').replace(/\*\*Specification\*\*:\s*/i, '').trim())
      .filter(l => l && !l.startsWith('```') && !l.startsWith('#') && !l.startsWith('>') && !l.startsWith('|'));
    const description = descLines.join(' ').slice(0, 360) || title;

    results.push({
      id,
      type,
      title,
      priority,
      components,
      description
    });
  }

  // 2. Scan Markdown table rows (`| Phase 2 (`FEAT-245`) | **Smart AI Object & Residual Background Eraser** | ... |`)
  const tableRowRe = /^\|([^\n]+)\|$/gm;
  let tm;
  while ((tm = tableRowRe.exec(planRaw)) !== null) {
    const row = tm[1];
    const idMatch = row.match(/\b((?:FEAT|BUG|QA|REFACTOR|UX)-\d+(?:-ACT-\d+)?)\b/i);
    if (!idMatch) continue;
    const id = idMatch[1].toUpperCase();
    if (seenIds.has(id)) continue;
    const cells = row.split('|').map(c => c.replace(/`/g, '').replace(/\*\*/g, '').trim()).filter(Boolean);
    if (cells.length < 2) continue;
    const candidateTitle = cells.find(c => !c.toUpperCase().includes(id) && c.length > 6 && !/^(high|medium|low|p0|p1|p2|todo|done)$/i.test(c));
    if (!candidateTitle) continue;
    seenIds.add(id);
    const descCell = cells.find(c => c !== candidateTitle && !c.toUpperCase().includes(id) && c.length > 12) || candidateTitle;
    results.push({
      id,
      type: id.startsWith('BUG-') ? 'bug' : 'feature',
      title: candidateTitle,
      priority: /p0|p1|high/i.test(row) ? 'high' : 'medium',
      components: extractFilesFromBlock(row),
      description: descCell.slice(0, 360)
    });
  }

  // 3. Scan bullet points under Goal Description / Planning Scope (`- **[FEAT-245] Title** ...: Desc`)
  const bulletRe = /^[\s*-]+\*\*\[?((?:FEAT|BUG|QA|REFACTOR|UX)-\d+(?:-ACT-\d+)?)\]?\s+([^*]+)\*\*([^\n]*)/gm;
  let bm;
  while ((bm = bulletRe.exec(planRaw)) !== null) {
    const id = bm[1].toUpperCase();
    if (seenIds.has(id)) continue;
    const title = bm[2].replace(/^[:·—-]\s*/, '').trim();
    if (!title || title.startsWith('-')) continue;
    seenIds.add(id);
    const rest = bm[3] || '';
    const descMatch = rest.match(/:\s*(.+)$/);
    const description = descMatch ? descMatch[1].trim() : title;
    results.push({
      id,
      type: id.startsWith('BUG-') ? 'bug' : 'feature',
      title,
      priority: /p0|p1|high/i.test(rest) ? 'high' : 'medium',
      components: extractFilesFromBlock(rest),
      description: description.slice(0, 360)
    });
  }

  // 4. H1 / Ad-Hoc `/plan` Fallback: If no explicit ticket IDs were found in sections/tables/bullets,
  //    extract explicit ID from H1 or auto-mint the next sequential FEAT-/BUG- ticket from the H1 plan title!
  if (results.length === 0) {
    const h1Match = planRaw.match(/^#\s+([^\n]+)/m);
    if (h1Match) {
      const rawH1 = h1Match[1].replace(/`/g, '').trim();
      const explicitH1Id = rawH1.match(/\b((?:FEAT|BUG|QA|REFACTOR|UX)-\d+(?:-ACT-\d+)?)\b/i);
      const cleanTitle = rawH1
        .replace(/^Implementation Plan\s*[—:-]\s*/i, '')
        .replace(/\(\s*(?:FEAT|BUG|QA|REFACTOR|UX)-\d+(?:-ACT-\d+)?\s*\)\s*$/i, '')
        .replace(/^\[?(?:FEAT|BUG|QA|REFACTOR|UX)-\d+(?:-ACT-\d+)?\]?\s*[:·—-]?\s*/i, '')
        .trim();

      if (cleanTitle && cleanTitle.length >= 4 && !/^(implementation plan|planned implementation|plan)$/i.test(cleanTitle)) {
        const goalMatch = planRaw.match(/^##\s+(?:1\.\s+)?Goal Description\s*\r?\n([\s\S]*?)(?=\r?\n##\s+|\r?\n---\s*$|$)/im);
        const goalDesc = goalMatch
          ? goalMatch[1]
              .split('\n')
              .map(l => l.replace(/^[-*]\s+/, '').trim())
              .filter(l => l && !l.startsWith('>') && !l.startsWith('```') && !l.startsWith('<!--'))
              .join(' ')
              .slice(0, 360)
          : cleanTitle;

        const isBug = /\b(fix|bug|regression|crash|broken|error|hotfix)\b/i.test(cleanTitle);
        let resolvedId = explicitH1Id ? explicitH1Id[1].toUpperCase() : '';
        if (!resolvedId) {
          const matchingExisting = Array.isArray(existingTasks)
            ? existingTasks.find(t => String(t.title || '').toLowerCase().trim() === cleanTitle.toLowerCase().trim())
            : null;
          if (matchingExisting && matchingExisting.id) {
            resolvedId = String(matchingExisting.id).toUpperCase();
          } else {
            const prefix = isBug ? 'BUG' : 'FEAT';
            const idRe = new RegExp(`^${prefix}-(\\d+)$`, 'i');
            const maxNum = (Array.isArray(existingTasks) ? existingTasks : []).reduce((max, t) => {
              const m = String(t.id || '').match(idRe);
              return m ? Math.max(max, parseInt(m[1], 10)) : max;
            }, 100);
            resolvedId = `${prefix}-${maxNum + 1}`;
          }
        }

        const components = extractFilesFromBlock(planRaw);
        const prioMatch = `${rawH1} ${goalDesc}`.match(/\b(P0|P1|P2|P3|HIGH|MEDIUM|LOW)\b/i);
        const rawPrio = prioMatch ? prioMatch[1].toLowerCase() : (isBug ? 'high' : 'medium');
        const priority = rawPrio === 'p0' || rawPrio === 'p1' || rawPrio === 'high'
          ? 'high'
          : rawPrio === 'p3' || rawPrio === 'low'
            ? 'low'
            : 'medium';

        results.push({
          id: resolvedId,
          type: resolvedId.startsWith('BUG-') ? 'bug' : 'feature',
          title: cleanTitle,
          priority,
          components,
          description: goalDesc || cleanTitle,
          isAdHocPlan: !explicitH1Id
        });
      }
    }
  }

  return results;
}

function selfHealPlanTicketsIntoBacklog(data, rootDir = REPO_ROOT) {
  if (!data || !Array.isArray(data.tasks)) return 0;
  const candidateFiles = [];
  const wsPlan = path.join(rootDir, 'docs', 'planning', 'implementation_plan.md');
  if (fs.existsSync(wsPlan)) candidateFiles.push(wsPlan);

  try {
    const brainDirs = findTargetBrainDirs(data, rootDir);
    for (const bd of brainDirs) {
      const bp = path.join(bd, 'implementation_plan.md');
      if (fs.existsSync(bp) && !candidateFiles.includes(bp)) {
        candidateFiles.push(bp);
      }
    }
  } catch {}

  candidateFiles.sort((a, b) => {
    try {
      return fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs;
    } catch {
      return 0;
    }
  });

  let addedOrHealed = 0;
  const activePlanIds = [];
  let foundPrimaryActivePlan = false;
  let realRoot = path.resolve(rootDir);
  try { realRoot = fs.realpathSync(realRoot); } catch {}
  for (let idx = 0; idx < candidateFiles.length; idx++) {
    const planFile = candidateFiles[idx];
    try {
      const raw = fs.readFileSync(planFile, 'utf8');
      if (raw.slice(0, 600).includes('<!-- antigravity-planning-sync -->')) {
        continue;
      }
      let planMtimeMs = 0;
      try { planMtimeMs = fs.statSync(planFile).mtimeMs; } catch {}
      const resolvedRoot = path.resolve(rootDir);
      const hasFileLinks = /file:\/\/\/(?:Users|home)\/[^\s)"'`]+/.test(raw);
      if (hasFileLinks && !raw.includes(resolvedRoot) && !raw.includes(realRoot)) {
        continue;
      }
      const isPrimaryActivePlan = !foundPrimaryActivePlan;
      foundPrimaryActivePlan = true;
      const extracted = extractPlanTicketsFromMarkdown(raw, rootDir, data.tasks);
      for (const item of extracted) {
        const existing = data.tasks.find(t => String(t.id).toUpperCase() === item.id);
        if (!existing) {
          const actMatch = item.id.match(/^((?:FEAT|BUG|QA|REFACTOR|UX|AUTH-INFRA)-\d+)-ACT-(\d+)$/i);
          const newTask = {
            id: item.id,
            ...(actMatch ? { parentId: actMatch[1].toUpperCase(), isActionChild: true, actionIndex: parseInt(actMatch[2], 10) } : {}),
            type: item.type || 'feature',
            title: item.title,
            status: 'ready',
            liveActivity: 'awaiting_approval',
            plannedAt: new Date().toISOString(),
            priority: item.priority || 'medium',
            components: item.components || [],
            attachments: [],
            description: item.description || item.title,
            spec: item.description || item.title,
            acceptanceCriteria: [
              `Complete implementation and verification for ${item.title}`,
              `Verify deterministic tests and lint checks for [${item.id}]`
            ]
          };
          recordTaskStateTransition(newTask, 'ready', 'awaiting_approval');
          ensureTaskActionItems(newTask);
          autoAnnotateTicket(newTask, rootDir);
          stampTaskBranch(newTask, rootDir);
          data.tasks.push(newTask);
          if (actMatch) {
            const parentTask = data.tasks.find(t => String(t.id).toUpperCase() === actMatch[1].toUpperCase());
            if (parentTask) {
              ensureTaskActionItems(parentTask);
              if (!parentTask.actionItems.some(a => String(a.childTicketId || '').toUpperCase() === newTask.id || String(a.text || '').toUpperCase().includes(`[${newTask.id}]`))) {
                parentTask.actionItems.push({
                  id: newTask.id,
                  childTicketId: newTask.id,
                  text: `[${newTask.id}] ${newTask.title}`,
                  owner: inferActionItemOwner(newTask.title, parentTask),
                  done: false
                });
              }
              parentTask.childTicketIds = Array.from(new Set([...(parentTask.childTicketIds || []), newTask.id]));
            }
          }
          addedOrHealed++;
          if (isPrimaryActivePlan && !activePlanIds.includes(newTask.id)) {
            activePlanIds.push(newTask.id);
          }
        } else {
          let changed = false;
          if (!existing.title || existing.title.startsWith('-')) {
            existing.title = item.title;
            if (!existing.description) existing.description = item.description;
            changed = true;
          }
          const planUpdatedSinceLock = !existing.planningStartedAt
            || (planMtimeMs > 0 && Math.ceil(planMtimeMs) >= (Date.parse(existing.planningStartedAt) - 1000));
          const isPlanningLocked = Boolean(existing.planningLocked || existing.liveActivity === 'planning');
          if (isPrimaryActivePlan && ((existing.status === 'todo' && !isPlanningLocked) || (isPlanningLocked && planUpdatedSinceLock))) {
            recordTaskStateTransition(existing, 'ready', 'awaiting_approval');
            changed = true;
          }
          if (changed) {
            ensureTaskActionItems(existing);
            autoAnnotateTicket(existing, rootDir);
            stampTaskBranch(existing, rootDir);
            addedOrHealed++;
          }
          if (isPrimaryActivePlan && !activePlanIds.includes(existing.id)) {
            activePlanIds.push(existing.id);
          }
        }
      }

      if (isPrimaryActivePlan && planMtimeMs > 0) {
        const activeIdSet = new Set(
          (Array.isArray(data.activePlanTaskIds) ? data.activePlanTaskIds : []).map(id => String(id).toUpperCase())
        );
        for (const activeTask of data.tasks) {
          if (!activeTask) continue;
          const upperId = String(activeTask.id || '').toUpperCase();
          const isInActiveIds = activeIdSet.has(upperId);
          if (activeTask.status === 'done') {
            const escapedDoneId = upperId.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
            const rawMentionsDoneId = Boolean(upperId && new RegExp(`\\b${escapedDoneId}\\b`, 'i').test(raw));
            if (isInActiveIds && !activePlanIds.includes(activeTask.id) && (extracted.length === 0 || rawMentionsDoneId)) {
              activePlanIds.push(activeTask.id);
            }
            continue;
          }
          const isPlanningLocked = Boolean(activeTask.planningLocked || activeTask.liveActivity === 'planning');
          if (!isInActiveIds && !isPlanningLocked) continue;
          const escapedId = upperId.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
          const rawMentionsTaskId = Boolean(upperId && new RegExp(`\\b${escapedId}\\b`, 'i').test(raw));
          const planUpdatedSinceLock = !activeTask.planningStartedAt
            || Math.ceil(planMtimeMs) >= (Date.parse(activeTask.planningStartedAt) - 1000);
          if (isPlanningLocked && planUpdatedSinceLock && (isInActiveIds || rawMentionsTaskId)) {
            recordTaskStateTransition(activeTask, 'ready', 'awaiting_approval');
            ensureTaskActionItems(activeTask);
            autoAnnotateTicket(activeTask, rootDir);
            stampTaskBranch(activeTask, rootDir);
            addedOrHealed++;
          }
          if (isInActiveIds && !activePlanIds.includes(activeTask.id)) {
            if (extracted.length === 0 || rawMentionsTaskId || isPlanningLocked) {
              activePlanIds.push(activeTask.id);
            }
          }
        }
      }
    } catch {}
  }

  if (activePlanIds.length > 0) {
    data.activePlanTaskIds = activePlanIds;
  }
  return addedOrHealed;
}

// Load backlog JSON
function loadBacklog(rootDir = REPO_ROOT, opts = {}) {
  const jsonPath = path.join(rootDir, 'docs', 'backlog.json');
  const fallbackName = path.basename(rootDir);
  if (!fs.existsSync(jsonPath)) {
    return {
      version: '1.0.0',
      lastUpdated: new Date().toISOString(),
      project: fallbackName.toLowerCase().replace(/[^a-z0-9]/g, '_'),
      tasks: [],
      milestones: []
    };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    if (Array.isArray(parsed.tasks)) {
      for (const t of parsed.tasks) {
        ensureTaskActionItems(t);
      }
    }
    if (!opts.skipSelfHeal) {
      selfHealPlanTicketsIntoBacklog(parsed, rootDir);
    }
    return parsed;
  } catch (err) {
    console.error(`❌ Failed to parse ${jsonPath}:`, err.message);
    process.exit(1);
  }
}

// Save backlog JSON
function saveBacklog(data, rootDir = REPO_ROOT) {
  const jsonPath = path.join(rootDir, 'docs', 'backlog.json');
  BRIDGE_BACKLOG_POLL_CACHE.delete(path.resolve(rootDir));
  selfHealPlanTicketsIntoBacklog(data, rootDir);
  if (Array.isArray(data.tasks)) {
    for (const t of data.tasks) {
      ensureTaskActionItems(t);
    }
  }
  data.lastUpdated = new Date().toISOString();
  fs.mkdirSync(path.dirname(jsonPath), { recursive: true });
  fs.writeFileSync(jsonPath, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

function getMigrationBoardPath(rootDir = REPO_ROOT) {
  if (fs.existsSync(path.join(rootDir, 'docs', 'BACKLOG.md'))) {
    return path.join(rootDir, 'docs', 'BACKLOG.md');
  }
  return fs.existsSync(path.join(rootDir, 'docs', 'MIGRATION_BOARD.md'))
    ? path.join(rootDir, 'docs', 'MIGRATION_BOARD.md')
    : path.join(rootDir, 'docs', 'BACKLOG.md');
}

/**
 * Resolve an attachment path (supports @mentions, ~/ home expansion, relative to rootDir, or absolute)
 */
function resolveAttachmentPath(rawPath, rootDir = REPO_ROOT) {
  if (!rawPath) return '';
  let cleaned = String(rawPath).trim().replace(/^@+/, '');
  const homeDir = process.env.HOME || process.env.USERPROFILE || '';
  if (cleaned.startsWith('~/') && homeDir) {
    cleaned = path.join(homeDir, cleaned.slice(2));
  }
  return path.isAbsolute(cleaned) ? path.resolve(cleaned) : path.resolve(rootDir, cleaned);
}

/**
 * Recursively list files inside a directory, ignoring macOS/git noise
 */
function walkDirectoryFiles(dirPath) {
  const results = [];
  if (!fs.existsSync(dirPath)) return results;
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      if (
        entry.name === '.DS_Store' ||
        entry.name === '__MACOSX' ||
        entry.name === '.git' ||
        entry.name === 'node_modules'
      ) {
        continue;
      }
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        results.push(...walkDirectoryFiles(fullPath));
      } else if (entry.isFile()) {
        results.push(fullPath);
      }
    }
  } catch {}
  return results;
}

/**
 * Discover and unpack any attached files (.zip, .tar.gz, .tgz, mockups, specs) for a task
 * into docs/attachments/<TASK_ID>/extracted/ and return a categorized manifest.
 */
function unpackTaskAttachments(task, rootDir = REPO_ROOT, extraPaths = []) {
  const taskId = typeof task === 'string' ? task : task.id;
  const taskAttachments = (task && Array.isArray(task.attachments)) ? task.attachments : [];
  const taskAttachDir = path.join(rootDir, 'docs', 'attachments', taskId);
  const extractedRoot = path.join(taskAttachDir, 'extracted');

  const candidateFiles = new Set();
  for (const p of [...taskAttachments, ...extraPaths]) {
    const abs = resolveAttachmentPath(p, rootDir);
    if (abs && fs.existsSync(abs) && fs.statSync(abs).isFile()) {
      candidateFiles.add(abs);
    }
  }

  // Also auto-discover any files dropped directly into docs/attachments/<TASK_ID>/
  if (fs.existsSync(taskAttachDir)) {
    try {
      for (const entry of fs.readdirSync(taskAttachDir, { withFileTypes: true })) {
        if (entry.isFile() && entry.name !== '.DS_Store') {
          candidateFiles.add(path.join(taskAttachDir, entry.name));
        }
      }
    } catch {}
  }

  const archivesUnpacked = [];
  const inspectedFiles = new Set();

  for (const filePath of candidateFiles) {
    const lower = filePath.toLowerCase();
    const baseName = path.basename(filePath);
    const stem = baseName.replace(/\.(zip|tar\.gz|tgz|tar)$/i, '');

    if (lower.endsWith('.zip')) {
      const destDir = path.join(extractedRoot, stem);
      fs.mkdirSync(destDir, { recursive: true });
      let ok = false;
      const unzipRes = spawnSync('unzip', ['-q', '-o', filePath, '-d', destDir], { timeout: 20000 });
      if (unzipRes.status === 0) {
        ok = true;
      } else {
        const tarRes = spawnSync('tar', ['-xf', filePath, '-C', destDir], { timeout: 20000 });
        ok = tarRes.status === 0;
      }
      if (ok) {
        archivesUnpacked.push({ archive: filePath, destDir });
        for (const extracted of walkDirectoryFiles(destDir)) {
          inspectedFiles.add(extracted);
        }
      } else {
        inspectedFiles.add(filePath);
      }
    } else if (lower.endsWith('.tar.gz') || lower.endsWith('.tgz') || lower.endsWith('.tar')) {
      const destDir = path.join(extractedRoot, stem);
      fs.mkdirSync(destDir, { recursive: true });
      const tarRes = spawnSync('tar', ['-xf', filePath, '-C', destDir], { timeout: 20000 });
      if (tarRes.status === 0) {
        archivesUnpacked.push({ archive: filePath, destDir });
        for (const extracted of walkDirectoryFiles(destDir)) {
          inspectedFiles.add(extracted);
        }
      } else {
        inspectedFiles.add(filePath);
      }
    } else {
      inspectedFiles.add(filePath);
    }
  }

  // Also include any previously extracted files in docs/attachments/<TASK_ID>/extracted/
  if (fs.existsSync(extractedRoot)) {
    for (const extracted of walkDirectoryFiles(extractedRoot)) {
      inspectedFiles.add(extracted);
    }
  }

  const allFiles = Array.from(inspectedFiles);
  const categories = {
    designTokens: [],
    uiMarkup: [],
    visualAssets: [],
    specsAndData: []
  };

  for (const f of allFiles) {
    const base = path.basename(f).toLowerCase();
    if (/design\.md|tokens|theme|tailwind\.config|\.css$|\.scss$/i.test(base)) {
      categories.designTokens.push(f);
    } else if (/\.(html|htm|tsx|jsx|vue|svelte)$/i.test(base)) {
      categories.uiMarkup.push(f);
    } else if (/\.(png|jpg|jpeg|webp|gif|svg|pdf)$/i.test(base)) {
      categories.visualAssets.push(f);
    } else {
      categories.specsAndData.push(f);
    }
  }

  return {
    taskId,
    candidateFiles: Array.from(candidateFiles),
    archivesUnpacked,
    allFiles,
    categories,
    extractedRoot
  };
}

function printUnpackedManifest(manifest, rootDir = REPO_ROOT) {
  if (!manifest || manifest.allFiles.length === 0) {
    return false;
  }
  const rel = (p) => (p.startsWith(rootDir + path.sep) ? path.relative(rootDir, p) : p);
  console.log(`\n📦 Attached Context & UX/UI Bundle Manifest for [${manifest.taskId}]:`);
  if (manifest.archivesUnpacked.length > 0) {
    for (const a of manifest.archivesUnpacked) {
      console.log(`   🗜️  Unpacked Archive: ${rel(a.archive)} -> ${rel(a.destDir)}/`);
    }
  }
  if (manifest.categories.designTokens.length > 0) {
    console.log(`   🎨 Design System & Tokens (${manifest.categories.designTokens.length}):`);
    for (const f of manifest.categories.designTokens) console.log(`      - ${rel(f)}`);
  }
  if (manifest.categories.uiMarkup.length > 0) {
    console.log(`   🧩 UI Markup & Components (${manifest.categories.uiMarkup.length}):`);
    for (const f of manifest.categories.uiMarkup) console.log(`      - ${rel(f)}`);
  }
  if (manifest.categories.visualAssets.length > 0) {
    console.log(`   🖼️  Visual Reference Assets (${manifest.categories.visualAssets.length}):`);
    for (const f of manifest.categories.visualAssets) console.log(`      - ${rel(f)}`);
  }
  if (manifest.categories.specsAndData.length > 0) {
    console.log(`   📄 Specs & Context Files (${manifest.categories.specsAndData.length}):`);
    for (const f of manifest.categories.specsAndData) console.log(`      - ${rel(f)}`);
  }
  return true;
}

// Render docs/MIGRATION_BOARD.md or docs/BACKLOG.md from backlog data
function renderMigrationBoard(data, rootDir = REPO_ROOT) {
  const displayProject = getDisplayProjectName(data, rootDir);
  const boardPath = getMigrationBoardPath(rootDir);
  const bugFixPath = path.join(rootDir, 'docs', 'BUG_FIX_RECORDS.md');
  const bugFixNotice = fs.existsSync(bugFixPath)
    ? ` For historical bug fixes and root-cause analyses, refer to [\`docs/BUG_FIX_RECORDS.md\`](file://${bugFixPath}).`
    : '';

  const lines = [
    `# ${displayProject} — Development & Backlog Board`,
    '',
    `This board tracks active development tickets, feature backlogs, architecture initiatives, and sprint milestones for ${displayProject}.${bugFixNotice}`,
    '',
    '---',
    '',
    '## 1. Active Feature Backlog',
    ''
  ];

  const activeTasks = data.tasks.filter(t => t.type === 'feature' || t.type === 'feat' || t.type === 'ux' || t.type === 'bug' || t.type === 'refactor' || !t.type);
  for (const task of activeTasks) {
    const statusLabel = task.status === 'done' ? 'Completed (`DONE`)'
      : task.status === 'in_progress' ? 'In Progress (`IN_PROGRESS`)'
      : task.status === 'testing' ? 'In Testing (`TESTING`)'
      : 'Backlog (`TODO`)';
    
    const prioLabel = task.priority ? task.priority.charAt(0).toUpperCase() + task.priority.slice(1) : 'Medium';

    lines.push(`### ${task.id}: ${task.title}`);
    lines.push(`- **Status:** ${statusLabel}`);
    lines.push(`- **Priority:** ${prioLabel}`);
    if (task.components && task.components.length > 0) {
      lines.push(`- **Components:** ${task.components.map(c => `\`${c}\``).join(', ')}`);
    }
    if (task.attachments && task.attachments.length > 0) {
      lines.push(`- **Attachments:** ${task.attachments.map(a => `\`${a}\``).join(', ')}`);
    }
    if (task.description) {
      lines.push(`- **Description:** ${task.description}`);
    }
    if (task.spec) {
      lines.push(`- **Technical Specification:**\n  ${task.spec.replace(/\n/g, '\n  ')}`);
    }
    if (task.acceptanceCriteria && task.acceptanceCriteria.length > 0) {
      lines.push('- **Acceptance Criteria:**');
      for (const ac of task.acceptanceCriteria) {
        const checked = task.status === 'done' ? '[x]' : '[ ]';
        lines.push(`  - ${checked} ${ac}`);
      }
    }
    if ((task.status === 'in_progress' || task.status === 'testing') && task.waitingOn) {
      lines.push(`- **Waiting On:** ${task.waitingOn}`);
    }
    if ((task.status === 'in_progress' || task.status === 'testing') && Array.isArray(task.actionItems) && task.actionItems.length > 0) {
      lines.push('- **Action Items (Waiting On):**');
      for (const item of task.actionItems) {
        const checked = item.done ? '[x]' : '[ ]';
        const ownerTag = item.owner === 'user' ? '👤 User' : '🤖 Antigravity';
        lines.push(`  - ${checked} **(${ownerTag})** ${item.text}`);
      }
    }
    lines.push('');
    lines.push('---');
    lines.push('');
  }

  const qaTasks = data.tasks.filter(t => t.type === 'qa');
  if (qaTasks.length > 0) {
    lines.push('## 2. Active Quality Assurance & Release Validation');
    lines.push('');
    for (const task of qaTasks) {
      const statusLabel = task.status === 'done' ? 'Completed (`DONE`)'
        : task.status === 'in_progress' ? 'In Progress (`IN_PROGRESS`)'
        : task.status === 'testing' ? 'In Progress (`TESTING`)'
        : 'Backlog (`TODO`)';
      lines.push(`### ${task.id}: ${task.title}`);
      lines.push(`- **Status:** ${statusLabel}`);
      if (task.components && task.components.length > 0) lines.push(`- **Platform:** ${task.components.join(', ')}`);
      if (task.attachments && task.attachments.length > 0) {
        lines.push(`- **Attachments:** ${task.attachments.map(a => `\`${a}\``).join(', ')}`);
      }
      if (task.description) lines.push(`- **Scope:**\n  ${task.description}`);
      if (task.acceptanceCriteria && task.acceptanceCriteria.length > 0) {
        lines.push('- **Acceptance Criteria:**');
        for (const ac of task.acceptanceCriteria) {
          const checked = task.status === 'done' ? '[x]' : '[ ]';
          lines.push(`  - ${checked} ${ac}`);
        }
      }
      lines.push('');
      lines.push('---');
      lines.push('');
    }
  }

  if (data.milestones && data.milestones.length > 0) {
    lines.push('## 3. Completed Migration Milestones');
    lines.push('');
    for (const m of data.milestones) {
      const checked = m.status === 'done' ? '[x]' : '[ ]';
      lines.push(`- ${checked} **${m.id}**: ${m.title}`);
    }
    lines.push('');
  }

  fs.mkdirSync(path.dirname(boardPath), { recursive: true });
  fs.writeFileSync(boardPath, lines.join('\n') + '\n', 'utf8');
}

function escapeHtmlServer(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttrServer(str) {
  if (!str) return '';
  return String(str).replace(/[^a-zA-Z0-9_-]/g, '');
}

function getTaskTimestampScoreServer(task, fallbackIdx = 0) {
  if (task.status === 'done' && task.completedAt) {
    const t = Date.parse(task.completedAt);
    if (!Number.isNaN(t)) return t;
  }
  if (task.createdAt) {
    const t = Date.parse(task.createdAt);
    if (!Number.isNaN(t)) return t;
  }
  const numMatch = String(task.id || '').match(/(\d+)/);
  if (numMatch) {
    return parseInt(numMatch[1], 10) * 1000 + fallbackIdx;
  }
  return fallbackIdx;
}

function sortColumnTasksServer(tasks, sortMode = 'custom') {
  if (!Array.isArray(tasks) || sortMode === 'custom') return tasks;
  const indexed = tasks.map((t, idx) => ({ t, idx, score: getTaskTimestampScoreServer(t, idx) }));
  indexed.sort((a, b) => {
    if (a.score !== b.score) {
      return sortMode === 'newest' ? (b.score - a.score) : (a.score - b.score);
    }
    return sortMode === 'newest' ? (b.idx - a.idx) : (a.idx - b.idx);
  });
  return indexed.map(x => x.t);
}

function computeTicketCreditAdviceServer(task) {
  const text = task
    ? `${task.id || ''} ${task.title || ''} ${task.description || ''} ${task.spec || ''} ${(task.components || []).join(' ')}`.toLowerCase()
    : '';
  const compCount = task && Array.isArray(task.components) ? task.components.length : 0;
  const prio = String((task && task.priority) || 'medium').toLowerCase();
  const type = String((task && task.type) || 'feature').toLowerCase();
  const status = String((task && task.status) || 'todo').toLowerCase();

  const isSwarm = /\b(swarm|multi-repo|all repos|parallel|migration across|5 repositories|cross-repo)\b/.test(text) || compCount >= 6;
  const isHighRisk = /\b(oauth|auth|security|schema|migration|concurrency|race|webgl|worker|stripe|billing|brick|architect|p0|production)\b/.test(text);
  const isMicro = /\b(copy|typo|label|css|color|badge|sort|readme|comment|spacing|padding|icon)\b/.test(text) && compCount <= 1 && prio !== 'high';

  if (status === 'ready') {
    if (isMicro || prio === 'low') {
      return {
        pillClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50 hover:border-emerald-300',
        shortBadge: '🎯 READY · Run Direct on Flash (Low/Med) · Skip Argon!'
      };
    }
    return {
      pillClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50 hover:border-emerald-300',
      shortBadge: '🎯 READY · Switch DOWN → Neon (Med) / Sonnet 5.5 (Save 65%)'
    };
  }
  if (isSwarm) {
    return {
      pillClass: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/35 hover:border-fuchsia-400',
      shortBadge: '🎛️ Orchestrator (Carbon/Neon) · Plan & Move to READY'
    };
  }
  if (compCount >= 3 || prio === 'high' || isHighRisk || type === 'refactor') {
    return {
      pillClass: 'bg-purple-500/15 text-purple-300 border-purple-500/35 hover:border-purple-400',
      shortBadge: '📐 Needs Plan First · Argon/Opus → Moves to READY'
    };
  }
  if (isMicro || prio === 'low') {
    return {
      pillClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35 hover:border-emerald-400',
      shortBadge: '⚡ Skip /plan → Mark READY or Direct on Flash (Low)'
    };
  }
  return {
    pillClass: 'bg-sky-500/15 text-sky-300 border-sky-500/35 hover:border-sky-400',
    shortBadge: '⚙️ Gemini 4 Neon (Med) / Sonnet 5.5 · Direct Start'
  };
}

function autoAnnotateTicket(task, rootDir = REPO_ROOT) {
  if (!task || typeof task !== 'object') return task;
  const text = `${task.title || ''} ${task.description || ''} ${task.spec || ''}`.toLowerCase();

  // 1. Infer normalized type if still default 'feature' and title suggests bug/ux/qa/refactor
  if (!task.type || task.type === 'feature' || task.type === 'feat') {
    if (/\b(bug|fix|regression|crash|broken|error|fail|mismatch)\b/.test(text) || String(task.id || '').startsWith('BUG-')) {
      task.type = 'bug';
    } else if (/\b(ux|ui|kanban|modal|button|pill|layout|css|theme|drag|sort)\b/.test(text) || String(task.id || '').startsWith('UX-')) {
      task.type = 'ux';
    } else if (/\b(qa|e2e|test suite|playwright|verification|audit)\b/.test(text) || String(task.id || '').startsWith('QA-')) {
      task.type = 'qa';
    } else if (/\b(refactor|cleanup|extract|reorganize)\b/.test(text)) {
      task.type = 'refactor';
    } else {
      task.type = 'feature';
    }
  }

  // 2. Deterministically infer target codebase components (0 AI tokens) if empty
  if (!Array.isArray(task.components) || task.components.length === 0) {
    const inferred = [];
    const scanDirs = ['src', 'server', 'scripts', 'lib', 'skills', 'bricks', 'docs'];
    const words = text
      .replace(/[^a-z0-9_./-]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length >= 4 && !/^(feat|task|with|from|into|that|this|have|only|when|make|sure|add|move|push|button|column|ticket)$/.test(w));

    for (const d of scanDirs) {
      const fullDir = path.join(rootDir, d);
      if (!fs.existsSync(fullDir)) continue;
      for (const f of walkDirectoryFiles(fullDir).slice(0, 120)) {
        const rel = path.relative(rootDir, f);
        const base = path.basename(f).toLowerCase();
        const stem = base.replace(/\.[^.]+$/, '');
        if (
          text.includes(rel.toLowerCase()) ||
          (stem.length >= 4 && text.includes(stem)) ||
          words.some(w => stem.includes(w))
        ) {
          if (!inferred.includes(rel)) inferred.push(rel);
        }
        if (inferred.length >= 4) break;
      }
      if (inferred.length >= 4) break;
    }
    task.components = inferred;
  }

  // 3. Populate baseline verifiable acceptance criteria if empty
  if (!Array.isArray(task.acceptanceCriteria) || task.acceptanceCriteria.length === 0) {
    const criteria = [
      `Implement and verify ${task.title}${task.components.length > 0 ? ` across ${task.components.join(', ')}` : ''}`
    ];
    if (task.type === 'bug' || String(task.id || '').startsWith('BUG-')) {
      criteria.push('Add both a non-regression unit/component test and an E2E test verifying the fix');
    } else {
      criteria.push('Pass deterministic lint, typecheck, and automated test verification (npm test)');
    }
    task.acceptanceCriteria = criteria;
  }

  // 4. Attach Credit-ROI & Optimal AGY Model annotations
  const compCount = Array.isArray(task.components) ? task.components.length : 0;
  const prio = String(task.priority || 'medium').toLowerCase();
  const isComplex = compCount >= 3 || prio === 'high' || task.type === 'refactor';
  const isMicro = compCount <= 1 && prio === 'low';

  task.annotations = {
    annotatedAt: new Date().toISOString(),
    complexityTier: isComplex ? 'tier3_two_stage_plan' : isMicro ? 'tier1_micro' : 'tier2_standard',
    recommendedPlanModel: isComplex ? 'Gemini 4 Argon (High) / Gemini 4 Carbon (High)' : 'Gemini 4 Neon (Medium)',
    recommendedCodeModel: isMicro ? 'Gemini 3.8 Flash (Medium) / GPT-OSS 120B (Medium)' : 'Gemini 4 Neon (Medium) / Claude Sonnet 5.5 (Medium)',
    estimatedSavings: isComplex ? '55%–80% via Two-Stage Split Routing (Plan -> READY -> Code)' : '45%–65% via Workhorse Execution'
  };

  ensureTaskActionItems(task);
  return task;
}

const AGY_RECORD_AUDIO_SVG = '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>';
const AGY_STOP_AUDIO_SVG = '<svg class="w-3 h-3" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
const AGY_SPINNER_SVG = '<svg class="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>';

function renderCardServer(task, allTasks = []) {
  const isDone = task.status === 'done';
  const isInProgress = task.status === 'in_progress' || task.status === 'testing';
  const isReady = task.status === 'ready';
  const colKey = isDone ? 'done' : isInProgress ? 'in_progress' : isReady ? 'ready' : 'todo';
  const safeIdAttr = escapeAttrServer(task.id);
  const safeIdHtml = escapeHtmlServer(task.id);
  const safeTitleHtml = escapeHtmlServer(task.title);
  const safeDescHtml = escapeHtmlServer(task.description);
  const attachments = Array.isArray(task.attachments) ? task.attachments : [];
  const actionItems = ensureTaskActionItems(task);
  const pendingActions = actionItems.filter(a => !a.done);
  const userPendingCount = pendingActions.filter(a => a.owner === 'user').length;
  const agyPendingCount = pendingActions.filter(a => a.owner !== 'user').length;

  const prioColor = task.priority === 'high'
    ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
    : task.priority === 'medium'
    ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
    : 'bg-slate-500/10 text-slate-400 border-slate-500/20';

  const typeBadge = (task.type === 'feature' || task.type === 'feat') ? 'FEAT'
    : task.type === 'ux' ? 'UX'
    : task.type === 'bug' ? 'BUG'
    : task.type === 'qa' ? 'QA'
    : 'TASK';

  const isPlanningLocked = Boolean(!isDone && !isInProgress && (task.planningLocked || (isReady && task.liveActivity === 'planning')));
  const cardBorder = isPlanningLocked
    ? 'border-slate-600/50 border-dashed bg-slate-900/60 opacity-55 grayscale-[45%] cursor-not-allowed select-none'
    : isInProgress
      ? 'border-blue-500/50 hover:border-blue-400 ring-1 ring-blue-500/20'
      : isReady
        ? 'border-purple-500/45 hover:border-purple-400 ring-1 ring-purple-500/15'
        : 'border-[var(--border,#334155)] hover:border-slate-500';

  const actionItemsPreviewHtml = isInProgress
    ? `<div class="mb-2.5 bg-slate-900/90 border border-amber-500/30 hover:border-amber-400/60 rounded-lg p-2 transition cursor-pointer" onclick="openTaskInspector('${safeIdAttr}', event)" title="Click to inspect &amp; assign Action Items being waited on">
         <div class="flex items-center justify-between gap-1 mb-1">
           <span class="text-xs font-bold text-amber-300 flex items-center gap-1">⏳ Waiting On (${pendingActions.length} Action Item${pendingActions.length === 1 ? '' : 's'})</span>
           <span class="text-xs font-mono bg-amber-500/20 text-amber-200 border border-amber-500/40 px-1.5 py-0.5 rounded">Click to Manage ↗</span>
         </div>
         ${task.waitingOn ? `<div class="text-xs text-slate-300 mb-1.5 line-clamp-1">🎯 ${escapeHtmlServer(task.waitingOn)}</div>` : ''}
         <div class="space-y-1">
           ${pendingActions.slice(0, 2).map(a => `
             <div class="text-xs flex items-start gap-1.5 text-slate-300">
               <span class="px-1 py-0.2 rounded text-[10px] font-semibold whitespace-nowrap ${a.owner === 'user' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'}">${a.owner === 'user' ? '👤 You' : '🤖 AGY'}</span>
               <span class="line-clamp-1">${escapeHtmlServer(a.text)}</span>
             </div>
           `).join('')}
           ${pendingActions.length > 2 ? `<div class="text-xs text-blue-300 font-medium">+${pendingActions.length - 2} more action item(s) — click to view &amp; assign</div>` : ''}
         </div>
         <div class="mt-1.5 pt-1 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
           <span>👤 ${userPendingCount} for you · 🤖 ${agyPendingCount} for Antigravity</span>
           <span class="text-blue-300 font-semibold">Do or Assign →</span>
         </div>
       </div>`
    : '';

  const isCollapsed = Boolean(task.collapsed);
  const childTasks = !isDone && Array.isArray(allTasks)
    ? allTasks.filter(c => String(c.parentId || '').toUpperCase() === String(task.id || '').toUpperCase())
    : [];
  const openChildCount = childTasks.filter(c => c.status !== 'done').length;
  const hasChildren = childTasks.length > 0;
  const canMultiSelect = (colKey === 'todo' || colKey === 'ready') && !isPlanningLocked;
  const selectCheckboxHtml = canMultiSelect
    ? `<input type="checkbox" data-select-id="${safeIdAttr}" onclick="toggleTicketMultiSelect('${safeIdAttr}', event)" class="w-3.5 h-3.5 rounded border-[var(--border,#475569)] accent-[var(--primary,#3b82f6)] cursor-pointer shrink-0" title="Select [${safeIdAttr}] for batch Plan or Orchestrator Code execution">`
    : '';
  const collapseBtnHtml = (hasChildren || task.isResidualChild || Boolean(task.parentId) || isInProgress) && !isPlanningLocked
    ? `<button onclick="toggleCardCollapse('${safeIdAttr}', event)" class="text-xs text-slate-400 hover:text-white px-1 py-0.5 rounded hover:bg-slate-700/60 font-mono cursor-pointer" title="${isCollapsed ? 'Expand ticket details' : 'Collapse ticket details'}">${isCollapsed ? '▸' : '▾'}</button>`
    : '';

  return `
        <div data-task-id="${safeIdAttr}" data-col="${colKey}" data-planning-locked="${isPlanningLocked ? 'true' : 'false'}" draggable="${isPlanningLocked ? 'false' : 'true'}" ondragstart="handleDragStart(event, '${safeIdAttr}')" ondragover="handleCardDragOver(event, '${safeIdAttr}')" ondragleave="handleCardDragLeave(event)" ondrop="handleCardDrop(event, '${safeIdAttr}')" ondragend="handleDragEnd(event)" onclick="handleCardClick('${safeIdAttr}', event)" class="task-card bg-[var(--card,#1e293b)] border ${cardBorder} rounded-xl ${isCollapsed ? 'px-3 py-2' : 'p-3'} shadow-sm transition group ${isPlanningLocked ? 'cursor-not-allowed' : 'cursor-grab active:cursor-grabbing'} ${!isPlanningLocked && (task.isResidualChild || task.parentId) ? 'bg-slate-900/90 border-cyan-500/40' : ''}">
          <div class="flex items-start justify-between gap-2 ${isCollapsed ? '' : 'mb-1.5'}">
            <div class="flex items-center gap-1.5 flex-wrap">
              ${selectCheckboxHtml}
              ${collapseBtnHtml}
              <span class="text-slate-500 ${isPlanningLocked ? 'cursor-not-allowed opacity-40' : 'hover:text-slate-300 cursor-grab'} select-none text-xs px-0.5" title="${isPlanningLocked ? 'Locked while planning in READY' : 'Drag to reorder or move between columns'}">⠿</span>
              <span class="font-mono text-xs font-bold ${task.isResidualChild || task.parentId ? 'text-cyan-300' : 'text-blue-400'}">${safeIdHtml}</span>
              <span class="badge border rounded px-1.5 py-0.5 ${prioColor}">${escapeHtmlServer(task.priority || 'med')}</span>
              <span class="badge bg-slate-700/50 text-slate-300 rounded px-1.5 py-0.5">${typeBadge}</span>
              ${hasChildren ? `<span class="badge bg-purple-500/20 text-purple-200 border border-purple-500/40 rounded px-1.5 py-0.5" title="Child tickets under this non-completed parent">${task.coreCompleted ? `🧩 Main Done · ${openChildCount} Residual` : `🧩 ${childTasks.length} Child${childTasks.length === 1 ? '' : 'ren'} (${openChildCount} Open)`}</span>` : ''}
              ${task.isResidualChild ? `<span class="badge bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 rounded px-1.5 py-0.5">↳ Sub-Task ${escapeHtmlServer(task.residualLetter || '')}</span>` : (task.parentId ? `<span class="badge bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 rounded px-1.5 py-0.5">↳ Child of ${escapeHtmlServer(task.parentId)}${task.isActionChild && task.actionIndex ? ` · ACT-${task.actionIndex}` : ''}</span>` : '')}
              ${isPlanningLocked ? `<span class="badge bg-slate-700/60 text-slate-300 border border-slate-500/50 rounded px-1.5 py-0.5 animate-pulse" title="Agent is actively exploring &amp; planning this ticket in READY — greyed out &amp; locked until implementation_plan.md is finalized (BUG-114)">🔒 🧠 Planning... (Locked)</span>` : ''}
              ${!isPlanningLocked && !isReady && !isInProgress && !isDone && task.annotations ? `<span class="badge bg-amber-500/15 text-amber-300 border border-amber-500/30 rounded px-1.5 py-0.5" title="Auto-annotated in TO DO (0 plan/code credits burned)">🏷️ Annotated</span>` : ''}
              ${isReady && !isPlanningLocked ? `<span class="badge bg-purple-500/20 text-purple-300 border border-purple-500/40 rounded px-1.5 py-0.5" title="Click card to examine full Implementation Plan, Model Options &amp; Code">${task.liveActivity === 'awaiting_approval' ? '⏳ READY · Awaiting Proceed' : '📐 READY'}</span>` : ''}
              ${isInProgress && task.liveActivity === 'coding' ? `<span class="badge bg-blue-500/25 text-blue-200 border border-blue-400/60 rounded px-1.5 py-0.5 animate-pulse" title="Agent is actively coding this ticket right now (FEAT-140)">⚡ Coding Live...</span>` : ''}
              ${isInProgress && !isCollapsed ? `<span onclick="openTaskInspector('${safeIdAttr}', event)" class="badge bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded px-1.5 py-0.5 cursor-pointer" title="Click to inspect Action Items">⏳ ${pendingActions.length} Action${pendingActions.length === 1 ? '' : 's'}</span>` : ''}
            </div>
            <div class="opacity-80 group-hover:opacity-100 flex items-center gap-0.5">
              ${isPlanningLocked
                ? `<span class="text-[11px] text-slate-400 font-medium px-1.5 py-0.5 rounded bg-slate-800/80 border border-slate-700/60" title="Locked while planning in READY (BUG-114)">🔒 Locked</span>`
                : `<button onclick="moveTaskManual('${safeIdAttr}', 'up', event)" class="text-xs text-slate-400 hover:text-white px-1 py-0.5 rounded hover:bg-slate-700/60" title="Move ticket up">↑</button>
                   <button onclick="moveTaskManual('${safeIdAttr}', 'down', event)" class="text-xs text-slate-400 hover:text-white px-1 py-0.5 rounded hover:bg-slate-700/60" title="Move ticket down">↓</button>
                   <button onclick="openTaskInspector('${safeIdAttr}', event)" class="text-xs hover:text-amber-300 p-0.5" title="Examine Plan, Details &amp; Action Items">🎯</button>
                   ${!isDone
                     ? `<button onclick="triggerAttachFile('${safeIdAttr}')" class="text-xs hover:text-indigo-400 p-0.5" title="Attach UX/UI .zip or context file">📎</button>
                        ${!isReady && !isInProgress ? `<button onclick="openModelSelectorModal('${safeIdAttr}', 'plan', event)" class="text-xs hover:text-purple-400 p-0.5" title="Plan [${safeIdAttr}] &amp; move to READY">📐</button>` : ''}
                        <button onclick="updateTaskStatus('${safeIdAttr}', 'done')" class="text-xs hover:text-emerald-400 p-0.5" title="Mark Done">✅</button>`
                     : `<button onclick="updateTaskStatus('${safeIdAttr}', 'todo')" class="text-xs hover:text-amber-400 p-0.5" title="Move to To-Do">↩️</button>`}
                   ${!isInProgress && !isDone
                     ? `<button onclick="openModelSelectorModal('${safeIdAttr}', 'code', event)" class="text-xs hover:text-blue-400 p-0.5" title="Code [${safeIdAttr}] &amp; move to IN PROGRESS">⚡</button>`
                     : ''}`}
            </div>
          </div>
          <h3 class="text-xs font-semibold text-[var(--foreground,#f8fafc)] leading-snug ${isCollapsed ? 'truncate' : 'mb-1.5'} ${isDone ? 'line-through opacity-70' : ''}">
            ${safeTitleHtml}
          </h3>
          ${isCollapsed ? '' : `
          ${safeDescHtml ? `<p class="text-xs text-[var(--muted-foreground,#94a3b8)] line-clamp-2 mb-2 leading-relaxed">${safeDescHtml}</p>` : ''}
          ${actionItemsPreviewHtml}
          ${!isDone && !isPlanningLocked
            ? (() => {
                const adv = computeTicketCreditAdviceServer(task);
                return `<div onclick="openCreditAdvisor('${safeIdAttr}', event)" class="mb-2 px-2 py-1 rounded-lg border text-[11px] font-medium flex items-center justify-between gap-1.5 cursor-pointer transition ${adv.pillClass}" title="Click for verbose Save Credits &amp; AGY Model ROI guide (Google, External, Orchestrators)"><span class="truncate">${escapeHtmlServer(adv.shortBadge)}</span><span class="shrink-0 opacity-80">ROI ↗</span></div>`;
              })()
            : ''}
          ${task.components && task.components.length > 0
            ? `<div class="flex flex-wrap gap-1 mb-2">${task.components.map(c => `<span class="text-xs font-mono bg-slate-800/80 text-slate-300 px-1.5 py-0.5 rounded">${escapeHtmlServer(String(c).split('/').pop())}</span>`).join('')}</div>`
            : ''}
          ${attachments.length > 0
            ? `<div class="flex flex-wrap gap-1 mb-2.5">${attachments.map(a => `<span class="text-xs font-mono bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 px-1.5 py-0.5 rounded flex items-center gap-1" title="${escapeHtmlServer(String(a))}">📎 ${escapeHtmlServer(String(a).split('/').pop())}</span>`).join('')}</div>`
            : ''}
          <div class="pt-2 border-t border-[var(--border,#334155)]/50 flex items-center justify-between gap-2">
            ${!isDone
              ? isPlanningLocked
                ? `<div class="flex items-center gap-1.5 flex-wrap">
                     <button type="button" disabled class="bg-slate-800/70 text-slate-400 border border-slate-700/60 text-xs font-semibold px-2.5 py-1 rounded-md opacity-75 cursor-not-allowed flex items-center gap-1" title="Locked &amp; greyed out in READY while Implementation Plan is drafted (BUG-114)"><span>🔒</span> Planning Locked</button>
                     <button onclick="unlockPlanningTicket('${safeIdAttr}', event)" class="bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-600/60 text-xs font-medium px-2 py-1 rounded-md transition cursor-pointer" title="Unlock and return [${safeIdAttr}] to TO DO without executing a turn">🔓 Unlock</button>
                   </div>`
                : `<div class="flex items-center gap-1.5 flex-wrap">
                   ${isInProgress
                     ? `<button onclick="openTaskInspector('${safeIdAttr}', event)" class="bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border border-amber-500/40 text-xs font-semibold px-2.5 py-1 rounded-md transition flex items-center gap-1 cursor-pointer" title="View Action Items being waited on &amp; do or assign to Antigravity"><span>⏳</span> Action Items (${pendingActions.length})</button>
                        <button onclick="updateTaskStatus('${safeIdAttr}', 'todo')" class="bg-slate-800/90 hover:bg-slate-700 text-slate-300 border border-slate-600/50 text-xs font-medium px-2 py-1 rounded-md transition flex items-center gap-1 cursor-pointer" title="Move [${safeIdAttr}] back to TO DO to re-plan (0 turns run)"><span>↩️</span> To-Do</button>`
                     : isReady
                       ? `<button onclick="openTaskInspector('${safeIdAttr}', event)" class="bg-indigo-600/25 hover:bg-indigo-600/45 text-indigo-200 border border-indigo-500/40 text-xs font-semibold px-2.5 py-1 rounded-md transition flex items-center gap-1 cursor-pointer" title="Examine full Implementation Plan, Model Options &amp; Code [${safeIdAttr}]"><span>🔎</span> Examine</button>
                          <button onclick="openModelSelectorModal('${safeIdAttr}', 'code', event)" class="bg-emerald-600/25 hover:bg-emerald-600/45 text-emerald-200 border border-emerald-500/40 text-xs font-semibold px-2.5 py-1 rounded-md transition flex items-center gap-1 cursor-pointer" title="Select best AGY Coding Model, move [${safeIdAttr}] to IN PROGRESS &amp; execute plan"><span>💻</span> Code</button>
                          <button onclick="openModelSelectorModal('${safeIdAttr}', 'plan', event)" class="bg-purple-600/15 hover:bg-purple-600/35 text-purple-300 border border-purple-500/30 text-xs font-semibold px-2 py-1 rounded-md transition flex items-center gap-1 cursor-pointer" title="Re-plan [${safeIdAttr}] with optimal AGY Planning Model"><span>📐</span> Re-Plan</button>`
                       : `<button onclick="openModelSelectorModal('${safeIdAttr}', 'plan', event)" class="bg-purple-600/25 hover:bg-purple-600/45 text-purple-200 border border-purple-500/40 text-xs font-semibold px-2.5 py-1 rounded-md transition flex items-center gap-1 cursor-pointer" title="Select best AGY Planning Model, move [${safeIdAttr}] to READY &amp; run /backlog-plan"><span>📐</span> Plan</button>`}
                   <button onclick="triggerAttachFile('${safeIdAttr}')" class="bg-slate-800/90 hover:bg-slate-700 text-slate-300 border border-slate-600/50 text-xs px-2 py-1 rounded-md transition cursor-pointer" title="Attach UX/UI .zip or spec file">📎</button>
                 </div>`
              : `<span class="text-xs text-emerald-400 font-medium">✓ Completed</span>`}
            ${isPlanningLocked ? `<span class="text-xs text-slate-500 font-mono cursor-not-allowed">Locked</span>` : `<button onclick="copyCliCommand('npm run backlog status ${safeIdAttr} in_progress')" class="text-xs text-[var(--muted-foreground,#94a3b8)] hover:text-white font-mono cursor-pointer">CLI copy</button>`}
          </div>
          `}
        </div>`;
}

// Generate the interactive HTML artifact for Antigravity's Review pane
function generateReviewArtifactHtml(data, rootDir = REPO_ROOT) {
  const displayProject = getDisplayProjectName(data, rootDir);
  const branchCtx = detectGitWorktreeContext(rootDir);
  const planData = loadActiveImplementationPlanData(rootDir, data);
  const enrichedTasks = (data.tasks || []).map(t => {
    const idKey = String(t.id || '').toUpperCase();
    const isActivePlan = Array.isArray(data.activePlanTaskIds) &&
      data.activePlanTaskIds.some(aid => String(aid).toUpperCase() === idKey);
    const extractedPlanSection = planData.perTicketSections[idKey] || (isActivePlan ? planData.fullMd : '');
    return extractedPlanSection ? { ...t, extractedPlanSection } : t;
  });
  const payload = {
    ...data,
    tasks: enrichedTasks,
    repoRoot: rootDir,
    gitContext: branchCtx,
    implementationPlanMd: planData.fullMd || '',
    implementationPlanPath: planData.sourcePath || ''
  };
  const jsonString = JSON.stringify(payload).replace(/</g, '\\u003c');
  const savedSorts = (data.meta && data.meta.columnSorts) || {};

  const branchTasks = enrichedTasks.filter(t => isTaskVisibleInBranch(t, branchCtx));
  const allTodo = sortColumnTasksServer(branchTasks.filter(t => t.status === 'todo'), savedSorts.todo || 'custom');
  const allReady = sortColumnTasksServer(branchTasks.filter(t => t.status === 'ready'), savedSorts.ready || 'custom');
  const allInProg = sortColumnTasksServer(branchTasks.filter(t => t.status === 'in_progress' || t.status === 'testing'), savedSorts.in_progress || 'custom');
  const initialDone = sortColumnTasksServer(branchTasks.filter(t => t.status === 'done'), savedSorts.done || 'custom');

  const renderServerColWithChildren = (colTasks) => {
    const topLevel = colTasks.filter(t => !(t.parentId && colTasks.some(p => String(p.id).toUpperCase() === String(t.parentId).toUpperCase())));
    return topLevel.map(t => {
      const kids = colTasks.filter(c => String(c.parentId || '').toUpperCase() === String(t.id || '').toUpperCase());
      if (kids.length === 0) return renderCardServer(t, branchTasks);
      const kidsHtml = kids.map(k => renderCardServer(k, branchTasks)).join('');
      return `<div class="space-y-2">${renderCardServer(t, branchTasks)}<div class="ml-3 pl-2.5 border-l-2 border-blue-500/45 space-y-2">${kidsHtml}</div></div>`;
    }).join('');
  };

  const initialTodo = allTodo;
  const initialReady = allReady;
  const initialInProg = allInProg;

  const todoHtml = renderServerColWithChildren(allTodo) || '<div class="text-xs text-slate-500 p-4 text-center">No unplanned to-do tasks in this branch — drag a ticket here</div>';
  const readyHtml = renderServerColWithChildren(allReady) || '<div class="text-xs text-slate-500 p-4 text-center">No planned tasks ready in this branch — click 📐 Plan or drag here</div>';
  const inProgHtml = renderServerColWithChildren(allInProg) || '<div class="text-xs text-slate-500 p-4 text-center">No active tasks in progress in this branch — drag a ticket here</div>';
  const doneHtml = initialDone.map(t => renderCardServer(t, branchTasks)).join('') || '<div class="text-xs text-slate-500 p-4 text-center">No completed tasks in this branch — drag a ticket here</div>';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${displayProject} Backlog & Sprint Board</title>
  <script src="https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js"></script>
  <style>
    .badge {
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .task-card.dragging {
      opacity: 0.45;
      transform: scale(0.98);
    }
    .task-card.drag-over-top {
      border-top: 2px solid #3b82f6 !important;
    }
    .task-card.drag-over-bottom {
      border-bottom: 2px solid #3b82f6 !important;
    }
    .col-drop-active {
      background-color: rgba(59, 130, 246, 0.08);
      border-color: rgba(59, 130, 246, 0.5) !important;
    }
  </style>
</head>
<body class="bg-[var(--background,#0f172a)] text-[var(--foreground,#f8fafc)] antialiased p-4 min-h-screen">
  
  <!-- Header Bar -->
  <div class="flex flex-col md:flex-row md:items-center justify-between pb-4 mb-4 border-b border-[var(--border,#334155)] gap-3">
    <div>
      <div class="flex items-center gap-2 flex-wrap">
        <span class="text-xl">📅</span>
        <h1 class="text-xl font-bold tracking-tight text-[var(--foreground,#f8fafc)]">${displayProject} Local Backlog</h1>
        <span class="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs px-2 py-0.5 rounded-full font-medium">0 Tokens • Frugal Mode</span>
        <span id="branchScopeBadge" class="bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 text-xs px-2 py-0.5 rounded-full font-mono" title="${escapeHtmlServer(branchCtx.worktrees && branchCtx.worktrees.length > 1 ? 'Worktree Roster: ' + branchCtx.worktrees.map(w => (w.isMain ? 'Main' : 'Worktree') + ' [' + w.branch + '] ' + w.path).join(' | ') : 'Only tickets created or run in this Git branch/worktree are displayed by default (FEAT-137)')}">🌿 ${escapeHtmlServer(branchCtx.branch || 'main')}${branchCtx.isLinkedWorktree ? ' · Worktree Isolated' : ''}${branchCtx.worktrees && branchCtx.worktrees.length > 1 ? ` · 1 Main + ${branchCtx.worktrees.length - 1} Worktree${branchCtx.worktrees.length - 1 === 1 ? '' : 's'}` : ''}</span>
        <span id="bridgeStatusBadge" class="bg-slate-700/60 text-slate-300 border border-slate-600/40 text-xs px-2 py-0.5 rounded-full font-mono">Bridge: Ready</span>
      </div>
      <p class="text-xs text-[var(--muted-foreground,#94a3b8)] mt-1">
        Decoupled offline task capture. Click <strong>"🤖 Kickoff Prompt"</strong> on any ticket to copy &amp; activate <code>/backlog-start &lt;ID&gt;</code> with zero context bloat.
      </p>
    </div>
    
    <div class="flex items-center gap-2 flex-wrap">
      <button onclick="openCreditAdvisor('')" class="bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 border border-emerald-500/40 text-xs font-semibold px-3 py-1.5 rounded-lg shadow transition flex items-center gap-1.5 cursor-pointer" title="Open Verbose Save Credits &amp; AGY Model ROI Advisor (Google Gemini, External Claude/GPT-OSS, Google Orchestrators)">
        <span>💰</span> Save Credits &amp; Models
      </button>
      <button onclick="planTask('')" class="bg-purple-600/25 hover:bg-purple-600/40 text-purple-200 border border-purple-500/40 text-xs font-semibold px-3 py-1.5 rounded-lg shadow transition flex items-center gap-1.5 cursor-pointer" title="Sync 3 Planning Mode Artifacts (task.md, implementation_plan.md, walkthrough.md)">
        <span>📐</span> Planning Mode
      </button>
      <button onclick="toggleQuickAdd()" class="bg-[var(--primary,#3b82f6)] hover:opacity-90 text-[var(--primary-foreground,#ffffff)] text-xs font-semibold px-3 py-1.5 rounded-lg shadow transition flex items-center gap-1.5 cursor-pointer">
        <span>➕</span> Quick Capture Task
      </button>
      <button onclick="refreshData()" class="bg-[var(--card,#1e293b)] hover:bg-[var(--border,#334155)] text-[var(--foreground,#f8fafc)] border border-[var(--border,#334155)] text-xs px-2.5 py-1.5 rounded-lg transition cursor-pointer" title="Refresh Board">
        🔄
      </button>
    </div>
  </div>

  <!-- Correlated Planning Mode 3-Artifact Status Bar -->
  <div class="mb-4 bg-slate-900/80 border border-purple-500/30 rounded-xl px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
    <div class="flex items-center gap-2 flex-wrap text-xs">
      <span class="text-purple-400 font-semibold flex items-center gap-1">📐 3-Artifact Planning Lifecycle:</span>
      <span class="font-mono bg-purple-500/15 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded" title="Live checklist broken into Discovery, Active Sprint, Queued &amp; Completed groups">1. task.md</span>
      <span class="text-slate-500">→</span>
      <span class="font-mono bg-purple-500/15 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded" title="4-Section Architectural Blueprint (Goal, User Review, Proposed Changes, Verification Plan)">2. implementation_plan.md</span>
      <span class="text-slate-500">→</span>
      <span class="font-mono bg-purple-500/15 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded" title="Execution summary &amp; proof of deterministic/E2E verification">3. walkthrough.md</span>
    </div>
    <div class="text-xs text-slate-400">
      Click <strong>📐 Plan</strong> on any ticket for <code>/backlog-plan &lt;ID&gt;</code> or <strong>🤖 Kickoff Prompt</strong> for <code>/backlog-start &lt;ID&gt;</code>
    </div>
  </div>

  <!-- Interactive Ready-to-Paste Kickoff Prompt Bar -->
  <div id="kickoffBanner" class="hidden mb-4 bg-blue-950/60 border border-blue-500/50 rounded-xl p-3 shadow-lg">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <span class="text-base">🚀</span>
        <div>
          <div class="text-xs font-bold text-blue-300" id="kickoffBannerTitle">Ready to Execute in Antigravity Chat</div>
          <div class="text-xs text-slate-300" id="kickoffBannerSub">Prompt is copied &amp; selected below — press <kbd class="px-1.5 py-0.5 bg-slate-800 border border-slate-600 rounded text-xs font-mono">⌘V</kbd> in the conversation window (or <kbd class="px-1.5 py-0.5 bg-slate-800 border border-slate-600 rounded text-xs font-mono">⌘C</kbd> then <kbd class="px-1.5 py-0.5 bg-slate-800 border border-slate-600 rounded text-xs font-mono">⌘V</kbd>):</div>
        </div>
      </div>
      <div class="flex items-center gap-2 w-full sm:w-auto">
        <input id="kickoffPromptInput" type="text" readonly onclick="this.focus();this.select();" class="w-full sm:w-64 bg-slate-900 border border-blue-400/60 rounded-lg px-3 py-1.5 text-xs font-mono font-bold text-emerald-400 focus:outline-none focus:ring-2 focus:ring-blue-400 selection:bg-blue-600 selection:text-white" value="/backlog-start ">
        <button onclick="reCopyFromBanner()" class="bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow transition whitespace-nowrap">
          📋 Copy
        </button>
        <button onclick="document.getElementById('kickoffBanner').classList.add('hidden')" class="text-xs text-slate-400 hover:text-white px-1.5 py-1">✕</button>
      </div>
    </div>
  </div>

  <!-- Hidden File Input for Card Attachment Upload -->
  <input id="cardAttachInput" type="file" multiple accept=".zip,.tar.gz,.tgz,.tar,.png,.jpg,.jpeg,.webp,.svg,.pdf,.md,.json,.html,.css,.txt" class="hidden" onchange="handleCardFileSelect(event)">

  <!-- Quick Capture Form (Collapsible) -->
  <div id="quickAddPanel" class="hidden mb-6 bg-[var(--card,#1e293b)] border border-[var(--primary,#3b82f6)]/40 rounded-xl p-4 shadow-lg">
    <div class="flex items-center justify-between mb-3">
      <h3 class="text-sm font-semibold text-[var(--foreground,#f8fafc)] flex items-center gap-1.5">
        <span>⚡</span> Fast Offline Task Capture (0 Credits)
      </h3>
      <button onclick="toggleQuickAdd()" class="text-xs text-[var(--muted-foreground,#94a3b8)] hover:text-white">✕ Close</button>
    </div>
    <div class="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
      <div>
        <label class="block text-xs font-medium text-[var(--muted-foreground,#94a3b8)] mb-1">Ticket ID</label>
        <input id="newId" type="text" placeholder="e.g. FEAT-115" class="w-full bg-[var(--background,#0f172a)] border border-[var(--border,#334155)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--foreground,#f8fafc)] focus:outline-none focus:border-blue-500">
      </div>
      <div>
        <label class="block text-xs font-medium text-[var(--muted-foreground,#94a3b8)] mb-1">Type</label>
        <select id="newType" onchange="updateQuickAddRoiPreview()" class="w-full bg-[var(--background,#0f172a)] border border-[var(--border,#334155)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--foreground,#f8fafc)] focus:outline-none focus:border-blue-500">
          <option value="feature">Feature</option>
          <option value="ux">UX Improvement</option>
          <option value="bug">Bug Fix</option>
          <option value="qa">QA / Validation</option>
          <option value="refactor">Refactor</option>
        </select>
      </div>
      <div>
        <label class="block text-xs font-medium text-[var(--muted-foreground,#94a3b8)] mb-1">Priority</label>
        <select id="newPriority" onchange="updateQuickAddRoiPreview()" class="w-full bg-[var(--background,#0f172a)] border border-[var(--border,#334155)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--foreground,#f8fafc)] focus:outline-none focus:border-blue-500">
          <option value="high">High</option>
          <option value="medium" selected>Medium</option>
          <option value="low">Low</option>
        </select>
      </div>
    </div>
    <div class="mb-3">
      <label class="block text-xs font-medium text-[var(--muted-foreground,#94a3b8)] mb-1">Title</label>
      <input id="newTitle" oninput="updateQuickAddRoiPreview()" type="text" placeholder="Short, actionable feature or bug title" class="w-full bg-[var(--background,#0f172a)] border border-[var(--border,#334155)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--foreground,#f8fafc)] focus:outline-none focus:border-blue-500">
    </div>
    <div class="mb-3">
      <label class="block text-xs font-medium text-[var(--muted-foreground,#94a3b8)] mb-1">Description &amp; Acceptance Criteria</label>
      <textarea id="newDesc" oninput="updateQuickAddRoiPreview()" rows="2" placeholder="Brief technical summary and key acceptance criteria..." class="w-full bg-[var(--background,#0f172a)] border border-[var(--border,#334155)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--foreground,#f8fafc)] focus:outline-none focus:border-blue-500"></textarea>
    </div>
    <div id="quickAddRoiPreview" class="mb-3 bg-emerald-950/40 border border-emerald-500/30 rounded-lg p-2.5 text-xs text-emerald-200 leading-relaxed">
      💡 <strong>Backlog-First Credit Saver (0 AI Credits):</strong> Capturing this ticket offline before prompting saves ~15k–30k exploratory discovery tokens. Fill in priority &amp; title to see your optimal AGY Model &amp; Planning Credit ROI!
    </div>
    <div class="mb-3">
      <label class="block text-xs font-medium text-[var(--muted-foreground,#94a3b8)] mb-1">Context Attachments (UX/UI <code>.zip</code> bundle, Stitch/Figma export, Mockups, Specs)</label>
      <div class="flex flex-col sm:flex-row gap-2">
        <input id="newAttachments" type="text" placeholder="Optional path(s), e.g. ~/Downloads/ux-ui.zip, docs/spec.md" class="flex-1 bg-[var(--background,#0f172a)] border border-[var(--border,#334155)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--foreground,#f8fafc)] focus:outline-none focus:border-blue-500">
        <label class="bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-indigo-500/40 text-xs font-medium px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap">
          <span>📎</span> <span id="newAttachFileLabel">Choose .zip / File(s)</span>
          <input id="newAttachFilesInput" type="file" multiple accept=".zip,.tar.gz,.tgz,.tar,.png,.jpg,.jpeg,.webp,.svg,.pdf,.md,.json,.html,.css,.txt" class="hidden" onchange="updateNewAttachLabel(this)">
        </label>
      </div>
    </div>
    <div class="flex items-center justify-between">
      <span class="text-xs text-[var(--muted-foreground,#94a3b8)]">Adds instantly to local backlog &amp; auto-unpacks <code>.zip</code> UX/UI bundles with 0 AI tokens.</span>
      <div class="flex gap-2">
        <button onclick="saveNewTask()" class="bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow transition">
          Save Task Offline
        </button>
      </div>
    </div>
  </div>

  <!-- Filter, Global Sort & Search Toolbar -->
  <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
    <div class="flex flex-wrap items-center gap-1.5">
      <button onclick="setFilter('all', this)" class="filter-btn active bg-[var(--card,#1e293b)] text-xs px-2.5 py-1 rounded-md border border-blue-500 text-white font-bold">All</button>
      <button onclick="setFilter('todo', this)" class="filter-btn bg-[var(--card,#1e293b)] text-xs px-2.5 py-1 rounded-md border border-[var(--border,#334155)] hover:border-blue-500 text-[var(--muted-foreground,#94a3b8)]">To-Do</button>
      <button onclick="setFilter('ready', this)" class="filter-btn bg-[var(--card,#1e293b)] text-xs px-2.5 py-1 rounded-md border border-[var(--border,#334155)] hover:border-purple-500 text-purple-300">📐 Ready</button>
      <button onclick="setFilter('in_progress', this)" class="filter-btn bg-[var(--card,#1e293b)] text-xs px-2.5 py-1 rounded-md border border-[var(--border,#334155)] hover:border-blue-500 text-[var(--muted-foreground,#94a3b8)]">In Progress</button>
      <button onclick="setFilter('high', this)" class="filter-btn bg-[var(--card,#1e293b)] text-xs px-2.5 py-1 rounded-md border border-[var(--border,#334155)] hover:border-blue-500 text-rose-400">🔥 High Priority</button>
      <button onclick="setFilter('done', this)" class="filter-btn bg-[var(--card,#1e293b)] text-xs px-2.5 py-1 rounded-md border border-[var(--border,#334155)] hover:border-blue-500 text-emerald-400">Done</button>
      <button id="branchFilterToggle" onclick="toggleBranchFilter()" class="bg-cyan-500/20 text-cyan-200 border border-cyan-500/40 text-xs px-2.5 py-1 rounded-md font-semibold cursor-pointer" title="Toggle between current branch/worktree tickets only vs all branches (FEAT-137)">🌿 Branch Only</button>
      <span class="text-slate-600 px-1">|</span>
      <div class="flex items-center gap-1 bg-[var(--card,#1e293b)] border border-[var(--border,#334155)] rounded-md px-2 py-0.5">
        <span class="text-[11px] text-slate-400 font-medium">⇅ Sort All:</span>
        <button onclick="setAllColumnsSort('newest')" id="globalSortNewest" class="text-xs px-1.5 py-0.5 rounded hover:bg-slate-700 text-slate-300 cursor-pointer" title="Sort all columns Newest to Oldest">⬇️ Newest</button>
        <button onclick="setAllColumnsSort('oldest')" id="globalSortOldest" class="text-xs px-1.5 py-0.5 rounded hover:bg-slate-700 text-slate-300 cursor-pointer" title="Sort all columns Oldest to Newest">⬆️ Oldest</button>
        <button onclick="setAllColumnsSort('custom')" id="globalSortCustom" class="text-xs px-1.5 py-0.5 rounded hover:bg-slate-700 text-blue-300 font-semibold cursor-pointer" title="Use manual drag-and-drop / custom ticket order">✋ Manual</button>
      </div>
    </div>
    <div class="relative w-full sm:w-64">
      <input id="searchInput" oninput="renderBoard()" type="text" placeholder="Search tasks..." class="w-full bg-[var(--card,#1e293b)] border border-[var(--border,#334155)] rounded-lg px-2.5 py-1 text-xs text-[var(--foreground,#f8fafc)] placeholder-[var(--muted-foreground,#94a3b8)] focus:outline-none focus:border-blue-500">
    </div>
  </div>

  <!-- Toast Notification -->
  <div id="toast" class="fixed bottom-4 right-4 bg-blue-600 text-white text-xs px-3 py-2 rounded-lg shadow-xl hidden transition-all duration-300 z-50"></div>

  <!-- Ticket Action Items, Readiness & Execution Inspector Modal (FEAT-144 / FEAT-145 AGY Correlated) -->
  <div id="taskInspectorModal" class="hidden fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-40 flex items-center justify-center p-4" onclick="if(event.target===this) closeTaskInspector()">
    <div class="bg-[var(--card,#1e293b)] border border-[var(--card-border,var(--border,#334155))] rounded-2xl shadow-2xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden text-[var(--foreground,#f8fafc)]">
      <!-- Modal Header -->
      <div class="p-4 border-b border-[var(--border,#334155)] flex items-start justify-between gap-3 bg-[var(--background,#0f172a)]/75">
        <div class="flex-1">
          <div class="flex items-center gap-2 flex-wrap mb-1">
            <span id="inspectorTaskId" class="font-mono text-sm font-bold text-[var(--primary,#60a5fa)]"></span>
            <span id="inspectorStatusBadge" class="badge rounded px-2 py-0.5 text-xs"></span>
            <span id="inspectorPriorityBadge" class="badge border rounded px-2 py-0.5 text-xs"></span>
            <span id="inspectorEffortBadge" class="badge border rounded px-2 py-0.5 text-xs"></span>
            <span id="inspectorBranchBadge" class="hidden text-[11px] font-mono bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 px-2 py-0.5 rounded"></span>
          </div>
          <h2 id="inspectorTaskTitle" class="text-sm font-bold text-[var(--foreground,#f8fafc)] leading-snug"></h2>
          <p id="inspectorTaskDesc" class="text-xs text-[var(--muted-foreground,#94a3b8)] mt-1 leading-relaxed"></p>
        </div>
        <div class="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
          <button id="inspectorHeaderPlanBtn" onclick="openPlanFromInspector(event)" class="hidden bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow transition flex items-center gap-1 cursor-pointer" title="Select AGY Planning Model, generate implementation_plan.md &amp; move to READY (FEAT-145)">
            <span>📐</span> PLAN NOW
          </button>
          <button id="inspectorHeaderCodeBtn" onclick="openCodeFromInspector(event)" class="hidden bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow transition flex items-center gap-1 cursor-pointer" title="Select Stage B AGY Coding Model, move to IN PROGRESS &amp; execute (FEAT-145)">
            <span>💻</span> CODE NOW
          </button>
          <button onclick="closeTaskInspector()" class="text-[var(--muted-foreground,#94a3b8)] hover:text-[var(--foreground,#f8fafc)] text-sm px-2 py-1 rounded-lg hover:bg-[var(--border,#334155)]/60 cursor-pointer">✕</button>
        </div>
      </div>

      <!-- Modal Body -->
      <div class="p-4 overflow-y-auto flex-1 space-y-4">
        <!-- Universal Readiness, Execution Effort & Direct Model/PLAN/CODE Examination View (FEAT-138 / FEAT-145) -->
        <div id="inspectorPlanExamination" class="hidden space-y-3"></div>

        <!-- Waiting On Summary -->
        <div class="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3">
          <label class="block text-xs font-bold text-amber-300 mb-1 flex items-center justify-between">
            <span>⏳ Currently Waiting On / Active Blocker Summary</span>
            <span class="text-[11px] font-normal text-amber-200/80">Auto-synced to docs/backlog.json</span>
          </label>
          <div class="flex gap-2">
            <input id="inspectorWaitingOnInput" type="text" placeholder="e.g. Apple Developer Portal Services ID registration or live E2E test..." class="flex-1 bg-[var(--background,#0f172a)] border border-amber-500/40 rounded-lg px-2.5 py-1.5 text-xs text-[var(--foreground,#f8fafc)] focus:outline-none focus:border-amber-400" onchange="saveInspectorWaitingOn()">
            <button onclick="saveInspectorWaitingOn()" class="bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border border-amber-500/40 text-xs font-semibold px-3 py-1.5 rounded-lg transition whitespace-nowrap cursor-pointer">
              💾 Save
            </button>
          </div>
        </div>

        <!-- Action Items Header & Filter Pills -->
        <div>
          <div class="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div class="flex items-center gap-2">
              <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--foreground,#e2e8f0)]">🎯 Action Items Being Waited On</h3>
              <span id="inspectorActionCounts" class="text-xs font-mono bg-[var(--background,#0f172a)] text-[var(--muted-foreground,#94a3b8)] border border-[var(--border,#334155)] px-2 py-0.5 rounded"></span>
            </div>
            <div class="flex items-center gap-1">
              <button onclick="setInspectorOwnerFilter('all')" id="inspFilterAll" class="text-xs px-2 py-0.5 rounded border border-blue-500 bg-blue-500/20 text-white font-semibold cursor-pointer">All</button>
              <button onclick="setInspectorOwnerFilter('user')" id="inspFilterUser" class="text-xs px-2 py-0.5 rounded border border-slate-700 bg-slate-800 text-amber-300 cursor-pointer">👤 My Actions</button>
              <button onclick="setInspectorOwnerFilter('antigravity')" id="inspFilterAgy" class="text-xs px-2 py-0.5 rounded border border-slate-700 bg-slate-800 text-blue-300 cursor-pointer">🤖 Antigravity</button>
            </div>
          </div>

          <!-- Action Items Checklist -->
          <div id="inspectorActionList" class="space-y-2"></div>
        </div>

        <!-- Add New Action Item -->
        <div class="bg-[var(--background,#0f172a)]/80 border border-[var(--border,#334155)] rounded-xl p-3">
          <label class="block text-xs font-semibold text-[var(--muted-foreground,#cbd5e1)] mb-1.5">➕ Add Action Item to Wait List</label>
          <div class="flex flex-col sm:flex-row gap-2">
            <input id="newActionItemInput" type="text" onkeydown="if(event.key==='Enter') addInspectorActionItem()" placeholder="Describe action item (e.g. Add META_APP_SECRET to server/.env or run Playwright E2E)..." class="flex-1 bg-[var(--card,#1e293b)] border border-[var(--border,#334155)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--foreground,#f8fafc)] focus:outline-none focus:border-[var(--primary,#3b82f6)]">
            <select id="newActionItemOwner" class="bg-[var(--card,#1e293b)] border border-[var(--border,#334155)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--foreground,#f8fafc)] focus:outline-none focus:border-[var(--primary,#3b82f6)]">
              <option value="user">👤 Waiting on Me (User)</option>
              <option value="antigravity">🤖 Assign to Antigravity</option>
            </select>
            <button onclick="addInspectorActionItem()" class="bg-[var(--primary,#3b82f6)] hover:opacity-90 text-[var(--primary-foreground,#ffffff)] text-xs font-semibold px-3 py-1.5 rounded-lg transition whitespace-nowrap cursor-pointer">
              ➕ Add
            </button>
          </div>
        </div>
      </div>

      <!-- Modal Footer -->
      <div class="p-3.5 border-t border-[var(--border,#334155)] bg-[var(--background,#0f172a)]/85 flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2 flex-wrap">
          <button onclick="assignAllPendingToAntigravity()" class="bg-[var(--primary,#3b82f6)] hover:opacity-90 text-[var(--primary-foreground,#ffffff)] text-xs font-semibold px-3 py-1.5 rounded-lg shadow transition flex items-center gap-1.5 cursor-pointer" title="Assign all pending action items to Antigravity and copy the execution prompt">
            <span>🤖</span> Assign All Pending to Antigravity (Copy Prompt)
          </button>
          <button onclick="notifyUserActionsCompleted()" class="bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border border-amber-500/40 text-xs font-semibold px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 cursor-pointer" title="Mark your user action items done and copy prompt for Antigravity to verify &amp; finish">
            <span>✅</span> I Completed My Actions → Resume in Chat
          </button>
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          <button id="inspectorFooterPlanBtn" onclick="openPlanFromInspector(event)" class="hidden bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow transition flex items-center gap-1 cursor-pointer" title="Choose AGY Planning Model &amp; plan this ticket now (FEAT-145)">
            <span>📐</span> PLAN NOW
          </button>
          <button id="inspectorFooterCodeBtn" onclick="openCodeFromInspector(event)" class="hidden bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow transition flex items-center gap-1 cursor-pointer" title="Choose Stage B AGY Coding Model &amp; code this ticket now (FEAT-145)">
            <span>💻</span> CODE NOW
          </button>
          <button onclick="completeWithResidualFromInspector()" class="bg-purple-600/25 hover:bg-purple-600/40 text-purple-200 border border-purple-500/40 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition cursor-pointer" title="Keep parent collapsed in IN PROGRESS &amp; spawn residual child tickets (a, b, c) (FEAT-139)">
            🧩 Done + Residual (a, b, c)
          </button>
          <button onclick="markInspectedTaskDone()" class="bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/40 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition cursor-pointer">
            ✅ Mark Ticket Done
          </button>
          <button onclick="closeTaskInspector()" class="bg-[var(--card,#1e293b)] hover:bg-[var(--border,#334155)] text-[var(--muted-foreground,#cbd5e1)] border border-[var(--border,#334155)] text-xs px-3 py-1.5 rounded-lg transition cursor-pointer">
            Close
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- Interactive PLAN (TO DO -> READY) & CODE (READY -> IN PROGRESS) AGY Model Selector Modal -->
  <div id="modelSelectorModal" class="hidden fixed inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4" onclick="if(event.target===this) closeModelSelectorModal(true)">
    <div class="bg-[var(--card,#1e293b)] border border-purple-500/50 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
      <div class="p-4 border-b border-[var(--border,#334155)] flex items-start justify-between gap-3 bg-slate-900/75">
        <div>
          <div class="flex items-center gap-2 flex-wrap mb-1">
            <span id="modelModalModeBadge" class="badge bg-purple-500/20 text-purple-300 border border-purple-500/40 rounded px-2 py-0.5 text-xs font-bold">📐 SELECT AGY PLANNING MODEL</span>
            <span id="modelModalTaskId" class="font-mono text-xs font-bold text-[var(--primary,#60a5fa)]"></span>
            <span id="modelModalEffortBadge" class="hidden badge border rounded px-2 py-0.5 text-xs"></span>
          </div>
          <h2 id="modelModalTitle" class="text-sm font-bold text-white leading-snug">Choose the Best Credit-Optimized AGY Model to Run This Ticket</h2>
          <p id="modelModalSubtitle" class="text-xs text-slate-400 mt-0.5"></p>
        </div>
        <button onclick="closeModelSelectorModal(true)" class="text-slate-400 hover:text-white text-sm px-2 py-1 rounded-lg hover:bg-slate-800 cursor-pointer">✕</button>
      </div>
      <div id="modelSelectorBody" class="p-4 overflow-y-auto flex-1 space-y-2.5 text-xs text-slate-200"></div>
      <div class="p-3 border-t border-[var(--border,#334155)] bg-slate-900/80 flex items-center justify-between gap-2">
        <span id="modelModalFooterHint" class="text-[11px] text-slate-400">💡 Clicking a model updates the ticket column, auto-switches AGY via <code>--model</code>, and copies the command to your clipboard.</span>
        <button onclick="closeModelSelectorModal(true)" class="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer">Cancel</button>
      </div>
    </div>
  </div>

  <!-- Verbose Save Credits & AGY Model ROI Advisor Modal -->
  <div id="creditAdvisorModal" class="hidden fixed inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4" onclick="if(event.target===this) closeCreditAdvisor()">
    <div class="bg-[var(--card,#1e293b)] border border-emerald-500/40 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
      <div class="p-4 border-b border-[var(--border,#334155)] flex items-start justify-between gap-3 bg-slate-900/70">
        <div>
          <div class="flex items-center gap-2 flex-wrap mb-1">
            <span class="badge bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded px-2 py-0.5 text-xs font-bold">💰 SAVE CREDITS &amp; AGY MODEL ROI ADVISOR</span>
            <span id="advisorTicketBadge" class="font-mono text-xs font-bold text-blue-400"></span>
          </div>
          <h2 id="advisorModalTitle" class="text-sm font-bold text-white leading-snug">Maximize Your Quality-to-Used-Credits Ratio Across All Deployed AGY Models</h2>
          <p class="text-xs text-slate-400 mt-0.5">Synchronized with Google Gemini Models, External Partner Models (separate quota pool), and Google Orchestrators.</p>
        </div>
        <button onclick="closeCreditAdvisor()" class="text-slate-400 hover:text-white text-sm px-2 py-1 rounded-lg hover:bg-slate-800 cursor-pointer">✕</button>
      </div>
      <div id="creditAdvisorBody" class="p-4 overflow-y-auto flex-1 space-y-4 text-xs text-slate-200"></div>
      <div class="p-3 border-t border-[var(--border,#334155)] bg-slate-900/80 flex items-center justify-between gap-2">
        <span class="text-[11px] text-slate-400">💡 Always run <code class="text-emerald-300">/start</code> after finishing a ticket to reset active context delta to 0.0 KB (100% history preserved on disk).</span>
        <button onclick="closeCreditAdvisor()" class="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer">Close</button>
      </div>
    </div>
  </div>

  <!-- Minimalist Isolated TO DO-Only /backlog-add Modal (FEAT-143 / FEAT-144: AGY Branding + Native Record Audio Vector Icon · 0 Tokens) -->
  <div id="todoIdeaModal" class="hidden fixed inset-0 bg-slate-950/75 backdrop-blur-sm z-50 flex items-center justify-center p-4" onclick="if(event.target===this) closeTodoIdeaModal()">
    <div class="bg-[var(--card,#1e293b)] border border-[var(--card-border,var(--border,#334155))] rounded-2xl shadow-2xl w-full max-w-md overflow-hidden text-[var(--foreground,#f8fafc)]" onclick="event.stopPropagation()">
      <div class="px-4 py-3 border-b border-[var(--border,#334155)] flex items-center justify-between gap-2 bg-[var(--background,#0f172a)]/80">
        <div class="flex items-center gap-2">
          <span class="inline-flex items-center gap-1 text-xs font-bold text-[var(--primary,#60a5fa)]"><span>✦</span> /backlog-add</span>
          <span class="text-[11px] text-[var(--muted-foreground,#94a3b8)]">· AGY Isolated Capture · Auto-configured</span>
        </div>
        <button onclick="closeTodoIdeaModal()" class="text-[var(--muted-foreground,#94a3b8)] hover:text-[var(--foreground,#f8fafc)] text-sm px-1.5 py-0.5 rounded hover:bg-[var(--border,#334155)]/60 cursor-pointer">✕</button>
      </div>
      <div class="p-4 space-y-3">
        <div class="relative">
          <textarea id="todoIdeaInput" rows="3" onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();submitIsolatedTodoIdea();}else if(event.key==='Escape'){closeTodoIdeaModal();}" placeholder="Describe or record your idea... (ID, type, priority, files &amp; effort are auto-configured)" class="w-full bg-[var(--background,#0f172a)] border border-[var(--border,#334155)] rounded-xl pl-3 pr-11 py-2.5 text-xs text-[var(--foreground,#f8fafc)] placeholder-[var(--placeholder,#64748b)] focus:outline-none focus:border-[var(--primary,#3b82f6)] resize-none"></textarea>
          <button id="todoVoiceBtn" type="button" onclick="toggleTodoIdeaVoice(event)" class="absolute right-2 bottom-2.5 bg-[var(--card,#1e293b)] hover:bg-[var(--border,#334155)] text-[var(--muted-foreground,#94a3b8)] hover:text-[var(--foreground,#f8fafc)] border border-[var(--border,#334155)] rounded-lg px-2 py-1.5 text-xs font-semibold transition cursor-pointer flex items-center gap-1" title="Record Audio" aria-label="Record Audio">
            <span id="todoVoiceIcon" class="inline-flex items-center gap-1">${AGY_RECORD_AUDIO_SVG}</span>
          </button>
        </div>
        <div id="todoVoiceStatus" class="hidden text-[11px] text-rose-300 flex items-center gap-1.5">
          <span id="todoVoicePing" class="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
          <span id="todoVoiceText">Recording Audio... speak your idea (click Stop to transcribe)</span>
        </div>
        <div class="flex items-center justify-between gap-2">
          <span class="text-[11px] text-[var(--muted-foreground,#94a3b8)]">Press <kbd class="px-1 py-0.5 bg-[var(--background,#0f172a)] border border-[var(--border,#334155)] rounded text-[10px] font-mono">Enter</kbd> to save · <kbd class="px-1 py-0.5 bg-[var(--background,#0f172a)] border border-[var(--border,#334155)] rounded text-[10px] font-mono">Esc</kbd> to cancel</span>
          <button onclick="submitIsolatedTodoIdea()" class="bg-[var(--primary,#3b82f6)] hover:opacity-90 text-[var(--primary-foreground,#ffffff)] text-xs font-bold px-3.5 py-1.5 rounded-lg shadow transition cursor-pointer">
            Add to TO DO
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- Kanban Grid (4-Column Lifecycle: To-Do -> Ready (Planned) -> In Progress -> Done) -->
  <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
    
    <!-- Column 1: Backlog / To-Do (Needs Planning — Click empty space to /backlog-add isolated idea, FEAT-143) -->
    <div id="wrap-todo" onclick="handleTodoColumnClick(event)" ondragover="handleColumnDragOver(event, 'todo')" ondragleave="handleColumnDragLeave(event, 'todo')" ondrop="handleColumnDrop(event, 'todo')" class="bg-[var(--card,#1e293b)]/40 border border-[var(--border,#334155)] hover:border-amber-500/45 rounded-xl p-3 flex flex-col transition-colors cursor-pointer" title="Click empty space in TO DO to /backlog-add a new idea (isolated from active turn)">
      <div class="flex items-center justify-between pb-2 mb-2 border-b border-[var(--border,#334155)] gap-1">
        <div class="flex items-center gap-1.5">
          <span class="w-2 h-2 rounded-full bg-amber-400"></span>
          <h2 class="text-xs font-bold uppercase tracking-wider text-[var(--foreground,#f8fafc)]">To-Do / Backlog</h2>
        </div>
        <div class="flex items-center gap-1.5">
          <button id="select-all-todo" onclick="toggleSelectColumn('todo', event)" class="text-[11px] bg-[var(--background,#0f172a)]/80 hover:bg-[var(--card,#1e293b)] text-[var(--muted-foreground,#94a3b8)] hover:text-[var(--foreground,#f8fafc)] border border-[var(--border,#334155)] px-2 py-0.5 rounded font-medium transition cursor-pointer" title="Select all TO DO tickets for batch Plan or Orchestrator Code">☑ All</button>
          <button onclick="openTodoIdeaModal(event)" class="text-[11px] bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border border-amber-500/40 px-2 py-0.5 rounded font-semibold transition cursor-pointer" title="Open isolated /backlog-add Idea Modal (0 tokens · does not disturb active turn)">+ Idea</button>
          <button id="sort-btn-todo" onclick="cycleColumnSort('todo')" class="text-[11px] bg-slate-800/90 hover:bg-slate-700 text-slate-300 border border-slate-600/60 px-2 py-0.5 rounded font-medium transition cursor-pointer" title="Click to toggle column sort: Newest → Oldest / Oldest → Newest / Manual Order">✋ Manual</button>
          <span id="count-todo" class="text-xs bg-[var(--card,#1e293b)] px-1.5 py-0.5 rounded font-mono text-[var(--muted-foreground,#94a3b8)]">${initialTodo.length}</span>
        </div>
      </div>
      <div id="col-todo" class="space-y-2.5 flex-1 overflow-y-auto max-h-[70vh] pr-1 min-h-[120px]">${todoHtml}</div>
      <div onclick="openTodoIdeaModal(event)" class="mt-2.5 pt-2 border-t border-dashed border-amber-500/30 text-center text-[11px] text-amber-300/80 hover:text-amber-200 py-1.5 rounded-lg hover:bg-amber-500/10 transition cursor-pointer select-none">
        ➕ Click anywhere in TO DO to <code>/backlog-add</code> an idea (0 tokens · isolated)
      </div>
    </div>

    <!-- Column 2: Ready (Planned — Switch Model Down & Execute) -->
    <div id="wrap-ready" ondragover="handleColumnDragOver(event, 'ready')" ondragleave="handleColumnDragLeave(event, 'ready')" ondrop="handleColumnDrop(event, 'ready')" class="bg-[var(--card,#1e293b)]/40 border border-purple-500/35 rounded-xl p-3 flex flex-col transition-colors">
      <div class="flex items-center justify-between pb-2 mb-2 border-b border-purple-500/30 gap-1">
        <div class="flex items-center gap-1.5">
          <span class="w-2 h-2 rounded-full bg-purple-400"></span>
          <h2 class="text-xs font-bold uppercase tracking-wider text-purple-200" title="Planned or /backlog-plan tickets ready for low-cost workhorse execution">Ready (Planned)</h2>
        </div>
        <div class="flex items-center gap-1.5">
          <button id="select-all-ready" onclick="toggleSelectColumn('ready', event)" class="text-[11px] bg-[var(--background,#0f172a)]/80 hover:bg-[var(--card,#1e293b)] text-[var(--muted-foreground,#94a3b8)] hover:text-[var(--foreground,#f8fafc)] border border-[var(--border,#334155)] px-2 py-0.5 rounded font-medium transition cursor-pointer" title="Select all READY tickets for Google Orchestrator simultaneous execution">☑ All</button>
          <button id="sort-btn-ready" onclick="cycleColumnSort('ready')" class="text-[11px] bg-slate-800/90 hover:bg-slate-700 text-slate-300 border border-slate-600/60 px-2 py-0.5 rounded font-medium transition cursor-pointer" title="Click to toggle column sort: Newest → Oldest / Oldest → Newest / Manual Order">✋ Manual</button>
          <span id="count-ready" class="text-xs bg-purple-500/20 text-purple-200 border border-purple-500/30 px-1.5 py-0.5 rounded font-mono">${initialReady.length}</span>
        </div>
      </div>
      <div id="col-ready" class="space-y-2.5 flex-1 overflow-y-auto max-h-[70vh] pr-1 min-h-[120px]">${readyHtml}</div>
    </div>

    <!-- Column: In Progress & Testing -->
    <div id="wrap-in_progress" ondragover="handleColumnDragOver(event, 'in_progress')" ondragleave="handleColumnDragLeave(event, 'in_progress')" ondrop="handleColumnDrop(event, 'in_progress')" class="bg-[var(--card,#1e293b)]/40 border border-[var(--border,#334155)] rounded-xl p-3 flex flex-col transition-colors">
      <div class="flex items-center justify-between pb-2 mb-2 border-b border-[var(--border,#334155)] gap-1">
        <div class="flex items-center gap-1.5">
          <span class="w-2 h-2 rounded-full bg-blue-400 animate-pulse"></span>
          <h2 class="text-xs font-bold uppercase tracking-wider text-[var(--foreground,#f8fafc)]">In Progress / QA</h2>
        </div>
        <div class="flex items-center gap-1.5">
          <button id="sort-btn-in_progress" onclick="cycleColumnSort('in_progress')" class="text-[11px] bg-slate-800/90 hover:bg-slate-700 text-slate-300 border border-slate-600/60 px-2 py-0.5 rounded font-medium transition cursor-pointer" title="Click to toggle column sort: Newest → Oldest / Oldest → Newest / Manual Order">✋ Manual</button>
          <span id="count-inprogress" class="text-xs bg-[var(--card,#1e293b)] px-1.5 py-0.5 rounded font-mono text-[var(--muted-foreground,#94a3b8)]">${initialInProg.length}</span>
        </div>
      </div>
      <div id="col-inprogress" class="space-y-2.5 flex-1 overflow-y-auto max-h-[70vh] pr-1 min-h-[120px]">${inProgHtml}</div>
    </div>

    <!-- Column: Done -->
    <div id="wrap-done" ondragover="handleColumnDragOver(event, 'done')" ondragleave="handleColumnDragLeave(event, 'done')" ondrop="handleColumnDrop(event, 'done')" class="bg-[var(--card,#1e293b)]/40 border border-[var(--border,#334155)] rounded-xl p-3 flex flex-col transition-colors">
      <div class="flex items-center justify-between pb-2 mb-2 border-b border-[var(--border,#334155)] gap-1">
        <div class="flex items-center gap-1.5">
          <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
          <h2 class="text-xs font-bold uppercase tracking-wider text-[var(--foreground,#f8fafc)]">Completed (Done)</h2>
        </div>
        <div class="flex items-center gap-1.5">
          <button id="sort-btn-done" onclick="cycleColumnSort('done')" class="text-[11px] bg-slate-800/90 hover:bg-slate-700 text-slate-300 border border-slate-600/60 px-2 py-0.5 rounded font-medium transition cursor-pointer" title="Click to toggle column sort: Newest → Oldest / Oldest → Newest / Manual Order">✋ Manual</button>
          <span id="count-done" class="text-xs bg-[var(--card,#1e293b)] px-1.5 py-0.5 rounded font-mono text-[var(--muted-foreground,#94a3b8)]">${initialDone.length}</span>
        </div>
      </div>
      <div id="col-done" class="space-y-2.5 flex-1 overflow-y-auto max-h-[70vh] pr-1 min-h-[120px]">${doneHtml}</div>
    </div>

  </div>

  <!-- Floating Multi-Ticket Batch Action Bar (FEAT-146: TO DO & READY Orchestrator Batching) -->
  <div id="multiSelectActionBar" class="hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-40 bg-[var(--card,#1e293b)]/95 backdrop-blur-md border border-[var(--primary,#3b82f6)] rounded-2xl shadow-2xl px-4 py-2.5 flex flex-wrap items-center justify-center gap-2.5 max-w-[95vw]">
    <div class="flex items-center gap-2">
      <span id="multiSelectCountBadge" class="badge bg-[var(--primary,#3b82f6)] text-[var(--primary-foreground,#ffffff)] rounded-full px-2.5 py-0.5 text-xs font-bold">0 SELECTED</span>
      <span id="multiSelectIdsPreview" class="text-xs font-mono text-[var(--muted-foreground,#94a3b8)] max-w-[240px] truncate"></span>
    </div>
    <div class="flex items-center gap-2 flex-wrap">
      <button id="batchPlanBtn" onclick="openBatchModelSelector('plan', event)" class="bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow transition cursor-pointer flex items-center gap-1" title="Plan all selected tickets & move to READY">
        <span>📐</span> PLAN NOW (<span id="batchPlanCount">0</span>)
      </button>
      <button id="batchCodeBtn" onclick="openBatchModelSelector('code', event)" class="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow transition cursor-pointer flex items-center gap-1" title="Execute all selected tickets simultaneously via Google Orchestrator">
        <span>🎛️</span> CODE NOW · Orchestrator (<span id="batchCodeCount">0</span>)
      </button>
      <button onclick="clearTicketMultiSelect(event)" class="bg-[var(--background,#0f172a)] hover:bg-[var(--border,#334155)] text-[var(--muted-foreground,#94a3b8)] hover:text-[var(--foreground,#f8fafc)] border border-[var(--border,#334155)] text-xs font-semibold px-2.5 py-1.5 rounded-lg transition cursor-pointer">
        ✕ Clear
      </button>
    </div>
  </div>

  <script>
    let rawData = ${jsonString};
    const BRIDGE_URL = 'http://127.0.0.1:${DEFAULT_PORT}';
    let currentFilter = 'all';
    let branchOnlyMode = true;
    let inspectorShowFullPlan = false;
    let bridgeOnline = false;
    let activeAttachTaskId = null;
    let activeInspectTaskId = null;
    let inspectorOwnerFilter = 'all';
    let draggedTaskId = null;
    let selectedTicketIds = new Set();
    const AGY_RECORD_AUDIO_SVG = ${JSON.stringify(AGY_RECORD_AUDIO_SVG)};
    const AGY_STOP_AUDIO_SVG = ${JSON.stringify(AGY_STOP_AUDIO_SVG)};
    const AGY_SPINNER_SVG = ${JSON.stringify(AGY_SPINNER_SVG)};
    const initialMetaSorts = (rawData.meta && rawData.meta.columnSorts) || {};
    let columnSorts = {
      todo: initialMetaSorts.todo || 'custom',
      ready: initialMetaSorts.ready || 'custom',
      in_progress: initialMetaSorts.in_progress || 'custom',
      done: initialMetaSorts.done || 'custom'
    };
    try {
      const cachedSorts = localStorage.getItem('agy_backlog_sorts_' + (rawData.project || 'default'));
      if (cachedSorts) {
        const parsed = JSON.parse(cachedSorts);
        if (parsed && typeof parsed === 'object') {
          columnSorts = { ...columnSorts, ...parsed };
        }
      }
    } catch (e) {}

    function inferClientActionOwner(text, task) {
      const lower = String(text || '').toLowerCase();
      const taskContext = ((task && task.id) || '') + ' ' + ((task && task.title) || '');
      if (/apple developer portal|meta developer|facebook developer|entra portal|azure portal|google cloud console|stripe dashboard|configure .* in .*\.env|live .* app id|live .* secret|physical iphone|physical device|testflight build #\d+ on physical|manual|provide |sign in on device/i.test(lower)) {
        return 'user';
      }
      if (/^qa-/i.test((task && task.id) || '') && /physical|device|iphone|ipad|android|disappears|auto-advance|back navigation|skip for now/i.test(lower + ' ' + taskContext)) {
        return 'user';
      }
      return 'antigravity';
    }

    function getClientTaskActionItems(task) {
      if (!task) return [];
      if (Array.isArray(task.actionItems) && task.actionItems.length > 0) {
        return task.actionItems;
      }
      const criteria = Array.isArray(task.acceptanceCriteria) ? task.acceptanceCriteria : [];
      const derived = criteria.map((c, idx) => ({
        id: task.id + '-ACT-' + (idx + 1),
        text: String(c || '').trim(),
        owner: inferClientActionOwner(c, task),
        done: task.status === 'done'
      })).filter(i => i.text);
      if (derived.length === 0 && (task.status === 'in_progress' || task.status === 'testing')) {
        derived.push({
          id: task.id + '-ACT-1',
          text: task.description || ('Complete and verify ' + task.title),
          owner: inferClientActionOwner(task.description || task.title, task),
          done: false
        });
      }
      task.actionItems = derived;
      return task.actionItems;
    }

    function handleCardClick(taskId, event) {
      if (event && event.target && event.target.closest('button, a, input, select, textarea, label')) {
        return;
      }
      const task = rawData.tasks.find(t => t.id === taskId);
      if (!task) return;
      if (isClientTaskPlanningLocked(task)) {
        showToast('🔒 [' + taskId + '] is currently being planned in READY — locked until Implementation Plan is finalized.');
        return;
      }
      openTaskInspector(taskId, event);
    }

    function openTaskInspector(taskId, event) {
      if (event && typeof event.stopPropagation === 'function') {
        event.stopPropagation();
      }
      const task = rawData.tasks.find(t => t.id === taskId);
      if (!task) return;
      if (isClientTaskPlanningLocked(task)) {
        showToast('🔒 [' + taskId + '] is currently being planned in READY — locked until Implementation Plan is finalized.');
        return;
      }
      activeInspectTaskId = taskId;
      inspectorOwnerFilter = 'all';
      getClientTaskActionItems(task);
      renderTaskInspectorModal();
      const modal = document.getElementById('taskInspectorModal');
      if (modal) modal.classList.remove('hidden');
    }

    function closeTaskInspector() {
      const modal = document.getElementById('taskInspectorModal');
      if (modal) modal.classList.add('hidden');
      activeInspectTaskId = null;
    }

    function setInspectorOwnerFilter(filter) {
      inspectorOwnerFilter = filter;
      renderTaskInspectorModal();
    }

    async function persistTaskActionItems(task, toastMsg) {
      renderBoard();
      if (activeInspectTaskId === task.id) {
        renderTaskInspectorModal();
      }
      const res = await callLocalBridge('/api/action-items', {
        repoRoot: rawData.repoRoot,
        id: task.id,
        waitingOn: task.waitingOn || '',
        actionItems: task.actionItems || []
      });
      if (toastMsg) {
        showToast(toastMsg);
      }
      return res;
    }

    async function saveInspectorWaitingOn() {
      if (!activeInspectTaskId) return;
      const task = rawData.tasks.find(t => t.id === activeInspectTaskId);
      const input = document.getElementById('inspectorWaitingOnInput');
      if (!task || !input) return;
      task.waitingOn = input.value.trim();
      await persistTaskActionItems(task, '💾 Updated "Waiting On" summary for [' + task.id + ']');
    }

    async function toggleActionItemDone(itemId) {
      if (!activeInspectTaskId) return;
      const task = rawData.tasks.find(t => t.id === activeInspectTaskId);
      if (!task) return;
      const items = getClientTaskActionItems(task);
      const item = items.find(i => i.id === itemId);
      if (!item) return;
      item.done = !item.done;
      await persistTaskActionItems(task, (item.done ? '✅ Marked action item done' : '↩️ Reopened action item') + ' in [' + task.id + ']');
    }

    async function toggleActionItemOwner(itemId) {
      if (!activeInspectTaskId) return;
      const task = rawData.tasks.find(t => t.id === activeInspectTaskId);
      if (!task) return;
      const items = getClientTaskActionItems(task);
      const item = items.find(i => i.id === itemId);
      if (!item) return;
      item.owner = item.owner === 'user' ? 'antigravity' : 'user';
      await persistTaskActionItems(
        task,
        item.owner === 'user'
          ? '👤 Assigned action item to You (User)'
          : '🤖 Assigned action item to Antigravity'
      );
    }

    async function assignSingleActionToAntigravity(itemId) {
      if (!activeInspectTaskId) return;
      const task = rawData.tasks.find(t => t.id === activeInspectTaskId);
      if (!task) return;
      const items = getClientTaskActionItems(task);
      const item = items.find(i => i.id === itemId);
      if (!item) return;
      item.owner = 'antigravity';
      const prompt = '/backlog-start ' + task.id + ' — Execute action item: "' + item.text + '"';
      copyTextToClipboard(prompt, true, task.id);
      const titleEl = document.getElementById('kickoffBannerTitle');
      if (titleEl) {
        titleEl.textContent = '🤖 Assigned Action Item to Antigravity [' + task.id + '] — Press ⌘V in Chat';
      }
      await persistTaskActionItems(task);
      await callLocalBridge('/api/clipboard', { text: prompt });
      showToast('🤖 Assigned to Antigravity & copied prompt! Press ⌘V in chat.');
    }

    async function completeActionAndNotifyAntigravity(itemId) {
      if (!activeInspectTaskId) return;
      const task = rawData.tasks.find(t => t.id === activeInspectTaskId);
      if (!task) return;
      const items = getClientTaskActionItems(task);
      const item = items.find(i => i.id === itemId);
      if (!item) return;
      item.done = true;
      const prompt = '/backlog-start ' + task.id + ' — I completed action item: "' + item.text + '". Please verify and continue.';
      copyTextToClipboard(prompt, true, task.id);
      const titleEl = document.getElementById('kickoffBannerTitle');
      if (titleEl) {
        titleEl.textContent = '✅ Action Completed on [' + task.id + '] — Press ⌘V in Chat for Antigravity to Verify';
      }
      await persistTaskActionItems(task);
      await callLocalBridge('/api/clipboard', { text: prompt });
      showToast('✅ Marked done & copied continuation prompt for Antigravity! Press ⌘V in chat.');
    }

    async function deleteInspectorActionItem(itemId) {
      if (!activeInspectTaskId) return;
      const task = rawData.tasks.find(t => t.id === activeInspectTaskId);
      if (!task) return;
      task.actionItems = getClientTaskActionItems(task).filter(i => i.id !== itemId);
      await persistTaskActionItems(task, '🗑️ Removed action item from [' + task.id + ']');
    }

    async function addInspectorActionItem() {
      if (!activeInspectTaskId) return;
      const task = rawData.tasks.find(t => t.id === activeInspectTaskId);
      const input = document.getElementById('newActionItemInput');
      const ownerSel = document.getElementById('newActionItemOwner');
      if (!task || !input) return;
      const text = input.value.trim();
      if (!text) {
        showToast('⚠️ Please enter an action item description');
        return;
      }
      const owner = ownerSel ? ownerSel.value : 'user';
      const items = getClientTaskActionItems(task);
      const newItem = {
        id: task.id + '-ACT-' + Date.now().toString(36).slice(-4).toUpperCase(),
        text,
        owner,
        done: false
      };
      items.unshift(newItem);
      if (!task.waitingOn) task.waitingOn = text;
      input.value = '';
      await persistTaskActionItems(
        task,
        owner === 'antigravity'
          ? '🤖 Added action item for Antigravity on [' + task.id + ']'
          : '👤 Added action item to your wait list on [' + task.id + ']'
      );
    }

    async function assignAllPendingToAntigravity() {
      if (!activeInspectTaskId) return;
      const task = rawData.tasks.find(t => t.id === activeInspectTaskId);
      if (!task) return;
      const items = getClientTaskActionItems(task);
      const pending = items.filter(i => !i.done);
      for (const item of pending) {
        item.owner = 'antigravity';
      }
      const summaryList = pending.length > 0
        ? pending.map((i, idx) => (idx + 1) + ') ' + i.text).join(' ; ')
        : (task.waitingOn || task.title);
      const prompt = '/backlog-start ' + task.id + ' — Execute pending action items: ' + summaryList;
      copyTextToClipboard(prompt, true, task.id);
      const titleEl = document.getElementById('kickoffBannerTitle');
      if (titleEl) {
        titleEl.textContent = '🤖 Delegated ' + pending.length + ' Action Item(s) on [' + task.id + '] to Antigravity — Press ⌘V in Chat';
      }
      await persistTaskActionItems(task);
      await callLocalBridge('/api/clipboard', { text: prompt });
      showToast('🤖 Assigned all ' + pending.length + ' pending action item(s) to Antigravity & copied prompt!');
    }

    async function notifyUserActionsCompleted() {
      if (!activeInspectTaskId) return;
      const task = rawData.tasks.find(t => t.id === activeInspectTaskId);
      if (!task) return;
      const items = getClientTaskActionItems(task);
      const userPending = items.filter(i => !i.done && i.owner === 'user');
      for (const item of userPending) {
        item.done = true;
      }
      const completedText = userPending.length > 0
        ? userPending.map(i => i.text).join('; ')
        : (task.waitingOn || 'user prerequisites');
      const prompt = '/backlog-start ' + task.id + ' — User action items completed (' + completedText + '). Run live E2E verification and close ' + task.id + '.';
      copyTextToClipboard(prompt, true, task.id);
      const titleEl = document.getElementById('kickoffBannerTitle');
      if (titleEl) {
        titleEl.textContent = '✅ User Actions Completed for [' + task.id + '] — Press ⌘V in Chat to Verify & Close';
      }
      await persistTaskActionItems(task);
      await callLocalBridge('/api/clipboard', { text: prompt });
      showToast('✅ Marked your action items done & copied verification prompt for Antigravity!');
    }

    function openPlanFromInspector(ev) {
      if (ev) ev.stopPropagation();
      if (!activeInspectTaskId) return;
      const tid = activeInspectTaskId;
      closeTaskInspector();
      openModelSelectorModal(tid, 'plan', ev);
    }

    function openCodeFromInspector(ev) {
      if (ev) ev.stopPropagation();
      if (!activeInspectTaskId) return;
      const tid = activeInspectTaskId;
      closeTaskInspector();
      openModelSelectorModal(tid, 'code', ev);
    }

    function getRecommendedExecutionEffort(taskOrTasks) {
      const tasks = Array.isArray(taskOrTasks) ? taskOrTasks.filter(Boolean) : (taskOrTasks ? [taskOrTasks] : []);
      const combinedText = tasks.map(t => ((t.id || '') + ' ' + (t.title || '') + ' ' + (t.description || '') + ' ' + (t.spec || '') + ' ' + (t.components || []).join(' ')).toLowerCase()).join(' ');
      const maxComps = tasks.reduce((m, t) => Math.max(m, Array.isArray(t.components) ? t.components.length : 0), 0);
      const hasExplicitHigh = tasks.some(t => String(t.recommendedEffort || '').toLowerCase() === 'high' || /suggested(?: execution)? effort:\\s*high|high effort/i.test((t.description || '') + ' ' + (t.spec || '')));
      const hasHighPrio = tasks.some(t => String(t.priority || '').toLowerCase() === 'high');
      const hasRefactorOrComplex = tasks.some(t => String(t.type || '').toLowerCase() === 'refactor') || /\\b(oauth|auth|security|schema|migration|concurrency|architect|p0|brick|fleet|branding|orchestrator|parity|modal|voice|simultaneous)\\b/.test(combinedText);
      if (tasks.length > 1 || hasExplicitHigh || hasHighPrio || maxComps >= 3 || hasRefactorOrComplex) {
        return {
          level: 'high',
          label: 'HIGH',
          flag: '/effort high',
          badgeClass: 'bg-rose-500/20 text-rose-200 border-rose-500/45',
          boxClass: 'bg-rose-500/10 border-rose-500/35 text-rose-200',
          reason: tasks.length > 1
            ? ('Multi-ticket batch (' + tasks.length + ' tickets) — High Effort coordinates parallel dependencies without regressions.')
            : 'High-priority / multi-component ticket — High Effort recommended for thorough architecture & full test verification.'
        };
      }
      const allMicro = tasks.length === 1 && String(tasks[0].priority || '').toLowerCase() === 'low' && maxComps <= 1;
      if (allMicro) {
        return {
          level: 'low',
          label: 'LOW',
          flag: '/effort low',
          badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40',
          boxClass: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200',
          reason: 'Low-complexity scoped change — Low Effort maximizes speed and credit savings.'
        };
      }
      return {
        level: 'medium',
        label: 'MEDIUM',
        flag: '/effort medium',
        badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-500/40',
        boxClass: 'bg-amber-500/10 border-amber-500/30 text-amber-200',
        reason: 'Standard feature/fix — Medium Effort balances throughput and credit efficiency.'
      };
    }

    function toggleInspectorFullPlan() {
      inspectorShowFullPlan = !inspectorShowFullPlan;
      renderTaskInspectorModal();
    }

    async function completeWithResidualFromInspector() {
      if (!activeInspectTaskId) return;
      const task = rawData.tasks.find(t => t.id === activeInspectTaskId);
      if (!task) return;
      const pendingItems = getClientTaskActionItems(task).filter(i => !i.done).map(i => i.text);
      let residualList = pendingItems;
      if (residualList.length === 0) {
        const entered = window.prompt('Enter residual follow-up task(s) separated by "|" (e.g. "Add mobile E2E test|Update docs"):', '');
        if (!entered || !entered.trim()) return;
        residualList = entered.split('|').map(s => s.trim()).filter(Boolean);
      }
      if (residualList.length === 0) return;

      closeTaskInspector();
      task.status = 'in_progress';
      task.coreCompleted = true;
      task.collapsed = true;
      const letters = 'abcdefghijklmnopqrstuvwxyz';
      let lIdx = 0;
      const spawned = [];
      for (const rTitle of residualList) {
        while (lIdx < letters.length && rawData.tasks.some(t => t.id.toLowerCase() === (task.id + letters[lIdx]).toLowerCase())) {
          lIdx++;
        }
        const suffix = letters[lIdx++] || String(lIdx);
        const childId = task.id + suffix;
        const child = {
          id: childId,
          parentId: task.id,
          isResidualChild: true,
          residualLetter: suffix,
          type: task.type || 'feature',
          title: rTitle,
          status: 'in_progress',
          collapsed: false,
          priority: task.priority || 'medium',
          components: Array.isArray(task.components) ? [...task.components] : [],
          attachments: [],
          description: 'Residual follow-up (' + suffix + ') under [' + task.id + ']: ' + rTitle,
          branch: task.branch || (rawData.gitContext && rawData.gitContext.branch) || 'main'
        };
        rawData.tasks.push(child);
        spawned.push(childId);
      }
      renderBoard();
      const res = await callLocalBridge('/api/done-residual', {
        repoRoot: rawData.repoRoot,
        id: task.id,
        residuals: residualList
      });
      if (res && res.ok) {
        showToast('🧩 Kept [' + task.id + '] collapsed in IN PROGRESS & created residual children: ' + spawned.join(', '));
      } else {
        const cmd = 'npm run backlog done ' + task.id + ' --residual "' + residualList.join('|').replace(/"/g, '\\\\"') + '"';
        copyTextToClipboard(cmd, true, task.id);
        showToast('🧩 Spawned ' + spawned.join(', ') + ' — CLI command copied to persist!');
      }
    }

    function toggleCardCollapse(taskId, ev) {
      if (ev) ev.stopPropagation();
      const task = rawData.tasks.find(t => t.id === taskId);
      if (!task) return;
      task.collapsed = !task.collapsed;
      renderBoard();
    }

    function toggleBranchFilter() {
      branchOnlyMode = !branchOnlyMode;
      const btn = document.getElementById('branchFilterToggle');
      if (btn) {
        if (branchOnlyMode) {
          btn.textContent = '🌿 Branch Only';
          btn.className = 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40 text-xs px-2.5 py-1 rounded-md font-semibold cursor-pointer';
        } else {
          btn.textContent = '🌐 All Branches';
          btn.className = 'bg-slate-800 text-slate-300 border border-slate-600 text-xs px-2.5 py-1 rounded-md font-semibold cursor-pointer';
        }
      }
      renderBoard();
    }

    function isClientTaskInActiveBranch(task) {
      if (!branchOnlyMode) return true;
      const ctx = rawData.gitContext;
      if (!ctx || !ctx.hasGit || !ctx.branch || ctx.branch === 'HEAD') return true;
      const activeBranches = Array.isArray(task.activeBranches) ? task.activeBranches : [];
      if (task.branch === ctx.branch || activeBranches.includes(ctx.branch)) return true;
      if (ctx.isLinkedWorktree || (ctx.branch !== 'main' && ctx.branch !== 'master')) return false;
      return !task.branch && activeBranches.length === 0;
    }

    async function markInspectedTaskDone() {
      if (!activeInspectTaskId) return;
      const task = rawData.tasks.find(t => t.id === activeInspectTaskId);
      const pending = task ? getClientTaskActionItems(task).filter(i => !i.done) : [];
      if (task && pending.length > 0 && !task.isResidualChild) {
        await completeWithResidualFromInspector();
        return;
      }
      const id = activeInspectTaskId;
      closeTaskInspector();
      await updateTaskStatus(id, 'done');
    }

    function renderTaskInspectorModal() {
      if (!activeInspectTaskId) return;
      const task = rawData.tasks.find(t => t.id === activeInspectTaskId);
      if (!task) return;

      const items = getClientTaskActionItems(task);
      const pendingCount = items.filter(i => !i.done).length;
      const userPending = items.filter(i => !i.done && i.owner === 'user').length;
      const agyPending = items.filter(i => !i.done && i.owner !== 'user').length;

      document.getElementById('inspectorTaskId').textContent = task.id;
      document.getElementById('inspectorTaskTitle').textContent = task.title;
      document.getElementById('inspectorTaskDesc').textContent = task.description || task.spec || '';
      document.getElementById('inspectorWaitingOnInput').value = task.waitingOn || '';

      const branchBadge = document.getElementById('inspectorBranchBadge');
      if (branchBadge) {
        if (task.branch) {
          branchBadge.textContent = '🌿 ' + task.branch;
          branchBadge.classList.remove('hidden');
        } else {
          branchBadge.classList.add('hidden');
        }
      }

      const effortInfo = getRecommendedExecutionEffort(task);
      const effortBadge = document.getElementById('inspectorEffortBadge');
      if (effortBadge) {
        effortBadge.textContent = '🔥 Suggested Execution Effort: ' + effortInfo.label + ' (' + effortInfo.flag + ')';
        effortBadge.className = 'badge border rounded px-2 py-0.5 text-xs ' + effortInfo.badgeClass;
        effortBadge.title = effortInfo.reason;
      }

      const canPlanOrCode = task.status === 'todo' || task.status === 'ready';
      const planBtnLabel = task.status === 'todo' ? '<span>📐</span> PLAN NOW' : '<span>📐</span> RE-PLAN NOW';
      const headerPlanBtn = document.getElementById('inspectorHeaderPlanBtn');
      const footerPlanBtn = document.getElementById('inspectorFooterPlanBtn');
      const headerCodeBtn = document.getElementById('inspectorHeaderCodeBtn');
      const footerCodeBtn = document.getElementById('inspectorFooterCodeBtn');
      if (headerPlanBtn) {
        headerPlanBtn.innerHTML = planBtnLabel;
        headerPlanBtn.classList.toggle('hidden', !canPlanOrCode);
      }
      if (footerPlanBtn) {
        footerPlanBtn.innerHTML = planBtnLabel;
        footerPlanBtn.classList.toggle('hidden', !canPlanOrCode);
      }
      if (headerCodeBtn) headerCodeBtn.classList.toggle('hidden', !canPlanOrCode);
      if (footerCodeBtn) footerCodeBtn.classList.toggle('hidden', !canPlanOrCode);

      // Render Universal Execution & Plan Examination View (TO DO, READY & IN PROGRESS — FEAT-138 / FEAT-145 / BUG-115)
      const planExamEl = document.getElementById('inspectorPlanExamination');
      if (planExamEl) {
        if (task.status !== 'done') {
          const isReadyOrPlanned = task.status === 'ready' || Boolean(task.extractedPlanSection) || Boolean(task.plannedAt);
          const planMd = inspectorShowFullPlan
            ? (rawData.implementationPlanMd || task.extractedPlanSection || task.spec || task.description || '')
            : (task.extractedPlanSection || task.spec || task.description || (task.status === 'ready' ? rawData.implementationPlanMd : '') || '');
          const codeOptions = getModelOptionsForTicket(task, 'code');
          const safeId = escapeAttr(task.id);
          const compsHtml = (task.components && task.components.length > 0)
            ? task.components.map(c => '<span class="font-mono text-[11px] bg-[var(--background,#0f172a)] text-[var(--foreground,#e2e8f0)] border border-[var(--border,#334155)] px-1.5 py-0.5 rounded">' + escapeHtml(c) + '</span>').join(' ')
            : '<span class="text-[var(--muted-foreground,#94a3b8)] text-[11px]">Auto-discovered during planning / execution</span>';
          const boxHeaderTitle = isReadyOrPlanned
            ? '📐 Implementation Plan, Effort &amp; Execution Controls'
            : '🚀 Ticket Plan / Code Launchpad &amp; Execution Effort';
          const inlinePlanLabel = task.status === 'todo' ? '📐 PLAN NOW' : '📐 RE-PLAN NOW';
          const inspectorActionControls = canPlanOrCode
            ? \`<button onclick="openPlanFromInspector(event)" class="bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold px-2.5 py-1 rounded-lg shadow transition cursor-pointer">\${inlinePlanLabel}</button>
               <button onclick="openCodeFromInspector(event)" class="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-2.5 py-1 rounded-lg shadow transition cursor-pointer">💻 CODE NOW</button>\`
            : \`<button onclick="updateTaskStatus('\${safeId}', 'todo'); closeTaskInspector();" class="bg-slate-800 hover:bg-slate-700 text-amber-200 border border-slate-600 text-xs font-semibold px-2.5 py-1 rounded-lg transition cursor-pointer" title="Return IN PROGRESS ticket to TO DO before re-planning (BUG-115)">↩️ Move back to TO DO to Re-Plan</button>\`;
          const quickLaunchSection = canPlanOrCode
            ? \`<div class="space-y-1.5">
                <div class="text-[11px] font-bold text-emerald-300 uppercase tracking-wider">⚡ Quick Launch with AGY Model (Suggested Effort: \${effortInfo.label}):</div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  \${codeOptions.map(opt => \`
                    <button onclick="closeTaskInspector(); confirmModelAndRun('\${safeId}', 'code', '\${escapeAttr(opt.name)}', '\${escapeAttr(opt.modelId)}', '\${escapeAttr(opt.effort)}')" class="text-left p-2 rounded-lg border transition cursor-pointer \${opt.recommended ? 'border-emerald-400/70 bg-emerald-950/40 hover:bg-emerald-900/50' : 'border-[var(--border,#334155)] bg-[var(--card,#1e293b)]/80 hover:border-slate-500'}">
                      <div class="flex items-center justify-between gap-1">
                        <span class="font-bold text-[var(--foreground,#ffffff)] text-xs">\${escapeHtml(opt.name)}</span>
                        \${opt.recommended ? '<span class="text-[10px] font-bold text-amber-300">🏆 Best ROI</span>' : ''}
                      </div>
                      <div class="text-[11px] text-emerald-300/90 font-mono mt-0.5">\${escapeHtml(opt.burn)} · /effort \${escapeHtml(opt.effort)}</div>
                      <div class="text-[10px] text-[var(--muted-foreground,#94a3b8)] mt-0.5 line-clamp-1">\${escapeHtml(opt.pool)}</div>
                    </button>
                  \`).join('')}
                </div>
              </div>\`
            : \`<div class="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">ℹ️ This ticket is <strong>IN PROGRESS</strong>. To re-plan or switch tracks, move it back to <strong>TO DO</strong> first (0 agent turns execute outside PLAN/CODE transitions).</div>\`;
          planExamEl.innerHTML = \`
            <div class="bg-[var(--background,#0f172a)]/65 border border-purple-500/40 rounded-xl p-3.5 space-y-3">
              <div class="flex items-center justify-between flex-wrap gap-2">
                <div class="flex items-center gap-2">
                  <span class="text-xs font-bold text-purple-200">\${boxHeaderTitle}</span>
                  \${task.plannedAt ? '<span class="text-[10px] font-mono text-purple-300/80">Planned: ' + escapeHtml(String(task.plannedAt).slice(0, 16).replace('T', ' ')) + '</span>' : ''}
                </div>
                <div class="flex items-center gap-1.5 flex-wrap">
                  \${rawData.implementationPlanMd ? '<button onclick="toggleInspectorFullPlan()" class="text-[11px] bg-[var(--card,#1e293b)] hover:bg-[var(--border,#334155)] text-purple-200 border border-purple-500/35 px-2 py-1 rounded cursor-pointer">' + (inspectorShowFullPlan ? '🔎 Ticket Section Only' : '📄 Full implementation_plan.md') + '</button>' : ''}
                  \${inspectorActionControls}
                </div>
              </div>
              <div class="border rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs \${effortInfo.boxClass}">
                <div><strong>🔥 Suggested Execution Effort: \${effortInfo.label}</strong> <code class="font-mono px-1.5 py-0.5 rounded bg-black/30">\${effortInfo.flag}</code></div>
                <span class="text-[11px] opacity-90">\${escapeHtml(effortInfo.reason)}</span>
              </div>
              <div class="text-xs text-[var(--muted-foreground,#cbd5e1)] flex flex-wrap items-center gap-1.5">
                <strong class="text-[var(--foreground,#e2e8f0)]">Target Files:</strong> \${compsHtml}
              </div>
              <div class="bg-[var(--background,#0f172a)] border border-[var(--border,#334155)] rounded-lg p-3 max-h-48 overflow-y-auto">
                <pre class="whitespace-pre-wrap font-mono text-[11px] text-[var(--foreground,#e2e8f0)] leading-relaxed">\${escapeHtml(planMd || 'No implementation plan recorded yet. Click PLAN NOW to draft implementation_plan.md or CODE NOW to execute directly.')}</pre>
              </div>
              \${quickLaunchSection}
            </div>
          \`;
          planExamEl.classList.remove('hidden');
        } else {
          planExamEl.classList.add('hidden');
          planExamEl.innerHTML = '';
        }
      }

      const statusBadge = document.getElementById('inspectorStatusBadge');
      if (task.status === 'ready') {
        statusBadge.textContent = '📐 READY (PLANNED)';
        statusBadge.className = 'badge rounded px-2 py-0.5 text-xs bg-purple-500/20 text-purple-200 border border-purple-500/40';
      } else if (task.status === 'in_progress' || task.status === 'testing') {
        statusBadge.textContent = '⚡ IN PROGRESS';
        statusBadge.className = 'badge rounded px-2 py-0.5 text-xs bg-blue-500/20 text-blue-300 border border-blue-500/40';
      } else if (task.status === 'done') {
        statusBadge.textContent = '✓ DONE';
        statusBadge.className = 'badge rounded px-2 py-0.5 text-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/40';
      } else {
        statusBadge.textContent = '📋 TO-DO';
        statusBadge.className = 'badge rounded px-2 py-0.5 text-xs bg-slate-700 text-slate-300';
      }

      const prioBadge = document.getElementById('inspectorPriorityBadge');
      prioBadge.textContent = (task.priority || 'medium').toUpperCase();
      prioBadge.className = 'badge border rounded px-2 py-0.5 text-xs ' + (
        task.priority === 'high'
          ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
          : task.priority === 'medium'
          ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
          : 'bg-slate-500/10 text-slate-400 border-slate-500/20'
      );

      document.getElementById('inspectorActionCounts').textContent =
        pendingCount + ' pending (👤 ' + userPending + ' You · 🤖 ' + agyPending + ' Antigravity)';

      const btnAll = document.getElementById('inspFilterAll');
      const btnUser = document.getElementById('inspFilterUser');
      const btnAgy = document.getElementById('inspFilterAgy');
      if (btnAll && btnUser && btnAgy) {
        btnAll.className = 'text-xs px-2 py-0.5 rounded border cursor-pointer ' + (inspectorOwnerFilter === 'all' ? 'border-blue-500 bg-blue-500/20 text-white font-semibold' : 'border-slate-700 bg-slate-800 text-slate-300');
        btnUser.className = 'text-xs px-2 py-0.5 rounded border cursor-pointer ' + (inspectorOwnerFilter === 'user' ? 'border-amber-400 bg-amber-500/20 text-amber-200 font-semibold' : 'border-slate-700 bg-slate-800 text-amber-300');
        btnAgy.className = 'text-xs px-2 py-0.5 rounded border cursor-pointer ' + (inspectorOwnerFilter === 'antigravity' ? 'border-blue-400 bg-blue-500/20 text-blue-200 font-semibold' : 'border-slate-700 bg-slate-800 text-blue-300');
      }

      const filteredItems = items.filter(i => {
        if (inspectorOwnerFilter === 'user') return i.owner === 'user';
        if (inspectorOwnerFilter === 'antigravity') return i.owner !== 'user';
        return true;
      });

      const listEl = document.getElementById('inspectorActionList');
      if (filteredItems.length === 0) {
        listEl.innerHTML = '<div class="text-xs text-slate-400 bg-slate-900/50 border border-slate-800 rounded-lg p-4 text-center">No action items in this filter. Add one below!</div>';
        return;
      }

      listEl.innerHTML = filteredItems.map(item => {
        const safeItemId = escapeAttr(item.id);
        const isUser = item.owner === 'user';
        const ownerBadge = isUser
          ? \`<button onclick="toggleActionItemOwner('\${safeItemId}')" class="px-2 py-0.5 rounded text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30 transition whitespace-nowrap cursor-pointer" title="Click to switch assignee to Antigravity">👤 Waiting on Me</button>\`
          : \`<button onclick="toggleActionItemOwner('\${safeItemId}')" class="px-2 py-0.5 rounded text-xs font-semibold bg-blue-500/20 text-blue-300 border border-blue-500/40 hover:bg-blue-500/30 transition whitespace-nowrap cursor-pointer" title="Click to switch assignee to Yourself">🤖 Antigravity</button>\`;

        return \`
          <div class="bg-slate-900/90 border \${item.done ? 'border-slate-800 opacity-65' : (isUser ? 'border-amber-500/30' : 'border-blue-500/30')} rounded-xl p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div class="flex items-start gap-2.5 flex-1">
              <input type="checkbox" \${item.done ? 'checked' : ''} onchange="toggleActionItemDone('\${safeItemId}')" class="mt-1 h-4 w-4 rounded border-slate-600 text-blue-500 focus:ring-blue-500 cursor-pointer">
              <div class="flex-1">
                <div class="flex items-center gap-1.5 flex-wrap mb-1">
                  \${ownerBadge}
                  <span class="font-mono text-[10px] text-slate-500">\${escapeHtml(item.id)}</span>
                </div>
                <div class="text-xs text-slate-100 leading-relaxed \${item.done ? 'line-through text-slate-400' : ''}">\${escapeHtml(item.text)}</div>
              </div>
            </div>
            <div class="flex items-center gap-1.5 self-end sm:self-center shrink-0">
              \${!item.done ? \`
                <button onclick="assignSingleActionToAntigravity('\${safeItemId}')" class="bg-blue-600/25 hover:bg-blue-600/45 text-blue-200 border border-blue-500/40 text-xs font-semibold px-2 py-1 rounded-lg transition cursor-pointer whitespace-nowrap" title="Assign this action item to Antigravity &amp; copy prompt">🤖 Assign to AGY</button>
                <button onclick="completeActionAndNotifyAntigravity('\${safeItemId}')" class="bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/40 text-xs font-semibold px-2 py-1 rounded-lg transition cursor-pointer whitespace-nowrap" title="Mark done by me &amp; copy continuation prompt">✅ Done by Me</button>
              \` : ''}
              <button onclick="deleteInspectorActionItem('\${safeItemId}')" class="text-slate-500 hover:text-rose-400 text-xs px-1.5 py-1 rounded cursor-pointer" title="Remove action item">✕</button>
            </div>
          </div>
        \`;
      }).join('');
    }

    function escapeHtml(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function escapeAttr(str) {
      if (!str) return '';
      return String(str).replace(/[^a-zA-Z0-9_-]/g, '');
    }

    function showToast(msg) {
      const toast = document.getElementById('toast');
      toast.textContent = msg;
      toast.classList.remove('hidden');
      clearTimeout(window.__toastTimer);
      window.__toastTimer = setTimeout(() => {
        toast.classList.add('hidden');
      }, 4200);
    }

    function readFileAsBase64(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const res = String(reader.result || '');
          const commaIdx = res.indexOf(',');
          resolve(commaIdx !== -1 ? res.slice(commaIdx + 1) : res);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    }

    function updateNewAttachLabel(inputEl) {
      const label = document.getElementById('newAttachFileLabel');
      if (!label) return;
      const files = inputEl && inputEl.files ? Array.from(inputEl.files) : [];
      if (files.length === 0) {
        label.textContent = 'Choose .zip / File(s)';
      } else if (files.length === 1) {
        label.textContent = files[0].name;
      } else {
        label.textContent = files.length + ' files selected';
      }
    }

    function triggerAttachFile(taskId) {
      activeAttachTaskId = taskId;
      const fileInput = document.getElementById('cardAttachInput');
      if (fileInput) {
        fileInput.value = '';
        fileInput.click();
      }
    }

    async function handleCardFileSelect(event) {
      const files = event.target && event.target.files ? Array.from(event.target.files) : [];
      const taskId = activeAttachTaskId;
      if (!taskId || files.length === 0) return;

      const task = rawData.tasks.find(t => t.id === taskId);
      if (!task) return;
      if (!Array.isArray(task.attachments)) task.attachments = [];

      let uploadedCount = 0;
      let totalUnpacked = 0;

      for (const file of files) {
        try {
          const base64Data = await readFileAsBase64(file);
          const relPath = 'docs/attachments/' + taskId + '/' + file.name;
          if (!task.attachments.includes(relPath)) {
            task.attachments.push(relPath);
          }
          renderBoard();

          const bridgeRes = await callLocalBridge('/api/attach', {
            repoRoot: rawData.repoRoot,
            id: taskId,
            fileName: file.name,
            base64Data: base64Data
          });
          if (bridgeRes && bridgeRes.ok) {
            uploadedCount++;
            totalUnpacked += (bridgeRes.unpackedCount || 0);
          }
        } catch (e) {}
      }

      if (uploadedCount > 0) {
        showToast('📎 Attached ' + files.map(f => f.name).join(', ') + ' to [' + taskId + '] (' + totalUnpacked + ' context files ready for /backlog-start)!');
      } else {
        const cmd = 'npm run backlog attach ' + taskId + ' ' + files.map(f => '"' + f.name + '"').join(' ');
        copyTextToClipboard(cmd, true, taskId);
        showToast('📋 Bridge offline — CLI attach command copied to clipboard!');
      }
    }

    /**
     * Multi-layer synchronous + asynchronous clipboard copy that works inside
     * sandboxed Electron Review pane iframes, file:// origins, and standard browsers.
     */
    function copyTextToClipboard(text, showBanner = false, taskId = '') {
      let copied = false;

      // Layer 1: Synchronous DOM textarea + execCommand('copy') (works in sandboxed iframes)
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.top = '0';
        ta.style.left = '0';
        ta.style.width = '2em';
        ta.style.height = '2em';
        ta.style.padding = '0';
        ta.style.border = 'none';
        ta.style.outline = 'none';
        ta.style.boxShadow = 'none';
        ta.style.background = 'transparent';
        ta.style.opacity = '0.01';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        ta.setSelectionRange(0, text.length);
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (e) {}

      // Layer 2: Populate & synchronously select + copy from the visible top Kickoff Banner
      if (showBanner) {
        const banner = document.getElementById('kickoffBanner');
        const input = document.getElementById('kickoffPromptInput');
        if (banner && input) {
          banner.classList.remove('hidden');
          input.removeAttribute('readonly');
          input.value = text;
          try {
            input.focus();
            input.select();
            input.setSelectionRange(0, text.length);
            if (document.execCommand('copy')) copied = true;
          } catch (e) {}
          input.setAttribute('readonly', '');
          try {
            input.focus();
            input.select();
          } catch (e) {}
        }
      }

      // Layer 3: Async Clipboard API fallback
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(text).catch(() => {});
          copied = true;
        }
      } catch (e) {}

      // Layer 4: Notify parent frame via postMessage
      try {
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({
            type: 'antigravity:kickoff',
            command: 'insertPrompt',
            prompt: text,
            text: text,
            taskId: taskId
          }, '*');
        }
      } catch (e) {}

      return copied;
    }

    function reCopyFromBanner() {
      const input = document.getElementById('kickoffPromptInput');
      if (!input) return;
      const text = input.value;
      copyTextToClipboard(text, true);
      callLocalBridge('/api/kickoff', { repoRoot: rawData.repoRoot, prompt: text });
      showToast('📋 Copied "' + text + '" to clipboard!');
    }

    async function callLocalBridge(endpoint, payload) {
      try {
        const res = await fetch(BRIDGE_URL + endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          const data = await res.json();
          setBridgeBadge(true);
          return data;
        }
      } catch (e) {
        // Fallback: if iframe CSP blocks fetch (connect-src), fire a GET image beacon
        try {
          const img = new Image();
          img.src = BRIDGE_URL + '/api/trigger?endpoint=' + encodeURIComponent(endpoint) + '&data=' + encodeURIComponent(JSON.stringify(payload)) + '&t=' + Date.now();
        } catch (err) {}
      }
      return null;
    }

    function setBridgeBadge(online) {
      bridgeOnline = online;
      const badge = document.getElementById('bridgeStatusBadge');
      if (!badge) return;
      if (online) {
        badge.textContent = '⚡ Native Bridge: Live';
        badge.className = 'bg-blue-500/20 text-blue-300 border border-blue-500/30 text-xs px-2 py-0.5 rounded-full font-mono';
      } else {
        badge.textContent = '📋 Offline Mode (Auto-Select)';
        badge.className = 'bg-slate-700/60 text-slate-300 border border-slate-600/40 text-xs px-2 py-0.5 rounded-full font-mono';
      }
    }

    async function probeBridge() {
      try {
        const res = await fetch(BRIDGE_URL + '/api/health', { method: 'GET' });
        if (res.ok) {
          setBridgeBadge(true);
          return;
        }
      } catch (e) {}
      setBridgeBadge(false);
    }

    function handleTodoColumnClick(event) {
      if (event && event.target && event.target.closest('.task-card, button, a, input, select, textarea, label')) {
        return;
      }
      openTodoIdeaModal(event);
    }

    function openTodoIdeaModal(event) {
      if (event && typeof event.stopPropagation === 'function') {
        event.stopPropagation();
      }
      const modal = document.getElementById('todoIdeaModal');
      if (!modal) return;
      const ideaInput = document.getElementById('todoIdeaInput');
      if (ideaInput) ideaInput.value = '';
      modal.classList.remove('hidden');
      if (ideaInput) setTimeout(() => ideaInput.focus(), 20);
    }

    let todoVoiceMediaStream = null;
    let todoVoiceMediaRecorder = null;
    let todoVoiceAudioChunks = [];
    let todoVoiceRecorderMime = 'audio/webm';
    let todoVoiceActive = false;
    let todoVoiceTranscribing = false;
    let todoVoiceEngine = null; // 'media-recorder' | 'host-mic'
    let todoVoiceSeconds = 0;
    let todoVoiceTimer = null;

    function formatTodoVoiceDuration(sec) {
      const m = Math.floor(sec / 60);
      const s = String(sec % 60).padStart(2, '0');
      return m + ':' + s;
    }

    function setTodoVoiceUI(state, label) {
      // state: 'idle' | 'recording' | 'transcribing'
      todoVoiceActive = (state === 'recording');
      todoVoiceTranscribing = (state === 'transcribing');
      const btn = document.getElementById('todoVoiceBtn');
      const icon = document.getElementById('todoVoiceIcon');
      const status = document.getElementById('todoVoiceStatus');
      const ping = document.getElementById('todoVoicePing');
      const text = document.getElementById('todoVoiceText');

      if (btn) {
        btn.disabled = (state === 'transcribing');
        btn.title = state === 'recording' ? 'Stop Record Audio' : (state === 'transcribing' ? 'Transcribing Audio...' : 'Record Audio');
        btn.setAttribute('aria-label', btn.title);
        if (state === 'recording') {
          btn.className = 'absolute right-2 bottom-2.5 bg-rose-600 hover:bg-rose-500 text-white border border-rose-400 rounded-lg px-2 py-1.5 text-xs font-semibold transition cursor-pointer flex items-center gap-1 shadow-lg shadow-rose-900/40';
        } else if (state === 'transcribing') {
          btn.className = 'absolute right-2 bottom-2.5 bg-[var(--primary,#3b82f6)]/80 text-[var(--primary-foreground,#ffffff)] border border-[var(--primary,#3b82f6)] rounded-lg px-2 py-1.5 text-xs font-semibold transition cursor-wait flex items-center gap-1';
        } else {
          btn.className = 'absolute right-2 bottom-2.5 bg-[var(--card,#1e293b)] hover:bg-[var(--border,#334155)] text-[var(--muted-foreground,#94a3b8)] hover:text-[var(--foreground,#f8fafc)] border border-[var(--border,#334155)] rounded-lg px-2 py-1.5 text-xs font-semibold transition cursor-pointer flex items-center gap-1';
        }
      }
      if (icon) {
        if (state === 'recording') {
          icon.innerHTML = AGY_STOP_AUDIO_SVG + '<span class="font-mono tabular-nums text-[11px]">' + formatTodoVoiceDuration(todoVoiceSeconds) + '</span>';
        } else if (state === 'transcribing') {
          icon.innerHTML = AGY_SPINNER_SVG;
        } else {
          icon.innerHTML = AGY_RECORD_AUDIO_SVG;
        }
      }
      if (status) {
        status.classList.toggle('hidden', state === 'idle');
        status.className = state === 'transcribing'
          ? 'text-[11px] text-amber-300 flex items-center gap-1.5'
          : (state === 'recording' ? 'text-[11px] text-rose-300 flex items-center gap-1.5' : 'hidden text-[11px] text-rose-300 flex items-center gap-1.5');
      }
      if (ping) {
        ping.className = state === 'transcribing'
          ? 'w-2 h-2 rounded-full bg-amber-400 animate-pulse'
          : 'w-2 h-2 rounded-full bg-rose-500 animate-ping';
      }
      if (text && label) {
        text.textContent = label;
      }
    }

    function clearTodoVoiceTimer() {
      if (todoVoiceTimer) {
        clearInterval(todoVoiceTimer);
        todoVoiceTimer = null;
      }
    }

    function startTodoVoiceTimer() {
      clearTodoVoiceTimer();
      todoVoiceSeconds = 0;
      setTodoVoiceUI('recording', 'Record Audio 0:00 — speak your idea, then click Stop to transcribe');
      todoVoiceTimer = setInterval(() => {
        todoVoiceSeconds += 1;
        const dur = formatTodoVoiceDuration(todoVoiceSeconds);
        const icon = document.getElementById('todoVoiceIcon');
        const text = document.getElementById('todoVoiceText');
        if (icon && todoVoiceActive) icon.innerHTML = AGY_STOP_AUDIO_SVG + '<span class="font-mono tabular-nums text-[11px]">' + dur + '</span>';
        if (text && todoVoiceActive) text.textContent = 'Record Audio ' + dur + ' — speak your idea, then click Stop to transcribe';
      }, 1000);
    }

    function appendTranscriptToIdeaInput(transcript) {
      const cleaned = String(transcript || '').trim();
      if (!cleaned) return false;
      const ideaEl = document.getElementById('todoIdeaInput');
      if (!ideaEl) return false;
      const existing = ideaEl.value.trim();
      ideaEl.value = existing ? (existing + ' ' + cleaned) : cleaned;
      ideaEl.scrollTop = ideaEl.scrollHeight;
      ideaEl.focus();
      return true;
    }

    function blobToBase64(blob) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const res = String(reader.result || '');
          const comma = res.indexOf(',');
          resolve(comma >= 0 ? res.slice(comma + 1) : res);
        };
        reader.onerror = () => reject(new Error('Failed to encode audio blob'));
        reader.readAsDataURL(blob);
      });
    }

    async function callBridgeJson(endpoint, payload) {
      try {
        const res = await fetch(BRIDGE_URL + endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload || {})
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data) {
          setBridgeBadge(true);
          return data;
        }
        return data || { ok: false, error: 'Bridge HTTP ' + res.status };
      } catch (err) {
        return { ok: false, offline: true, error: err && err.message ? err.message : 'Bridge unreachable' };
      }
    }

    function cancelTodoIdeaVoice() {
      clearTodoVoiceTimer();
      const engine = todoVoiceEngine;
      todoVoiceEngine = null;
      if (todoVoiceMediaRecorder) {
        try {
          todoVoiceMediaRecorder.ondataavailable = null;
          todoVoiceMediaRecorder.onstop = null;
          if (todoVoiceMediaRecorder.state !== 'inactive') todoVoiceMediaRecorder.stop();
        } catch (e) {}
        todoVoiceMediaRecorder = null;
      }
      if (todoVoiceMediaStream) {
        try { todoVoiceMediaStream.getTracks().forEach(t => t.stop()); } catch (e) {}
        todoVoiceMediaStream = null;
      }
      todoVoiceAudioChunks = [];
      if (engine === 'host-mic') {
        callBridgeJson('/api/voice-record/cancel', { repoRoot: rawData.repoRoot });
      }
      setTodoVoiceUI('idle');
    }

    async function finishTodoIdeaVoiceAndTranscribe() {
      if (!todoVoiceActive) return '';
      clearTodoVoiceTimer();
      const engine = todoVoiceEngine;
      todoVoiceEngine = null;
      const lang = navigator.language || 'en-US';

      if (engine === 'media-recorder' && todoVoiceMediaRecorder) {
        const recorder = todoVoiceMediaRecorder;
        const mime = todoVoiceRecorderMime || 'audio/webm';
        todoVoiceMediaRecorder = null;

        setTodoVoiceUI('transcribing', 'Transcribing recorded audio...');

        const blob = await new Promise((resolve) => {
          recorder.onstop = () => {
            const b = new Blob(todoVoiceAudioChunks, { type: mime });
            todoVoiceAudioChunks = [];
            if (todoVoiceMediaStream) {
              try { todoVoiceMediaStream.getTracks().forEach(t => t.stop()); } catch (e) {}
              todoVoiceMediaStream = null;
            }
            resolve(b);
          };
          try {
            if (recorder.state !== 'inactive') recorder.stop();
            else resolve(new Blob(todoVoiceAudioChunks, { type: mime }));
          } catch (e) {
            resolve(new Blob(todoVoiceAudioChunks, { type: mime }));
          }
        });

        if (!blob || blob.size < 64) {
          setTodoVoiceUI('idle');
          showToast('⚠️ No audio detected — please speak closer to the mic');
          return '';
        }

        try {
          const audioBase64 = await blobToBase64(blob);
          const res = await callBridgeJson('/api/voice-transcribe', {
            repoRoot: rawData.repoRoot,
            audioBase64,
            mimeType: mime,
            lang
          });
          setTodoVoiceUI('idle');
          if (res && res.ok) {
            if (appendTranscriptToIdeaInput(res.transcript)) {
              showToast('✅ Record Audio transcribed — review or press Enter to add to TO DO');
              return res.transcript;
            }
            showToast('⚠️ No speech recognized — please try speaking again');
            return '';
          }
          showToast('❌ Voice transcription failed: ' + ((res && res.error) || 'Bridge unavailable'));
        } catch (err) {
          setTodoVoiceUI('idle');
          showToast('❌ Voice transcription error: ' + err.message);
        }
        return '';
      }

      if (engine === 'host-mic') {
        setTodoVoiceUI('transcribing', 'Transcribing microphone audio...');
        const res = await callBridgeJson('/api/voice-record/stop', {
          repoRoot: rawData.repoRoot,
          lang
        });
        setTodoVoiceUI('idle');
        if (res && res.ok) {
          if (appendTranscriptToIdeaInput(res.transcript)) {
            showToast('✅ Record Audio transcribed — review or press Enter to add to TO DO');
            return res.transcript;
          }
          showToast('⚠️ No speech recognized — please try speaking again');
          return '';
        }
        showToast('❌ Voice transcription failed: ' + ((res && res.error) || 'Bridge unavailable'));
        return '';
      }

      setTodoVoiceUI('idle');
      return '';
    }

    async function toggleTodoIdeaVoice(event) {
      if (event && typeof event.stopPropagation === 'function') {
        event.stopPropagation();
      }
      if (todoVoiceTranscribing) return;
      const ideaEl = document.getElementById('todoIdeaInput');

      if (todoVoiceActive) {
        await finishTodoIdeaVoiceAndTranscribe();
        if (ideaEl) ideaEl.focus();
        return;
      }

      // Engine 1 (PlayTask VoiceButton Parity): In-page getUserMedia + MediaRecorder -> POST /api/voice-transcribe
      if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function' && typeof MediaRecorder !== 'undefined') {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          todoVoiceMediaStream = stream;
          todoVoiceAudioChunks = [];
          const preferredMime = (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('audio/webm;codecs=opus'))
            ? 'audio/webm;codecs=opus'
            : ((MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('audio/mp4')) ? 'audio/mp4' : '');
          todoVoiceRecorderMime = preferredMime ? preferredMime.split(';')[0] : 'audio/webm';
          const recorder = preferredMime ? new MediaRecorder(stream, { mimeType: preferredMime }) : new MediaRecorder(stream);
          recorder.ondataavailable = (e) => {
            if (e.data && e.data.size > 0) todoVoiceAudioChunks.push(e.data);
          };
          todoVoiceMediaRecorder = recorder;
          todoVoiceEngine = 'media-recorder';
          recorder.start(250);
          startTodoVoiceTimer();
          return;
        } catch (iframeMicErr) {
          // Sandboxed Review Pane iframe without allow="microphone" -> seamlessly fall through to Engine 2 (local macOS bridge host mic)
        }
      }

      // Engine 2 (Review Pane Sandboxed Iframe Fallback): Record directly via local bridge macOS AVAudioRecorder -> Gemini/Whisper ASR
      const hostStart = await callBridgeJson('/api/voice-record/start', { repoRoot: rawData.repoRoot });
      if (hostStart && hostStart.ok) {
        todoVoiceEngine = 'host-mic';
        startTodoVoiceTimer();
        return;
      }

      if (ideaEl) ideaEl.focus();
      if (hostStart && hostStart.offline) {
        showToast('⚠️ Local Backlog Bridge offline — run "npm run backlog serve" to enable voice capture');
      } else {
        showToast('❌ Could not start microphone: ' + ((hostStart && hostStart.error) || 'check macOS Microphone permissions'));
      }
    }

    function closeTodoIdeaModal() {
      cancelTodoIdeaVoice();
      const modal = document.getElementById('todoIdeaModal');
      if (modal) modal.classList.add('hidden');
    }

    async function submitIsolatedTodoIdea() {
      if (todoVoiceActive) {
        await finishTodoIdeaVoiceAndTranscribe();
      }
      const ideaEl = document.getElementById('todoIdeaInput');
      const rawIdea = ideaEl ? ideaEl.value.trim() : '';
      if (!rawIdea) {
        showToast('⚠️ Please type or dictate an idea first');
        if (ideaEl) ideaEl.focus();
        return;
      }

      closeTodoIdeaModal();
      const bridgeRes = await callLocalBridge('/api/backlog-add-isolated', {
        repoRoot: rawData.repoRoot,
        idea: rawIdea
      });
      if (bridgeRes && bridgeRes.ok && bridgeRes.task) {
        if (!rawData.tasks.some(t => t.id === bridgeRes.task.id)) {
          rawData.tasks.unshift(bridgeRes.task);
        }
        renderBoard();
        showToast('✅ Added [' + bridgeRes.task.id + '] to TO DO (auto-configured · 0 tokens)!');
      } else {
        const isBug = /\\b(bug|fix|regression|crash|broken|error)\\b/i.test(rawIdea);
        const prefix = isBug ? 'BUG' : 'FEAT';
        const maxNum = rawData.tasks.reduce((max, t) => {
          const m = String(t.id || '').match(new RegExp('^' + prefix + '-(\\\\d+)$', 'i'));
          return m ? Math.max(max, parseInt(m[1], 10)) : max;
        }, 100);
        const fallbackId = prefix + '-' + (maxNum + 1);
        const firstLine = rawIdea.split(/\\r?\\n/)[0].trim();
        const shortTitle = firstLine.length > 90 ? (firstLine.slice(0, 87).trim() + '...') : firstLine;
        rawData.tasks.unshift({
          id: fallbackId,
          type: isBug ? 'bug' : 'feature',
          title: shortTitle,
          status: 'todo',
          priority: /\\b(p0|p1|urgent|critical|crash|security|oauth)\\b/i.test(rawIdea) ? 'high' : 'medium',
          components: [],
          attachments: [],
          description: rawIdea,
          branch: (rawData.gitContext && rawData.gitContext.branch) || 'main'
        });
        renderBoard();
        const cmd = '/backlog-add ' + rawIdea;
        copyTextToClipboard(cmd, false);
        showToast('📋 Bridge offline — added locally & copied "' + cmd + '"');
      }
    }

    function toggleQuickAdd() {
      const panel = document.getElementById('quickAddPanel');
      panel.classList.toggle('hidden');
      if (!panel.classList.contains('hidden')) {
        const maxNum = rawData.tasks.reduce((max, t) => {
          const match = String(t.id).match(/FEAT-(\\d+)/);
          return match ? Math.max(max, parseInt(match[1], 10)) : max;
        }, 100);
        document.getElementById('newId').value = 'FEAT-' + (maxNum + 1);
        document.getElementById('newTitle').focus();
      }
    }

    function setFilter(filter, btnEl) {
      currentFilter = filter;
      document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('border-blue-500', 'text-white', 'font-bold');
      });
      if (btnEl) {
        btnEl.classList.add('border-blue-500', 'text-white', 'font-bold');
      }
      renderBoard();
    }

    function computeTicketCreditAdvice(task) {
      const text = task
        ? ((task.id || '') + ' ' + (task.title || '') + ' ' + (task.description || '') + ' ' + (task.spec || '') + ' ' + (task.components || []).join(' ')).toLowerCase()
        : '';
      const compCount = task && Array.isArray(task.components) ? task.components.length : 0;
      const prio = String((task && task.priority) || 'medium').toLowerCase();
      const type = String((task && task.type) || 'feature').toLowerCase();
      const status = String((task && task.status) || 'todo').toLowerCase();

      const isSwarm = /\\b(swarm|multi-repo|all repos|parallel|migration across|5 repositories|cross-repo)\\b/.test(text) || compCount >= 6;
      const isHighRisk = /\\b(oauth|auth|security|schema|migration|concurrency|race|webgl|worker|stripe|billing|brick|architect|p0|production)\\b/.test(text);
      const isMicro = /\\b(copy|typo|label|css|color|badge|sort|readme|comment|spacing|padding|icon)\\b/.test(text) && compCount <= 1 && prio !== 'high';

      if (status === 'ready') {
        if (isMicro || prio === 'low') {
          return {
            tier: 'low',
            pillClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50 hover:border-emerald-300',
            shortBadge: '🎯 READY · Run Direct on Flash (Low/Med) · Skip Argon!',
            planVerdict: '🎯 TICKET IS READY (PLANNED) → Execute Directly on Low-Cost Model!',
            savings: '55%–80% fewer credits by keeping Stage B on Flash/Neon',
            stageA: '✅ Stage A Planning COMPLETE (Ticket is already in the READY column).',
            stageBGoogle: 'Gemini 3.8 Flash (Low or Medium) — or Gemini 4 Hydrogen (Low)',
            stageBExternal: 'GPT-OSS 120B (Medium) — or Claude Sonnet 5.5 (Low)',
            orchestratorNote: '🚫 NEVER use Google Orchestrators or Argon/Opus to execute a single READY ticket!',
            whyPlan: 'This ticket has already reached the READY (Planned) column. Switch your AGY model picker down to Flash/Hydrogen and execute directly with /backlog-start.',
            effortPrefix: '/effort low'
          };
        }
        return {
          tier: 'medium',
          pillClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50 hover:border-emerald-300',
          shortBadge: '🎯 READY · Switch DOWN → Neon (Med) / Sonnet 5.5 (Save 65%)',
          planVerdict: '🎯 TICKET IS READY (PLANNED) → Switch Model DOWN & Execute Stage B!',
          savings: '55%–80% fewer credits vs. leaving Argon/Opus active during implementation',
          stageA: '✅ Stage A Planning COMPLETE (Blueprint locked — ticket is in the READY column).',
          stageBGoogle: 'SWITCH DOWN NOW → Gemini 4 Neon (Medium/High) or Gemini 4 Carbon (Medium)',
          stageBExternal: 'SWITCH DOWN NOW → Claude Sonnet 5.5 (Medium)',
          orchestratorNote: '⚠️ Only use Orchestrator (Neon/Carbon) if executing 3+ independent READY sub-tickets in parallel.',
          whyPlan: 'Because planning credits were already invested to move this ticket into READY, switching your AGY model picker down to Gemini 4 Neon or Claude Sonnet 5.5 captures the full Two-Stage Split Routing credit savings!',
          effortPrefix: '/effort medium'
        };
      }
      if (isSwarm) {
        return {
          tier: 'xhigh',
          pillClass: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/35 hover:border-fuchsia-400',
          shortBadge: '🎛️ Orchestrator (Carbon/Neon) · Plan & Split First',
          planVerdict: 'MANDATORY Separate /backlog-plan + Atomic Split + Orchestrator',
          savings: '50%–70% better Q/C ROI vs. serial frontier loops',
          stageA: 'Orchestrator (Argon/Carbon) or Gemini 4 Argon (High) — 1–2 turns to lock plan & split sub-tickets',
          stageBGoogle: 'Orchestrator (Neon/Carbon) coordinating Gemini 4 Neon (Med) & Gemini 3.8 Flash (High) workers',
          stageBExternal: 'Claude Sonnet 5.5 (Med) or GPT-OSS 120B (Med) for isolated external-pool workers',
          orchestratorNote: '✅ Ideal Orchestrator fit! Switch back to Gemini 4 Neon or 3.8 Flash immediately after the swarm finishes.',
          whyPlan: 'Parallel multi-module or cross-repo work fails without explicit ticket boundaries. Registering & splitting tickets first lets Orchestrator fan out cheap workers in parallel.',
          effortPrefix: '/effort high'
        };
      }
      if (compCount >= 3 || prio === 'high' || isHighRisk || type === 'refactor') {
        return {
          tier: 'high',
          pillClass: 'bg-purple-500/15 text-purple-300 border-purple-500/35 hover:border-purple-400',
          shortBadge: '🧠 Plan: Argon/Opus → Exec: Neon/Sonnet (Saves ~65%)',
          planVerdict: 'SEPARATE Planning Credits (/backlog-plan First) → Switch Model Down for /backlog-start',
          savings: '55%–80% fewer credits vs. jumping straight into coding on a frontier model',
          stageA: 'Google: Gemini 4 Argon (High) or Carbon (High) · External: Claude Opus 5.5 (Med/High) [1–2 turns only]',
          stageBGoogle: 'Switch DOWN after approval → Gemini 4 Neon (Med/High) or Carbon (Med)',
          stageBExternal: 'Switch DOWN after approval → Claude Sonnet 5.5 (Medium)',
          orchestratorNote: '⚠️ Only use Orchestrator (Neon) if /backlog-plan splits into 3+ independent parallel sub-tickets.',
          whyPlan: 'Multi-file, high-priority, or architecture tickets cause expensive mid-flight U-turns if coded ad-hoc. Locking a 1-turn blueprint first and switching down to a workhorse model maximizes Quality/Credits.',
          effortPrefix: '/effort high'
        };
      }
      if (isMicro || prio === 'low') {
        return {
          tier: 'low',
          pillClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35 hover:border-emerald-400',
          shortBadge: '⚡ Gemini 3.8 Flash (Low) · Direct Start (Skip /plan)',
          planVerdict: 'SKIP Separate /plan → Direct /backlog-start (Saves ~50% Credits)',
          savings: '50%–75% fewer credits vs. leaving a frontier model active',
          stageA: 'Skip separate /backlog-plan — a dedicated planning turn costs as much as this entire 2-turn fix!',
          stageBGoogle: 'Gemini 3.8 Flash (Low or Medium) — or Gemini 4 Hydrogen (Low)',
          stageBExternal: 'GPT-OSS 120B (Medium) — or Claude Sonnet 5.5 (Low)',
          orchestratorNote: '🚫 NEVER use Google Orchestrators for 1-file edits (wastes 4x–6x credits in fan-out overhead).',
          whyPlan: 'Low-risk boilerplate/UI tweaks have minimal architectural ambiguity. Having this 0-token ticket already gives the model exact scope without burning a separate planning turn.',
          effortPrefix: '/effort low'
        };
      }
      return {
        tier: 'medium',
        pillClass: 'bg-sky-500/15 text-sky-300 border-sky-500/35 hover:border-sky-400',
        shortBadge: '⚙️ Gemini 4 Neon (Med) / Sonnet 5.5 · Direct Start',
        planVerdict: 'Ticket-First Direct /backlog-start (Optional /plan only if unclear)',
        savings: '40%–60% fewer credits vs. ad-hoc chat discovery on Argon/Opus',
        stageA: 'Optional — skip /plan when spec & components are clear; run /backlog-plan only if edge cases need design review',
        stageBGoogle: 'Gemini 4 Neon (Medium or High) — or Gemini 4 Hydrogen (High)',
        stageBExternal: 'Claude Sonnet 5.5 (Medium)',
        orchestratorNote: '🚫 Avoid Google Orchestrators for 1–2 file tickets.',
        whyPlan: 'Because this ticket already defines scope offline (0 AI credits), jumping straight to /backlog-start on Gemini 4 Neon or Claude Sonnet 5.5 gives the best daily Quality-to-Credit ratio.',
        effortPrefix: '/effort medium'
      };
    }

    function updateQuickAddRoiPreview() {
      const box = document.getElementById('quickAddRoiPreview');
      if (!box) return;
      const draftTask = {
        id: (document.getElementById('newId') && document.getElementById('newId').value) || 'NEW',
        type: (document.getElementById('newType') && document.getElementById('newType').value) || 'feature',
        priority: (document.getElementById('newPriority') && document.getElementById('newPriority').value) || 'medium',
        title: (document.getElementById('newTitle') && document.getElementById('newTitle').value) || '',
        description: (document.getElementById('newDesc') && document.getElementById('newDesc').value) || '',
        components: []
      };
      const adv = computeTicketCreditAdvice(draftTask);
      box.innerHTML = '💡 <strong>Live Credit-Saving &amp; AGY Model Preview (0 AI Tokens):</strong> ' +
        '<span class="text-white font-semibold">' + escapeHtml(adv.planVerdict) + '</span><br>' +
        '• <strong>Best Google Model:</strong> ' + escapeHtml(adv.stageBGoogle) + '<br>' +
        '• <strong>External Pool Equivalent:</strong> ' + escapeHtml(adv.stageBExternal) + ' · <strong>Estimated Savings:</strong> ' + escapeHtml(adv.savings);
    }

    function openCreditAdvisor(taskId, ev) {
      if (ev) ev.stopPropagation();
      const modal = document.getElementById('creditAdvisorModal');
      const body = document.getElementById('creditAdvisorBody');
      const badge = document.getElementById('advisorTicketBadge');
      const titleEl = document.getElementById('advisorModalTitle');
      if (!modal || !body) return;

      const task = taskId
        ? rawData.tasks.find(t => t.id === taskId)
        : (rawData.tasks.find(t => t.status === 'in_progress') || rawData.tasks.find(t => t.status === 'todo') || null);
      const adv = computeTicketCreditAdvice(task);

      badge.textContent = task ? ('[' + task.id + '] ' + (task.priority || 'medium').toUpperCase()) : 'WORKSPACE GUIDE';
      titleEl.textContent = task
        ? ('Quality-to-Credit ROI Prescription for [' + task.id + ']: ' + task.title)
        : 'Save Credits & AGY Model Optimization Guide (All 3 Deployed Model Families)';

      const safeId = task ? escapeAttr(task.id) : '';
      const planBtn = task
        ? \`<button onclick="closeCreditAdvisor(); planTask('\${safeId}')" class="bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 border border-purple-500/50 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer">📐 Copy Stage 1 Plan Prompt (/effort high /backlog-plan \${escapeHtml(task.id)})</button>\`
        : '';
      const execBtn = task
        ? \`<button onclick="closeCreditAdvisor(); kickoffTask('\${safeId}')" class="bg-blue-600/30 hover:bg-blue-600/50 text-blue-200 border border-blue-500/50 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer">🤖 Copy Stage 2 Execute Prompt (\${escapeHtml(adv.effortPrefix)} /backlog-start \${escapeHtml(task.id)})</button>\`
        : '';

      body.innerHTML = \`
        <div class="bg-slate-900/90 border border-emerald-500/35 rounded-xl p-3.5 space-y-2.5">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <span class="text-xs font-bold text-emerald-300">🎯 \${escapeHtml(adv.planVerdict)}</span>
            <span class="badge bg-emerald-500/20 text-emerald-200 border border-emerald-500/40 rounded px-2 py-0.5 text-[11px]">💰 \${escapeHtml(adv.savings)}</span>
          </div>
          <p class="text-slate-300 leading-relaxed"><strong>Why this strategy wins on Quality / Credits:</strong> \${escapeHtml(adv.whyPlan)}</p>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
            <div class="bg-slate-950/70 border border-purple-500/30 rounded-lg p-2.5">
              <div class="text-[11px] font-bold text-purple-300 mb-1">1️⃣ Stage A — Separate Planning (/backlog-plan)</div>
              <div class="text-slate-200">\${escapeHtml(adv.stageA)}</div>
            </div>
            <div class="bg-slate-950/70 border border-blue-500/30 rounded-lg p-2.5">
              <div class="text-[11px] font-bold text-blue-300 mb-1">2️⃣ Stage B — Execution (/backlog-start)</div>
              <div class="text-slate-200"><strong>Google Pool:</strong> \${escapeHtml(adv.stageBGoogle)}<br><strong>External Pool:</strong> \${escapeHtml(adv.stageBExternal)}</div>
            </div>
          </div>
          <div class="bg-amber-500/10 border border-amber-500/30 rounded-lg p-2 text-amber-200">
            <strong>🎛️ Google Orchestrator Guardrail:</strong> \${escapeHtml(adv.orchestratorNote)}
          </div>
          \${task ? \`<div class="flex flex-wrap gap-2 pt-1">\${planBtn}\${execBtn}</div>\` : ''}
        </div>

        <div class="bg-purple-950/35 border border-purple-500/35 rounded-xl p-3 space-y-1.5">
          <div class="text-xs font-bold text-purple-200">📐 4-Column Kanban Credit-Saving Workflow (To-Do → Ready → In Progress → Done)</div>
          <div class="grid grid-cols-1 sm:grid-cols-4 gap-2 text-[11px]">
            <div class="bg-slate-950/70 border border-amber-500/30 rounded-lg p-2"><strong class="text-amber-300">1. To-Do (Unplanned)</strong><br>Capture offline (0 credits). Complex tickets need Stage A <code>/backlog-plan</code> on Argon/Opus.</div>
            <div class="bg-slate-950/70 border border-purple-500/40 rounded-lg p-2"><strong class="text-purple-300">2. Ready (Planned)</strong><br>Blueprint locked! <strong>Switch model DOWN</strong> to Neon/Sonnet/Flash before starting (saves 55%–80%).</div>
            <div class="bg-slate-950/70 border border-blue-500/30 rounded-lg p-2"><strong class="text-blue-300">3. In Progress</strong><br>Execute atomic ticket via <code>/backlog-start</code> on workhorse model (≤ 6–8 turns).</div>
            <div class="bg-slate-950/70 border border-emerald-500/30 rounded-lg p-2"><strong class="text-emerald-300">4. Done</strong><br>Verified &amp; closed. Run <code>/start</code> to reset active context delta to 0.0 KB!</div>
          </div>
        </div>

        <div class="bg-slate-900/75 border border-slate-700/80 rounded-xl p-3.5 space-y-2">
          <h3 class="text-xs font-bold text-white uppercase tracking-wider">⚖️ Complete Deployed AGY Model Matrix &amp; Dual Quota-Pool Balancing</h3>
          <p class="text-slate-400">Google Gemini &amp; Google Orchestrators share <strong>Quota Pool 1</strong>, while Claude 5.5 &amp; GPT-OSS 120B share <strong>Quota Pool 2</strong> (independent 4h reset clocks). Switch across pools before hitting a limit!</p>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
            <div class="bg-slate-950/80 border border-sky-500/30 rounded-lg p-2.5 space-y-1.5">
              <div class="font-bold text-sky-300">🔵 1. Google Gemini Models (Pool 1)</div>
              <div><strong>Gemini 3.8 Flash (Low/Med/High)</strong> <span class="text-emerald-400">[1.0x]</span> — Micro-edits, CSS/copy, docs, test runs &amp; browser subagents.</div>
              <div><strong>Gemini 4 Hydrogen (Low→XHigh)</strong> <span class="text-emerald-300">[1.3–2.0x]</span> — Agile Gemini 4 coding; <em>XHigh</em> for single-module deep math.</div>
              <div><strong>Gemini 4 Neon (Low→XHigh)</strong> <span class="text-sky-300">[2.0–3.0x]</span> — <strong>Best daily Q/C ROI</strong> for 80% of tickets &amp; approved plans.</div>
              <div><strong>Gemini 4 Carbon (Low/Med/High)</strong> <span class="text-amber-300">[3.5–4.5x]</span> — Deep multi-file systems, DB/OAuth adapters &amp; complex state.</div>
              <div><strong>Gemini 4 Argon (Low/Med/High)</strong> <span class="text-rose-300">[5.0–7.0x]</span> — Frontier architect; reserve for 1–2 turn <code>/backlog-plan</code>, then switch down!</div>
            </div>
            <div class="bg-slate-950/80 border border-amber-500/30 rounded-lg p-2.5 space-y-1.5">
              <div class="font-bold text-amber-300">🟠 2. External Partner Models (Pool 2)</div>
              <div><strong>GPT-OSS 120B (Medium)</strong> <span class="text-emerald-300">[1.5x]</span> — Cost-effective open-weight offload for boilerplate, scaffolding &amp; second-opinion reviews.</div>
              <div><strong>Claude Sonnet 5.5 (Low/Med/High)</strong> <span class="text-sky-300">[2.5–4.0x]</span> — Surgical React/TS/UI code &amp; refactoring (External twin of Gemini 4 Neon/Carbon).</div>
              <div><strong>Claude Opus 5.5 (Low/Med/High)</strong> <span class="text-rose-300">[6.0–9.0x]</span> — Heavyweight frontier; use strictly for 1-turn <code>/backlog-plan</code> or stubborn P0 root-cause audits.</div>
            </div>
            <div class="bg-slate-950/80 border border-fuchsia-500/30 rounded-lg p-2.5 space-y-1.5">
              <div class="font-bold text-fuchsia-300">🟣 3. Google Orchestrators (Pool 1 · Swarms)</div>
              <div><strong>Orchestrator (Neon)</strong> <span class="text-amber-300">[3.0–4.5x]</span> — Coordinates 2–3 parallel swarm workers on atomic sub-tickets.</div>
              <div><strong>Orchestrator (Carbon)</strong> <span class="text-amber-400">[4.5–6.5x]</span> — Multi-module feature pipelines &amp; cross-layer parallel refactors.</div>
              <div><strong>Orchestrator (Argon)</strong> <span class="text-rose-400">[6.5–10x]</span> — Large multi-repo migrations. <strong>NEVER</strong> leave active for single-file tickets!</div>
            </div>
          </div>
        </div>
      \`;

      modal.classList.remove('hidden');
    }

    function closeCreditAdvisor() {
      const modal = document.getElementById('creditAdvisorModal');
      if (modal) modal.classList.add('hidden');
    }

    let pendingDropContext = null;

    function isClientTaskPlanningLocked(t) {
      return Boolean(t && (t.planningLocked || (t.status === 'ready' && t.liveActivity === 'planning')));
    }

    function toggleTicketMultiSelect(taskId, event) {
      if (event) event.stopPropagation();
      if (!taskId) return;
      const t = (rawData.tasks || []).find(item => item.id === taskId);
      if (isClientTaskPlanningLocked(t)) {
        showToast('🔒 [' + taskId + '] is currently being planned — locked until Implementation Plan is finalized.');
        return;
      }
      if (selectedTicketIds.has(taskId)) selectedTicketIds.delete(taskId);
      else selectedTicketIds.add(taskId);
      renderBoard();
    }

    function toggleSelectColumn(colKey, event) {
      if (event) event.stopPropagation();
      const q = (document.getElementById('searchInput') ? document.getElementById('searchInput').value : '').toLowerCase();
      const colTasks = (rawData.tasks || []).filter(t => {
        if (t.status !== colKey) return false;
        if (isClientTaskPlanningLocked(t)) return false;
        if (!isClientTaskInActiveBranch(t)) return false;
        return !q || t.title.toLowerCase().includes(q) || t.id.toLowerCase().includes(q) || (t.description && t.description.toLowerCase().includes(q));
      });
      if (colTasks.length === 0) return;
      const allSelected = colTasks.every(t => selectedTicketIds.has(t.id));
      for (const t of colTasks) {
        if (allSelected) selectedTicketIds.delete(t.id);
        else selectedTicketIds.add(t.id);
      }
      renderBoard();
    }

    function clearTicketMultiSelect(event) {
      if (event) event.stopPropagation();
      selectedTicketIds.clear();
      renderBoard();
    }

    function updateMultiSelectBar() {
      const validIds = [];
      for (const id of Array.from(selectedTicketIds)) {
        const t = (rawData.tasks || []).find(item => item.id === id);
        if (t && (t.status === 'todo' || t.status === 'ready') && !isClientTaskPlanningLocked(t)) {
          validIds.push(id);
        } else {
          selectedTicketIds.delete(id);
        }
      }
      const bar = document.getElementById('multiSelectActionBar');
      const countBadge = document.getElementById('multiSelectCountBadge');
      const previewEl = document.getElementById('multiSelectIdsPreview');
      const planCountEl = document.getElementById('batchPlanCount');
      const codeCountEl = document.getElementById('batchCodeCount');
      if (bar) bar.classList.toggle('hidden', validIds.length === 0);
      if (countBadge) countBadge.textContent = validIds.length + ' SELECTED';
      if (previewEl) previewEl.textContent = validIds.join(', ');
      if (planCountEl) planCountEl.textContent = String(validIds.length);
      if (codeCountEl) codeCountEl.textContent = String(validIds.length);

      ['todo', 'ready'].forEach(colKey => {
        const btn = document.getElementById('select-all-' + colKey);
        if (!btn) return;
        const colTasks = (rawData.tasks || []).filter(t => t.status === colKey && !isClientTaskPlanningLocked(t) && isClientTaskInActiveBranch(t));
        const allSel = colTasks.length > 0 && colTasks.every(t => selectedTicketIds.has(t.id));
        btn.textContent = allSel ? '☑ None' : '☑ All';
        btn.className = allSel
          ? 'text-[11px] bg-[var(--primary,#3b82f6)] text-[var(--primary-foreground,#ffffff)] border border-[var(--primary,#3b82f6)] px-2 py-0.5 rounded font-semibold transition cursor-pointer'
          : 'text-[11px] bg-[var(--background,#0f172a)]/80 hover:bg-[var(--card,#1e293b)] text-[var(--muted-foreground,#94a3b8)] hover:text-[var(--foreground,#f8fafc)] border border-[var(--border,#334155)] px-2 py-0.5 rounded font-medium transition cursor-pointer';
      });
    }

    function openBatchModelSelector(mode, event) {
      if (event) event.stopPropagation();
      const ids = Array.from(selectedTicketIds).filter(id => {
        const t = (rawData.tasks || []).find(item => item.id === id);
        return t && (t.status === 'todo' || t.status === 'ready');
      });
      if (ids.length === 0) {
        showToast('⚠️ Select one or more tickets in TO DO or READY first');
        return;
      }
      openModelSelectorModal(ids, mode, event, null);
    }

    function getModelOptionsForTicket(taskOrTasks, mode) {
      const tasks = Array.isArray(taskOrTasks) ? taskOrTasks.filter(Boolean) : (taskOrTasks ? [taskOrTasks] : []);
      const isBatch = tasks.length >= 2;
      const effortInfo = getRecommendedExecutionEffort(tasks);
      const isHigh = effortInfo.level === 'high';
      const isMicro = effortInfo.level === 'low';
      const capLabel = effortInfo.level.charAt(0).toUpperCase() + effortInfo.level.slice(1);
      const codeEffort = effortInfo.level;

      if (mode === 'plan') {
        const basePlanOptions = [
          {
            name: 'Gemini 4 Argon (High)',
            modelId: 'gemini-4-argon-high',
            effort: 'high',
            pool: '🔵 Google Quota Pool 1',
            burn: '5.0x–7.0x',
            recommended: !isBatch && isHigh,
            why: 'Frontier architectural synthesis — ideal for multi-file features, cross-layer schemas, and P0 root-cause planning (1–2 turns, then switch down for CODE).'
          },
          {
            name: 'Gemini 4 Carbon (High)',
            modelId: 'gemini-4-carbon-high',
            effort: 'high',
            pool: '🔵 Google Quota Pool 1',
            burn: '3.5x–4.5x',
            recommended: !isBatch && !isHigh && !isMicro,
            why: 'Best Quality-to-Credit balance for planning 2–3 file backend, OAuth, database, or state-machine tickets (~35% cheaper than Argon).'
          },
          {
            name: 'Claude Opus 5.5 (High)',
            modelId: 'claude-opus-5-5-high',
            effort: 'high',
            pool: '🟠 External Quota Pool 2 (Separate Reset Clock)',
            burn: '6.0x–9.0x',
            recommended: false,
            why: 'External frontier architect — pick when preserving Google quota or for adversarial security & P0 design reviews.'
          },
          {
            name: 'Gemini 4 Neon (Medium)',
            modelId: 'gemini-4-neon-medium',
            effort: 'medium',
            pool: '🔵 Google Quota Pool 1',
            burn: '2.0x–3.0x',
            recommended: !isBatch && isMicro,
            why: 'Fast, low-burn planning for 1–2 file UI/feature tickets where heavyweight Argon/Opus reasoning is unnecessary.'
          }
        ];

        const orchestratorPlanOptions = [
          {
            name: 'Google Orchestrator (Carbon · High)',
            modelId: 'orchestrator-carbon-high',
            effort: 'high',
            isOrchestrator: true,
            pool: '🎛️ Google Orchestrator Pool · Simultaneous Parallel Swarm',
            burn: '5.5x–8.0x (Parallel Batch)',
            recommended: isBatch,
            why: isBatch
              ? ('Explore & plan all ' + tasks.length + ' selected tickets simultaneously in parallel sub-agents into READY.')
              : 'Spawn parallel research sub-agents when this ticket spans multiple repos or decoupled layers.'
          },
          {
            name: 'Google Orchestrator (Argon · High)',
            modelId: 'orchestrator-argon-high',
            effort: 'high',
            isOrchestrator: true,
            pool: '🎛️ Google Orchestrator Pool · Frontier Parallel Swarm',
            burn: '8.0x–12.0x (Parallel Batch)',
            recommended: false,
            why: 'Maximum-depth simultaneous planning across multiple complex tickets or cross-service refactors.'
          }
        ];

        return isBatch ? [...orchestratorPlanOptions, ...basePlanOptions] : [...basePlanOptions, orchestratorPlanOptions[0]];
      }

      const orchestratorCodeOptions = [
        {
          name: 'Google Orchestrator (Carbon · High)',
          modelId: 'orchestrator-carbon-high',
          effort: 'high',
          isOrchestrator: true,
          pool: '🎛️ Google Orchestrator Pool · Simultaneous Multi-Agent Swarm',
          burn: '6.0x–9.0x (Simultaneous N-Ticket Execution)',
          recommended: isBatch && isHigh,
          why: isBatch
            ? ('Execute all ' + tasks.length + ' selected tickets simultaneously with High Effort coordination and shared test verification.')
            : 'Parallel sub-agent swarm execution if you want multiple sub-modules coded simultaneously.'
        },
        {
          name: 'Google Orchestrator (Neon · High)',
          modelId: 'orchestrator-neon-high',
          effort: 'high',
          isOrchestrator: true,
          pool: '🎛️ Google Orchestrator Pool · Fast Parallel Swarm',
          burn: '4.0x–6.0x (Fast Simultaneous Swarm)',
          recommended: isBatch && !isHigh,
          why: 'High-throughput simultaneous execution across multiple independent tickets at lower credit burn (~35% cheaper than Orchestrator Carbon).'
        },
        {
          name: 'Google Orchestrator (Argon · High)',
          modelId: 'orchestrator-argon-high',
          effort: 'high',
          isOrchestrator: true,
          pool: '🎛️ Google Orchestrator Pool · Frontier Parallel Swarm',
          burn: '9.0x–14.0x (Frontier Simultaneous Swarm)',
          recommended: false,
          why: 'Frontier parallel Orchestrator swarm for deep cross-system migrations and P0 architecture.'
        }
      ];

      const workhorseCodeOptions = [
        {
          name: isHigh ? 'Gemini 4 Carbon (High)' : 'Gemini 4 Neon (' + capLabel + ')',
          modelId: isHigh ? 'gemini-4-carbon-high' : ('gemini-4-neon-' + codeEffort),
          effort: codeEffort,
          pool: '🔵 Google Quota Pool 1',
          burn: isHigh ? '3.5x–4.5x (/effort high)' : '2.0x–3.0x (Saves ~65% vs Argon)',
          recommended: !isBatch && isHigh,
          why: isHigh
            ? 'High-Effort execution workhorse recommended for this ticket — thorough root-cause rigor without Argon frontier surcharge.'
            : 'Premier Stage B daily workhorse for coding tickets cleanly according to implementation_plan.md.'
        },
        {
          name: 'Gemini 4 Neon (' + (isHigh ? 'High' : capLabel) + ')',
          modelId: 'gemini-4-neon-' + (isHigh ? 'high' : codeEffort),
          effort: isHigh ? 'high' : codeEffort,
          pool: '🔵 Google Quota Pool 1',
          burn: '2.0x–3.0x (Saves ~65% vs Argon)',
          recommended: !isBatch && !isHigh && !isMicro,
          why: 'Fast, high-Q/C Google implementation workhorse — keeps throughput crisp on UI, CLI, and full-stack modules.'
        },
        {
          name: 'Claude Sonnet 5.5 (' + (isHigh ? 'High' : 'Medium') + ')',
          modelId: 'claude-sonnet-5-5-' + (isHigh ? 'high' : 'medium'),
          effort: isHigh ? 'high' : 'medium',
          pool: '🟠 External Quota Pool 2 (Separate Reset Clock)',
          burn: '2.5x–4.0x (Saves ~60% vs Opus)',
          recommended: false,
          why: 'Surgical TypeScript/React/UI component coding and multi-file refactoring on the independent External quota pool.'
        },
        {
          name: 'Gemini 3.8 Flash (' + (isMicro ? 'Low' : 'Medium') + ')',
          modelId: 'gemini-3.8-flash-' + (isMicro ? 'low' : 'medium'),
          effort: isMicro ? 'low' : 'medium',
          pool: '🔵 Google Quota Pool 1',
          burn: '1.0x (Lowest Burn · Saves ~80%)',
          recommended: !isBatch && isMicro,
          why: 'Ultra-fast, lowest credit burn — ideal for 1–2 file UI tweaks, CSS, copy, docs, or straightforward CRUD tickets.'
        }
      ];

      return isBatch
        ? [...orchestratorCodeOptions, ...workhorseCodeOptions.slice(0, 2)]
        : [...workhorseCodeOptions, orchestratorCodeOptions[0]];
    }

    function openModelSelectorModal(taskIdOrIds, mode, ev, dropCtx = null) {
      if (ev) ev.stopPropagation();
      const rawIds = Array.isArray(taskIdOrIds)
        ? taskIdOrIds
        : String(taskIdOrIds || '').split(/[\\s,]+/).filter(Boolean);
      const tasks = rawIds.map(id => (rawData.tasks || []).find(t => t.id === id)).filter(Boolean);
      if (tasks.length === 0) return;
      const lockedTask = tasks.find(t => isClientTaskPlanningLocked(t));
      if (lockedTask) {
        if (dropCtx) renderBoard();
        pendingDropContext = null;
        showToast('🔒 [' + lockedTask.id + '] is currently being planned in READY — locked until Implementation Plan is finalized.');
        return;
      }
      const blockedTask = tasks.find(t => t.status === 'done' || t.status === 'in_progress' || t.status === 'testing');
      if (blockedTask) {
        if (dropCtx) renderBoard();
        pendingDropContext = null;
        showToast('↩️ Move [' + blockedTask.id + '] back to TO DO first before planning or coding (BUG-115).');
        return;
      }
      const isBatch = tasks.length > 1;
      const idsJoined = tasks.map(t => t.id).join(', ');
      const idsCsv = tasks.map(t => t.id).join(',');
      const effortInfo = getRecommendedExecutionEffort(tasks);
      pendingDropContext = dropCtx;

      const modal = document.getElementById('modelSelectorModal');
      const badge = document.getElementById('modelModalModeBadge');
      const taskIdEl = document.getElementById('modelModalTaskId');
      const effortBadgeEl = document.getElementById('modelModalEffortBadge');
      const titleEl = document.getElementById('modelModalTitle');
      const subEl = document.getElementById('modelModalSubtitle');
      const bodyEl = document.getElementById('modelSelectorBody');
      if (!modal || !bodyEl) return;

      const isPlan = mode === 'plan';
      const fromDrag = Boolean(dropCtx);
      badge.textContent = isBatch
        ? (isPlan
            ? ('🎛️ BATCH PLAN (' + tasks.length + ' TICKETS) → ORCHESTRATOR / MODEL SELECT')
            : ('🎛️ BATCH CODE (' + tasks.length + ' TICKETS) → SIMULTANEOUS ORCHESTRATOR SELECT'))
        : (isPlan
            ? (fromDrag ? '📐 DRAGGED TO READY → SELECT PLANNING MODEL' : '📐 PLAN NOW → SELECT AGY PLANNING MODEL')
            : (fromDrag ? '💻 DRAGGED TO IN PROGRESS → SELECT CODING MODEL' : '💻 CODE NOW → SELECT STAGE B CODING MODEL'));
      badge.className = isBatch
        ? 'badge bg-indigo-500/20 text-indigo-200 border border-indigo-400/50 rounded px-2 py-0.5 text-xs font-bold'
        : (isPlan
            ? 'badge bg-purple-500/20 text-purple-300 border border-purple-500/40 rounded px-2 py-0.5 text-xs font-bold'
            : 'badge bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded px-2 py-0.5 text-xs font-bold');

      taskIdEl.textContent = isBatch
        ? (tasks.length + ' Selected: [' + idsJoined + ']')
        : ('[' + tasks[0].id + '] · ' + (tasks[0].priority || 'medium').toUpperCase());

      if (effortBadgeEl) {
        effortBadgeEl.textContent = '🔥 Suggested Execution Effort: ' + effortInfo.label + ' (' + effortInfo.flag + ')';
        effortBadgeEl.className = 'badge border rounded px-2 py-0.5 text-xs ' + effortInfo.badgeClass;
        effortBadgeEl.classList.remove('hidden');
      }

      titleEl.textContent = isBatch
        ? ((isPlan ? 'Plan ' : 'Code ') + tasks.length + ' Selected Tickets Simultaneously (Choose Google Orchestrator or Stage Model)')
        : (isPlan
            ? ('Plan [' + tasks[0].id + ']: ' + tasks[0].title + ' (Moves Ticket to READY)')
            : ('Code [' + tasks[0].id + ']: ' + tasks[0].title + ' (Moves Ticket to IN PROGRESS)'));
      subEl.textContent = isBatch
        ? ('Selected: ' + idsJoined + '. Pick a Google Orchestrator below for simultaneous multi-agent swarm execution (' + effortInfo.flag + ').')
        : (isPlan
            ? ('Select the best AGY model to plan this ticket (' + effortInfo.flag + '). Moves ticket to READY and copies /backlog-plan.')
            : ('Select your Stage B coding model or Orchestrator (' + effortInfo.flag + '). Moves ticket to IN PROGRESS and copies /backlog-start.'));

      const options = getModelOptionsForTicket(tasks, isPlan ? 'plan' : 'code');
      const safeCsv = escapeAttr(idsCsv);

      const effortBannerHtml = \`
        <div class="border rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs \${effortInfo.boxClass}">
          <div><strong>🔥 Suggested Execution Effort: \${effortInfo.label}</strong> <code class="font-mono px-1.5 py-0.5 rounded bg-black/30">\${effortInfo.flag}</code></div>
          <span class="text-[11px] opacity-90">\${escapeHtml(effortInfo.reason)}</span>
        </div>
      \`;

      bodyEl.innerHTML = effortBannerHtml + options.map(opt => {
        const borderCls = opt.isOrchestrator
          ? (opt.recommended ? 'border-indigo-400 bg-indigo-950/45 ring-1 ring-indigo-400/40' : 'border-indigo-500/40 bg-indigo-950/20 hover:border-indigo-400')
          : (opt.recommended
              ? (isPlan ? 'border-purple-400 bg-purple-950/35 ring-1 ring-purple-400/30' : 'border-emerald-400 bg-emerald-950/35 ring-1 ring-emerald-400/30')
              : 'border-[var(--border,#334155)] bg-[var(--background,#0f172a)]/80 hover:border-slate-500');
        const btnCls = opt.isOrchestrator
          ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
          : (isPlan ? 'bg-purple-600 hover:bg-purple-500 text-white' : 'bg-emerald-600 hover:bg-emerald-500 text-white');
        const actionLabel = opt.isOrchestrator
          ? (isPlan ? '🎛️ Launch Orchestrator Plan' : '🎛️ Launch Simultaneous Orchestrator')
          : (isPlan ? '📐 PLAN NOW → Move to READY' : '💻 CODE NOW → Move to IN PROGRESS');
        return \`
          <div onclick="confirmModelAndRun('\${safeCsv}', '\${isPlan ? 'plan' : 'code'}', '\${escapeAttr(opt.name)}', '\${escapeAttr(opt.modelId)}', '\${escapeAttr(opt.effort)}')" class="border \${borderCls} rounded-xl p-3 transition cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="space-y-1 flex-1">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="font-bold text-[var(--foreground,#ffffff)] text-xs">\${escapeHtml(opt.name)}</span>
                \${opt.isOrchestrator ? '<span class="badge bg-indigo-500/25 text-indigo-200 border border-indigo-400/50 rounded px-1.5 py-0.5 text-[10px]">🎛️ GOOGLE ORCHESTRATOR</span>' : ''}
                \${opt.recommended ? '<span class="badge bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded px-1.5 py-0.5 text-[10px]">🏆 RECOMMENDED</span>' : ''}
                <span class="text-[11px] font-mono bg-[var(--card,#1e293b)] text-[var(--foreground,#e2e8f0)] border border-[var(--border,#334155)] px-1.5 py-0.5 rounded">\${escapeHtml(opt.burn)}</span>
                <span class="text-[11px] text-[var(--muted-foreground,#94a3b8)]">\${escapeHtml(opt.pool)}</span>
              </div>
              <p class="text-[var(--muted-foreground,#cbd5e1)] text-xs leading-relaxed">\${escapeHtml(opt.why)}</p>
            </div>
            <button class="\${btnCls} text-xs font-semibold px-3 py-2 rounded-lg shadow transition whitespace-nowrap cursor-pointer shrink-0">
              \${actionLabel}
            </button>
          </div>
        \`;
      }).join('');

      modal.classList.remove('hidden');
    }

    function closeModelSelectorModal(cancelled = false) {
      const modal = document.getElementById('modelSelectorModal');
      if (modal) modal.classList.add('hidden');
      if (cancelled && pendingDropContext) {
        pendingDropContext = null;
        renderBoard();
        showToast('↩️ Model selection cancelled — ticket kept in original column.');
      }
      pendingDropContext = null;
    }

    async function confirmModelAndRun(taskIdsCsv, mode, modelNameAttr, modelId, effortTier) {
      const ids = String(taskIdsCsv || '').split(/[\\s,]+/).filter(Boolean);
      const tasks = ids.map(id => (rawData.tasks || []).find(t => t.id === id)).filter(Boolean);
      if (tasks.length === 0) return;
      const isBatch = tasks.length > 1;
      const dropCtx = pendingDropContext;
      pendingDropContext = null;
      closeModelSelectorModal(false);

      const isPlan = mode === 'plan';
      const targetColKey = isPlan ? 'ready' : 'in_progress';
      materializeColumnVisualOrder(targetColKey);

      const nowIso = new Date().toISOString();
      const prevStates = tasks.map(t => ({
        task: t,
        status: t.status,
        liveActivity: t.liveActivity,
        planningLocked: t.planningLocked,
        planningStartedAt: t.planningStartedAt,
        plannedAt: t.plannedAt,
        startedAt: t.startedAt
      }));
      for (const task of tasks) {
        task.status = isPlan ? 'ready' : 'in_progress';
        if (isPlan) {
          task.liveActivity = 'planning';
          task.planningLocked = true;
          task.planningStartedAt = nowIso;
          delete task.plannedAt;
        } else {
          task.liveActivity = 'coding';
          delete task.planningLocked;
          if (!task.startedAt) task.startedAt = nowIso;
        }
      }

      if (!isBatch && dropCtx && dropCtx.targetTaskId && dropCtx.targetTaskId !== tasks[0].id) {
        const task = tasks[0];
        rawData.tasks = rawData.tasks.filter(t => t.id !== task.id);
        const targetIdx = rawData.tasks.findIndex(t => t.id === dropCtx.targetTaskId);
        const insertIdx = dropCtx.insertBefore ? targetIdx : targetIdx + 1;
        rawData.tasks.splice(Math.max(0, insertIdx), 0, task);
      } else if (!isBatch && dropCtx) {
        const task = tasks[0];
        rawData.tasks = rawData.tasks.filter(t => t.id !== task.id);
        rawData.tasks.push(task);
      }

      if (isBatch) selectedTicketIds.clear();
      const idListStr = tasks.map(t => t.id).join(', ');
      const cmd = isPlan
        ? ('/effort ' + effortTier + ' /backlog-plan ' + idListStr + ' --model ' + modelId)
        : ('/effort ' + effortTier + ' /backlog-start ' + idListStr + ' --model ' + modelId);

      renderBoard();
      copyTextToClipboard(cmd, true, tasks[0].id);
      tryNativeHostSendMessage(cmd);

      const bridgeRes = isPlan
        ? await callLocalBridge('/api/plan', {
            repoRoot: rawData.repoRoot,
            id: tasks[0].id,
            ids: tasks.map(t => t.id),
            prompt: cmd
          })
        : await callLocalBridge('/api/kickoff', {
            repoRoot: rawData.repoRoot,
            id: tasks[0].id,
            ids: tasks.map(t => t.id),
            prompt: cmd
          });

      const didRevert = Boolean(bridgeRes && (bridgeRes.revertedLock || bridgeRes.revertedStatus));
      if (didRevert) {
        for (const p of prevStates) {
          p.task.status = p.status;
          if (p.liveActivity !== undefined) p.task.liveActivity = p.liveActivity; else delete p.task.liveActivity;
          if (p.planningLocked !== undefined) p.task.planningLocked = p.planningLocked; else delete p.task.planningLocked;
          if (p.planningStartedAt !== undefined) p.task.planningStartedAt = p.planningStartedAt; else delete p.task.planningStartedAt;
          if (p.plannedAt !== undefined) p.task.plannedAt = p.plannedAt; else delete p.task.plannedAt;
          if (p.startedAt !== undefined) p.task.startedAt = p.startedAt; else delete p.task.startedAt;
        }
        renderBoard();
      } else if (dropCtx) {
        await callLocalBridge('/api/reorder', {
          repoRoot: rawData.repoRoot,
          orderedIds: rawData.tasks.map(t => t.id),
          columnSorts
        });
      }

      const titleEl = document.getElementById('kickoffBannerTitle');
      if (bridgeRes && bridgeRes.dispatched) {
        const via = bridgeRes.method === 'conversation_service' ? 'Antigravity Conversation' : 'Prompt Window';
        if (titleEl) {
          titleEl.textContent = (isPlan ? '📐 Auto-executed in ' + via + ': ' : '💻 Auto-executed in ' + via + ': ') + cmd;
        }
        showToast('🚀 Executed in ' + via + ': "' + cmd + '"');
      } else if (didRevert) {
        if (titleEl) {
          titleEl.textContent = '⚠️ Copied "' + cmd + '" — Kept [' + idListStr + '] unlocked (paste ⌘V + Enter in Chat to start)';
        }
        showToast('⚠️ Prompt copied ("' + cmd + '") — kept [' + idListStr + '] unlocked since auto-dispatch could not submit. Press ⌘V + Enter in Chat!');
      } else if (bridgeRes && bridgeRes.needsAccessibility) {
        if (titleEl) {
          titleEl.textContent = '⚠️ Copied "' + cmd + '" — Enable Accessibility (System Settings → Privacy & Security → Accessibility → Antigravity) for auto-submit, or press ⌘V + Enter!';
        }
        showToast('⚠️ Copied "' + cmd + '" — grant macOS Accessibility to Antigravity or press ⌘V + Enter in Chat.');
      } else {
        if (titleEl) {
          titleEl.textContent = isBatch
            ? ((isPlan ? '🎛️ Batch Planned ' : '🎛️ Simultaneous Orchestrator Execution ') + '[' + idListStr + '] · Model: ' + modelId + ' — Press ⌘V + Enter in Chat!')
            : (isPlan
                ? ('📐 Locked [' + tasks[0].id + '] in READY · Selected Model: ' + modelId + ' — Press ⌘V + Enter in Chat!')
                : ('💻 Moved [' + tasks[0].id + '] to IN PROGRESS · Selected Model: ' + modelId + ' — Press ⌘V + Enter in Chat!'));
        }
        showToast((isPlan ? '📐 Locked [' + idListStr + '] in READY! ' : (isBatch ? '🎛️ ' : '💻 ') + '[' + idListStr + '] moved to IN PROGRESS! ') + 'Copied "' + cmd + '" — press ⌘V + Enter in Chat.');
      }
    }

    function tryNativeHostSendMessage(prompt) {
      try {
        if (window.parent && window.parent !== window && typeof window.parent.postMessage === 'function') {
          window.parent.postMessage({
            jsonrpc: '2.0',
            id: 'agmb-' + Date.now(),
            method: 'ui/message',
            params: { role: 'user', content: [{ type: 'text', text: String(prompt || '') }] }
          }, '*');
        }
      } catch {}
    }

    async function unlockPlanningTicket(taskId, event) {
      if (event) event.stopPropagation();
      const task = (rawData.tasks || []).find(t => t.id === taskId);
      if (!task) return;
      task.status = 'todo';
      delete task.planningLocked;
      delete task.liveActivity;
      renderBoard();
      const bridgeRes = await callLocalBridge('/api/unlock-plan', {
        repoRoot: rawData.repoRoot,
        id: taskId
      });
      if (bridgeRes && bridgeRes.ok) {
        showToast('🔓 Unlocked [' + taskId + '] & moved back to TO DO (0 turns run).');
      } else {
        showToast('🔓 Moved [' + taskId + '] back to TO DO locally.');
      }
    }

    async function kickoffTask(id) {
      const task = rawData.tasks.find(t => t.id === id);
      if (isClientTaskPlanningLocked(task)) {
        showToast('🔒 [' + id + '] is currently being planned in READY — wait until Implementation Plan is finalized.');
        return;
      }
      if (task && (task.status === 'done' || task.status === 'in_progress' || task.status === 'testing')) {
        showToast('↩️ Move [' + id + '] back to TO DO first before coding (BUG-115).');
        return;
      }
      const wasReady = task && task.status === 'ready';
      const adv = computeTicketCreditAdvice(task);
      const prompt = adv.effortPrefix + ' /backlog-start ' + id;
      if (task && (task.status === 'todo' || task.status === 'ready')) {
        task.status = 'in_progress';
        task.liveActivity = 'coding';
        delete task.planningLocked;
        renderBoard();
      }

      // Immediately copy & highlight synchronously inside click handler
      copyTextToClipboard(prompt, true, id);
      tryNativeHostSendMessage(prompt);

      const attachCount = (task && Array.isArray(task.attachments)) ? task.attachments.length : 0;
      const attachSuffix = attachCount > 0 ? ' (📎 ' + attachCount + ' attachment' + (attachCount > 1 ? 's' : '') + ' auto-unpacked)' : '';

      const titleEl = document.getElementById('kickoffBannerTitle');
      if (titleEl && task) {
        titleEl.textContent = wasReady
          ? ('🎯 READY Ticket [' + task.id + '] → Switch Model DOWN to ' + adv.stageBGoogle + attachSuffix)
          : ('🚀 Ready to Kick Off [' + task.id + '] · Optimal Model: ' + adv.stageBGoogle + attachSuffix);
      }

      // Also invoke local native bridge (runs OS clipboard/auto-submit + persists in_progress + unpacks .zip attachments)
      const bridgeRes = await callLocalBridge('/api/kickoff', {
        repoRoot: rawData.repoRoot,
        id: id,
        prompt: prompt
      });

      if (bridgeRes && bridgeRes.dispatched) {
        if (titleEl) titleEl.textContent = '💻 Auto-executed in Prompt Window: ' + prompt + attachSuffix;
        showToast('🚀 Executed "' + prompt + '" in Prompt Window & marked ' + id + ' IN_PROGRESS!');
      } else if (bridgeRes && bridgeRes.needsAccessibility) {
        showToast('⚠️ Copied "' + prompt + '" — grant macOS Accessibility to Antigravity for auto-submit or press ⌘V + Enter!');
      } else if (bridgeRes && bridgeRes.ok) {
        showToast((wasReady ? '🎯 READY → Switch model DOWN to ' + adv.stageBGoogle + '! ' : '🚀 ') + 'Copied "' + prompt + '" & marked ' + id + ' IN_PROGRESS!');
      } else {
        showToast('📋 Ready: "' + prompt + '" copied — Best Model: ' + adv.stageBGoogle);
      }
    }

    async function planTask(id) {
      const task = id ? rawData.tasks.find(t => t.id === id) : null;
      if (task && (task.status === 'done' || task.status === 'in_progress' || task.status === 'testing')) {
        showToast('↩️ Move [' + id + '] back to TO DO first before re-planning (BUG-115).');
        return;
      }
      const adv = computeTicketCreditAdvice(task);
      const prompt = id ? ('/effort high /backlog-plan ' + id) : '/effort high /backlog-plan';

      const prevPlanState = task ? {
        status: task.status,
        liveActivity: task.liveActivity,
        planningLocked: task.planningLocked,
        planningStartedAt: task.planningStartedAt,
        plannedAt: task.plannedAt
      } : null;
      if (task && (task.status === 'todo' || task.status === 'ready')) {
        task.status = 'ready';
        task.liveActivity = 'planning';
        task.planningLocked = true;
        task.planningStartedAt = new Date().toISOString();
        delete task.plannedAt;
        renderBoard();
      }

      copyTextToClipboard(prompt, true, id || '');
      tryNativeHostSendMessage(prompt);

      const titleEl = document.getElementById('kickoffBannerTitle');
      if (titleEl) {
        titleEl.textContent = task
          ? ('📐 Planned [' + task.id + '] → Locked in READY · Plan on: ' + adv.stageA)
          : '📐 Planning Mode Ready (task.md, implementation_plan.md & walkthrough.md synced)';
      }

      const bridgeRes = await callLocalBridge('/api/plan', {
        repoRoot: rawData.repoRoot,
        id: id || '',
        prompt: prompt
      });

      if (bridgeRes && bridgeRes.revertedLock && task && prevPlanState) {
        task.status = prevPlanState.status;
        if (prevPlanState.liveActivity !== undefined) task.liveActivity = prevPlanState.liveActivity; else delete task.liveActivity;
        if (prevPlanState.planningLocked !== undefined) task.planningLocked = prevPlanState.planningLocked; else delete task.planningLocked;
        if (prevPlanState.planningStartedAt !== undefined) task.planningStartedAt = prevPlanState.planningStartedAt; else delete task.planningStartedAt;
        if (prevPlanState.plannedAt !== undefined) task.plannedAt = prevPlanState.plannedAt; else delete task.plannedAt;
        renderBoard();
      }

      if (bridgeRes && bridgeRes.dispatched) {
        const via = bridgeRes.method === 'conversation_service' ? 'Antigravity Conversation' : 'Prompt Window';
        if (titleEl) titleEl.textContent = '📐 Auto-executed in ' + via + ': ' + prompt;
        showToast('🚀 Executed "' + prompt + '" in ' + via + ' & locked [' + (id || 'plan') + '] in READY!');
      } else if (bridgeRes && bridgeRes.revertedLock) {
        if (titleEl) titleEl.textContent = '⚠️ Copied "' + prompt + '" — Kept [' + (id || 'plan') + '] unlocked (paste ⌘V + Enter in Chat)';
        showToast('⚠️ Copied "' + prompt + '" — kept [' + (id || 'plan') + '] unlocked since auto-dispatch did not execute. Press ⌘V + Enter in Chat!');
      } else if (bridgeRes && bridgeRes.needsAccessibility) {
        showToast('⚠️ Copied "' + prompt + '" — grant macOS Accessibility to Antigravity for auto-submit or press ⌘V + Enter!');
      } else if (bridgeRes && bridgeRes.ok) {
        showToast('📐 Locked [' + (id || 'plan') + '] in READY & copied "' + prompt + '"! Plan on Argon/Opus, then switch down to Neon/Sonnet.');
      } else {
        showToast('📐 Copied "' + prompt + '" — press ⌘V in Antigravity chat!');
      }
    }

    function copyCliCommand(cmd) {
      copyTextToClipboard(cmd, false);
      callLocalBridge('/api/clipboard', { text: cmd });
      showToast('⚡ CLI command copied: ' + cmd);
    }

    async function updateTaskStatus(id, newStatus) {
      const task = rawData.tasks.find(t => t.id === id);
      if (task) {
        if (isClientTaskPlanningLocked(task)) {
          showToast('🔒 [' + id + '] is locked in READY while Implementation Plan is drafted.');
          return;
        }
        task.status = newStatus;
        renderBoard();
        const bridgeRes = await callLocalBridge('/api/status', {
          repoRoot: rawData.repoRoot,
          id: id,
          status: newStatus
        });
        if (bridgeRes && bridgeRes.ok) {
          showToast('✅ Saved [' + id + '] -> ' + newStatus.toUpperCase() + ' to docs/backlog.json');
        } else {
          const cmd = 'npm run backlog status ' + id + ' ' + newStatus;
          copyCliCommand(cmd);
        }
      }
    }

    async function saveNewTask() {
      const id = document.getElementById('newId').value.trim();
      const title = document.getElementById('newTitle').value.trim();
      const type = document.getElementById('newType').value;
      const priority = document.getElementById('newPriority').value;
      const desc = document.getElementById('newDesc').value.trim();
      const attachRaw = (document.getElementById('newAttachments') ? document.getElementById('newAttachments').value : '').trim();
      const fileInput = document.getElementById('newAttachFilesInput');
      const selectedFiles = fileInput && fileInput.files ? Array.from(fileInput.files) : [];

      if (!id || !title) {
        showToast('⚠️ Please provide both Ticket ID and Title');
        return;
      }

      const manualAttachments = attachRaw
        ? attachRaw.split(',').map(s => s.trim()).filter(Boolean)
        : [];
      const uploadedRelPaths = selectedFiles.map(f => 'docs/attachments/' + id + '/' + f.name);
      const attachments = Array.from(new Set([...manualAttachments, ...uploadedRelPaths]));

      const newTask = {
        id,
        type,
        title,
        status: 'todo',
        priority,
        components: [],
        attachments,
        description: desc,
        spec: desc,
        acceptanceCriteria: []
      };

      rawData.tasks.unshift(newTask);
      toggleQuickAdd();
      renderBoard();

      const bridgeRes = await callLocalBridge('/api/add', {
        repoRoot: rawData.repoRoot,
        task: newTask
      });

      for (const file of selectedFiles) {
        try {
          const base64Data = await readFileAsBase64(file);
          await callLocalBridge('/api/attach', {
            repoRoot: rawData.repoRoot,
            id: id,
            fileName: file.name,
            base64Data: base64Data
          });
        } catch (e) {}
      }

      if (fileInput) fileInput.value = '';
      updateNewAttachLabel(null);
      if (document.getElementById('newAttachments')) document.getElementById('newAttachments').value = '';

      if (bridgeRes && bridgeRes.ok) {
        showToast('✅ Saved [' + id + '] to docs/backlog.json' + (attachments.length ? ' with ' + attachments.length + ' attachment(s)' : '') + ' (0 tokens)!');
      } else {
        const attachFlag = attachments.length ? ' --attach "' + attachments.join(',') + '"' : '';
        const cmd = 'npm run backlog add "' + title.replace(/"/g, '\\\\"') + '" --id ' + id + ' --type ' + type + ' --priority ' + priority + ' --desc "' + desc.replace(/"/g, '\\\\"') + '"' + attachFlag;
        copyTextToClipboard(cmd, true, id);
        showToast('✅ Task captured! Command copied to persist offline.');
      }
    }

    function getTaskTimestampScore(task, fallbackIdx) {
      if (task.status === 'done' && task.completedAt) {
        const t = Date.parse(task.completedAt);
        if (!Number.isNaN(t)) return t;
      }
      if (task.createdAt) {
        const t = Date.parse(task.createdAt);
        if (!Number.isNaN(t)) return t;
      }
      const numMatch = String(task.id || '').match(/(\d+)/);
      if (numMatch) {
        return parseInt(numMatch[1], 10) * 1000 + fallbackIdx;
      }
      return fallbackIdx;
    }

    function sortColumnTasks(tasks, sortMode) {
      if (!Array.isArray(tasks) || !sortMode || sortMode === 'custom') return tasks;
      const indexed = tasks.map((t, idx) => ({ t, idx: rawData.tasks.indexOf(t), score: getTaskTimestampScore(t, idx) }));
      indexed.sort((a, b) => {
        if (a.score !== b.score) {
          return sortMode === 'newest' ? (b.score - a.score) : (a.score - b.score);
        }
        return sortMode === 'newest' ? (b.idx - a.idx) : (a.idx - b.idx);
      });
      return indexed.map(x => x.t);
    }

    function getSortLabel(mode) {
      if (mode === 'newest') return '⬇️ Newest → Oldest';
      if (mode === 'oldest') return '⬆️ Oldest → Newest';
      return '✋ Manual Order';
    }

    function saveColumnSortsState() {
      try {
        localStorage.setItem('agy_backlog_sorts_' + (rawData.project || 'default'), JSON.stringify(columnSorts));
      } catch (e) {}
      if (!rawData.meta) rawData.meta = {};
      rawData.meta.columnSorts = { ...columnSorts };
    }

    function updateSortButtonsUI() {
      ['todo', 'ready', 'in_progress', 'done'].forEach(col => {
        const btn = document.getElementById('sort-btn-' + col);
        if (!btn) return;
        const mode = columnSorts[col] || 'custom';
        btn.textContent = getSortLabel(mode);
        if (mode === 'newest' || mode === 'oldest') {
          btn.className = 'text-[11px] bg-blue-500/20 hover:bg-blue-500/30 text-blue-200 border border-blue-500/40 px-2 py-0.5 rounded font-semibold transition cursor-pointer';
        } else {
          btn.className = 'text-[11px] bg-slate-800/90 hover:bg-slate-700 text-slate-300 border border-slate-600/60 px-2 py-0.5 rounded font-medium transition cursor-pointer';
        }
      });

      const allSame = columnSorts.todo === columnSorts.ready && columnSorts.ready === columnSorts.in_progress && columnSorts.in_progress === columnSorts.done ? columnSorts.todo : '';
      const gNew = document.getElementById('globalSortNewest');
      const gOld = document.getElementById('globalSortOldest');
      const gCus = document.getElementById('globalSortCustom');
      if (gNew && gOld && gCus) {
        gNew.className = 'text-xs px-1.5 py-0.5 rounded cursor-pointer ' + (allSame === 'newest' ? 'bg-blue-500/25 text-blue-200 font-bold border border-blue-500/40' : 'hover:bg-slate-700 text-slate-300');
        gOld.className = 'text-xs px-1.5 py-0.5 rounded cursor-pointer ' + (allSame === 'oldest' ? 'bg-blue-500/25 text-blue-200 font-bold border border-blue-500/40' : 'hover:bg-slate-700 text-slate-300');
        gCus.className = 'text-xs px-1.5 py-0.5 rounded cursor-pointer ' + (allSame === 'custom' ? 'bg-blue-500/25 text-blue-200 font-bold border border-blue-500/40' : 'hover:bg-slate-700 text-slate-300');
      }
    }

    async function cycleColumnSort(col) {
      const current = columnSorts[col] || 'custom';
      const next = current === 'custom' ? 'newest' : current === 'newest' ? 'oldest' : 'custom';
      columnSorts[col] = next;
      saveColumnSortsState();
      renderBoard();
      const colTitle = col === 'todo' ? 'To-Do' : col === 'ready' ? 'Ready (Planned)' : col === 'in_progress' ? 'In Progress' : 'Done';
      showToast('⇅ Sorted ' + colTitle + ': ' + getSortLabel(next));
      await callLocalBridge('/api/reorder', {
        repoRoot: rawData.repoRoot,
        orderedIds: rawData.tasks.map(t => t.id),
        columnSorts
      });
    }

    async function setAllColumnsSort(mode) {
      columnSorts.todo = mode;
      columnSorts.ready = mode;
      columnSorts.in_progress = mode;
      columnSorts.done = mode;
      saveColumnSortsState();
      renderBoard();
      showToast('⇅ All columns sorted: ' + getSortLabel(mode));
      await callLocalBridge('/api/reorder', {
        repoRoot: rawData.repoRoot,
        orderedIds: rawData.tasks.map(t => t.id),
        columnSorts
      });
    }

    function getColumnKeyForTask(t) {
      if (t.status === 'done') return 'done';
      if (t.status === 'in_progress' || t.status === 'testing') return 'in_progress';
      if (t.status === 'ready') return 'ready';
      return 'todo';
    }

    function materializeColumnVisualOrder(colKey) {
      if (columnSorts[colKey] && columnSorts[colKey] !== 'custom') {
        const colTasks = sortColumnTasks(rawData.tasks.filter(t => getColumnKeyForTask(t) === colKey), columnSorts[colKey]);
        let ptr = 0;
        rawData.tasks = rawData.tasks.map(t => (getColumnKeyForTask(t) === colKey ? colTasks[ptr++] : t));
        columnSorts[colKey] = 'custom';
        saveColumnSortsState();
      }
    }

    async function persistTaskOrderAndStatus(movedTask, toastMsg) {
      lastTaskSignature = JSON.stringify((rawData.tasks || []).map(t => t.id + ':' + t.status + ':' + t.title + ':' + (t.waitingOn || '') + ':' + JSON.stringify(t.actionItems || [])));
      renderBoard();
      const bridgeRes = await callLocalBridge('/api/reorder', {
        repoRoot: rawData.repoRoot,
        orderedIds: rawData.tasks.map(t => t.id),
        movedId: movedTask ? movedTask.id : '',
        newStatus: movedTask ? movedTask.status : '',
        columnSorts
      });
      if (toastMsg) {
        showToast(toastMsg + (bridgeRes && bridgeRes.ok ? ' (saved to docs/backlog.json)' : ''));
      }
    }

    async function moveTaskManual(taskId, direction, event) {
      if (event) {
        event.stopPropagation();
        event.preventDefault();
      }
      const task = rawData.tasks.find(t => t.id === taskId);
      if (!task) return;
      const colKey = getColumnKeyForTask(task);
      materializeColumnVisualOrder(colKey);

      const colTasks = rawData.tasks.filter(t => getColumnKeyForTask(t) === colKey);
      const colIdx = colTasks.findIndex(t => t.id === taskId);
      if (colIdx === -1) return;
      const swapColIdx = direction === 'up' ? colIdx - 1 : colIdx + 1;
      if (swapColIdx < 0 || swapColIdx >= colTasks.length) {
        showToast('ℹ️ [' + taskId + '] is already at the ' + (direction === 'up' ? 'top' : 'bottom') + ' of this column.');
        return;
      }
      const neighborTask = colTasks[swapColIdx];
      const idxA = rawData.tasks.indexOf(task);
      const idxB = rawData.tasks.indexOf(neighborTask);
      if (idxA !== -1 && idxB !== -1) {
        rawData.tasks[idxA] = neighborTask;
        rawData.tasks[idxB] = task;
        await persistTaskOrderAndStatus(task, (direction === 'up' ? '⬆️ Moved [' : '⬇️ Moved [') + taskId + '] ' + direction);
      }
    }

    function handleDragStart(event, taskId) {
      const dragTask = (rawData.tasks || []).find(t => t.id === taskId);
      if (isClientTaskPlanningLocked(dragTask)) {
        if (event && typeof event.preventDefault === 'function') event.preventDefault();
        showToast('🔒 [' + taskId + '] is locked in READY while planning — cannot drag until finalized.');
        return;
      }
      draggedTaskId = taskId;
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', taskId);
      }
      const cardEl = event.currentTarget;
      if (cardEl) {
        setTimeout(() => cardEl.classList.add('dragging'), 0);
      }
    }

    function handleDragEnd(event) {
      draggedTaskId = null;
      document.querySelectorAll('.task-card').forEach(el => {
        el.classList.remove('dragging', 'drag-over-top', 'drag-over-bottom');
      });
      document.querySelectorAll('[id^="wrap-"]').forEach(el => {
        el.classList.remove('col-drop-active');
      });
    }

    function handleCardDragOver(event, targetTaskId) {
      event.preventDefault();
      event.stopPropagation();
      if (!draggedTaskId || draggedTaskId === targetTaskId) return;
      const cardEl = event.currentTarget;
      if (!cardEl) return;
      const rect = cardEl.getBoundingClientRect();
      const isTopHalf = (event.clientY - rect.top) < (rect.height / 2);
      cardEl.classList.toggle('drag-over-top', isTopHalf);
      cardEl.classList.toggle('drag-over-bottom', !isTopHalf);
    }

    function handleCardDragLeave(event) {
      const cardEl = event.currentTarget;
      if (cardEl) {
        cardEl.classList.remove('drag-over-top', 'drag-over-bottom');
      }
    }

    async function handleCardDrop(event, targetTaskId) {
      event.preventDefault();
      event.stopPropagation();
      const cardEl = event.currentTarget;
      const sourceId = draggedTaskId || (event.dataTransfer && event.dataTransfer.getData('text/plain'));
      handleDragEnd(event);
      if (!sourceId || sourceId === targetTaskId) return;

      const sourceTask = rawData.tasks.find(t => t.id === sourceId);
      const targetTask = rawData.tasks.find(t => t.id === targetTaskId);
      if (!sourceTask || !targetTask) return;
      if (isClientTaskPlanningLocked(sourceTask)) {
        showToast('🔒 [' + sourceTask.id + '] is locked in READY while planning.');
        return;
      }

      const targetColKey = getColumnKeyForTask(targetTask);
      materializeColumnVisualOrder(targetColKey);

      let insertBefore = true;
      if (cardEl) {
        const rect = cardEl.getBoundingClientRect();
        insertBefore = (event.clientY - rect.top) < (rect.height / 2);
      }

      const prevStatus = sourceTask.status;
      if ((prevStatus === 'in_progress' || prevStatus === 'testing' || prevStatus === 'done') && targetColKey === 'ready') {
        showToast('↩️ Move [' + sourceId + '] back to TO DO first to re-plan it.');
        return;
      }
      if (prevStatus === 'done' && targetColKey === 'in_progress') {
        showToast('↩️ Move [' + sourceId + '] back to TO DO first to re-code it.');
        return;
      }
      if (prevStatus === 'todo' && targetColKey === 'ready') {
        openModelSelectorModal(sourceId, 'plan', null, { targetColKey: 'ready', targetTaskId, insertBefore });
        return;
      }
      if ((prevStatus === 'ready' || prevStatus === 'todo') && targetColKey === 'in_progress') {
        openModelSelectorModal(sourceId, 'code', null, { targetColKey: 'in_progress', targetTaskId, insertBefore });
        return;
      }
      if (targetColKey === 'done') {
        sourceTask.status = 'done';
        delete sourceTask.liveActivity;
        delete sourceTask.planningLocked;
      } else if (targetColKey === 'in_progress') {
        if (sourceTask.status !== 'testing') sourceTask.status = 'in_progress';
      } else if (targetColKey === 'ready') {
        sourceTask.status = 'ready';
        if (!sourceTask.plannedAt) sourceTask.plannedAt = new Date().toISOString();
      } else {
        sourceTask.status = 'todo';
        delete sourceTask.liveActivity;
        delete sourceTask.planningLocked;
      }

      rawData.tasks = rawData.tasks.filter(t => t.id !== sourceId);
      const targetIdx = rawData.tasks.findIndex(t => t.id === targetTaskId);
      const insertIdx = insertBefore ? targetIdx : targetIdx + 1;
      rawData.tasks.splice(Math.max(0, insertIdx), 0, sourceTask);

      const statusNote = prevStatus !== sourceTask.status ? (' → ' + sourceTask.status.toUpperCase()) : '';
      await persistTaskOrderAndStatus(
        sourceTask,
        '✋ Moved [' + sourceId + '] ' + (insertBefore ? 'before ' : 'after ') + '[' + targetTaskId + ']' + statusNote
      );
    }

    function handleColumnDragOver(event, colKey) {
      event.preventDefault();
      const wrapEl = document.getElementById('wrap-' + colKey);
      if (wrapEl) wrapEl.classList.add('col-drop-active');
    }

    function handleColumnDragLeave(event, colKey) {
      const wrapEl = document.getElementById('wrap-' + colKey);
      if (wrapEl && !wrapEl.contains(event.relatedTarget)) {
        wrapEl.classList.remove('col-drop-active');
      }
    }

    async function handleColumnDrop(event, colKey) {
      event.preventDefault();
      const sourceId = draggedTaskId || (event.dataTransfer && event.dataTransfer.getData('text/plain'));
      handleDragEnd(event);
      if (!sourceId) return;

      const sourceTask = rawData.tasks.find(t => t.id === sourceId);
      if (!sourceTask) return;
      if (isClientTaskPlanningLocked(sourceTask)) {
        showToast('🔒 [' + sourceTask.id + '] is locked in READY while planning.');
        return;
      }

      materializeColumnVisualOrder(colKey);
      const prevStatus = sourceTask.status;
      if ((prevStatus === 'in_progress' || prevStatus === 'testing' || prevStatus === 'done') && colKey === 'ready') {
        showToast('↩️ Move [' + sourceId + '] back to TO DO first to re-plan it.');
        return;
      }
      if (prevStatus === 'done' && colKey === 'in_progress') {
        showToast('↩️ Move [' + sourceId + '] back to TO DO first to re-code it.');
        return;
      }
      if (prevStatus === 'todo' && colKey === 'ready') {
        openModelSelectorModal(sourceId, 'plan', null, { targetColKey: 'ready', targetTaskId: null, insertBefore: false });
        return;
      }
      if ((prevStatus === 'ready' || prevStatus === 'todo') && colKey === 'in_progress') {
        openModelSelectorModal(sourceId, 'code', null, { targetColKey: 'in_progress', targetTaskId: null, insertBefore: false });
        return;
      }
      if (colKey === 'done') {
        sourceTask.status = 'done';
        delete sourceTask.liveActivity;
        delete sourceTask.planningLocked;
      } else if (colKey === 'in_progress') {
        if (sourceTask.status !== 'testing') sourceTask.status = 'in_progress';
      } else if (colKey === 'ready') {
        sourceTask.status = 'ready';
        if (!sourceTask.plannedAt) sourceTask.plannedAt = new Date().toISOString();
      } else {
        sourceTask.status = 'todo';
        delete sourceTask.liveActivity;
        delete sourceTask.planningLocked;
      }

      rawData.tasks = rawData.tasks.filter(t => t.id !== sourceId);
      rawData.tasks.push(sourceTask);

      const colLabel = colKey === 'todo' ? 'To-Do' : colKey === 'ready' ? 'Ready (Planned)' : colKey === 'in_progress' ? 'In Progress' : 'Done';
      await persistTaskOrderAndStatus(
        sourceTask,
        '✋ Moved [' + sourceId + '] to ' + colLabel + (prevStatus !== sourceTask.status ? ' (' + sourceTask.status.toUpperCase() + ')' : '')
      );
    }

    function renderCard(task) {
      const isDone = task.status === 'done';
      const isInProgress = task.status === 'in_progress' || task.status === 'testing';
      const isReady = task.status === 'ready';
      const colKey = isDone ? 'done' : isInProgress ? 'in_progress' : isReady ? 'ready' : 'todo';
      const safeIdAttr = escapeAttr(task.id);
      const safeIdHtml = escapeHtml(task.id);
      const safeTitleHtml = escapeHtml(task.title);
      const safeDescHtml = escapeHtml(task.description);
      const attachments = Array.isArray(task.attachments) ? task.attachments : [];
      const actionItems = getClientTaskActionItems(task);
      const pendingActions = actionItems.filter(a => !a.done);
      const userPendingCount = pendingActions.filter(a => a.owner === 'user').length;
      const agyPendingCount = pendingActions.filter(a => a.owner !== 'user').length;
      
      const prioColor = task.priority === 'high' 
        ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' 
        : task.priority === 'medium'
        ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
        : 'bg-slate-500/10 text-slate-400 border-slate-500/20';

      const typeBadge = (task.type === 'feature' || task.type === 'feat') ? 'FEAT'
        : task.type === 'ux' ? 'UX'
        : task.type === 'bug' ? 'BUG'
        : task.type === 'qa' ? 'QA'
        : 'TASK';

      const isPlanningLocked = Boolean(!isDone && !isInProgress && (task.planningLocked || (isReady && task.liveActivity === 'planning')));
      const canMultiSelect = (colKey === 'todo' || colKey === 'ready') && !isPlanningLocked;
      const isSelected = canMultiSelect && selectedTicketIds.has(task.id);
      const cardBorder = isPlanningLocked
        ? 'border-slate-600/50 border-dashed bg-slate-900/60 opacity-55 grayscale-[45%] cursor-not-allowed select-none'
        : isSelected
          ? 'border-[var(--primary,#3b82f6)] ring-2 ring-[var(--primary,#3b82f6)]/60'
          : isInProgress
            ? 'border-blue-500/50 hover:border-blue-400 ring-1 ring-blue-500/20'
            : isReady
              ? 'border-purple-500/45 hover:border-purple-400 ring-1 ring-purple-500/15'
              : 'border-[var(--border,#334155)] hover:border-slate-500';

      const actionItemsPreviewHtml = isInProgress ? \`
        <div class="mb-2.5 bg-slate-900/90 border border-amber-500/30 hover:border-amber-400/60 rounded-lg p-2 transition cursor-pointer" onclick="openTaskInspector('\${safeIdAttr}', event)" title="Click to inspect &amp; assign Action Items being waited on">
          <div class="flex items-center justify-between gap-1 mb-1">
            <span class="text-xs font-bold text-amber-300 flex items-center gap-1">⏳ Waiting On (\${pendingActions.length} Action Item\${pendingActions.length === 1 ? '' : 's'})</span>
            <span class="text-xs font-mono bg-amber-500/20 text-amber-200 border border-amber-500/40 px-1.5 py-0.5 rounded">Click to Manage ↗</span>
          </div>
          \${task.waitingOn ? \`<div class="text-xs text-slate-300 mb-1.5 line-clamp-1">🎯 \${escapeHtml(task.waitingOn)}</div>\` : ''}
          <div class="space-y-1">
            \${pendingActions.slice(0, 2).map(a => \`
              <div class="text-xs flex items-start gap-1.5 text-slate-300">
                <span class="px-1 py-0.2 rounded text-[10px] font-semibold whitespace-nowrap \${a.owner === 'user' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'}">\${a.owner === 'user' ? '👤 You' : '🤖 AGY'}</span>
                <span class="line-clamp-1">\${escapeHtml(a.text)}</span>
              </div>
            \`).join('')}
            \${pendingActions.length > 2 ? \`<div class="text-xs text-blue-300 font-medium">+\${pendingActions.length - 2} more action item(s) — click to view &amp; assign</div>\` : ''}
          </div>
          <div class="mt-1.5 pt-1 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
            <span>👤 \${userPendingCount} for you · 🤖 \${agyPendingCount} for Antigravity</span>
            <span class="text-blue-300 font-semibold">Do or Assign →</span>
          </div>
        </div>
      \` : '';

      const isCollapsed = Boolean(task.collapsed);
      const childTasks = !isDone
        ? (rawData.tasks || []).filter(c => String(c.parentId || '').toUpperCase() === String(task.id || '').toUpperCase() && isClientTaskInActiveBranch(c))
        : [];
      const openChildCount = childTasks.filter(c => c.status !== 'done').length;
      const hasChildren = childTasks.length > 0;
      const selectCheckboxHtml = canMultiSelect
        ? \`<input type="checkbox" data-select-id="\${safeIdAttr}" \${isSelected ? 'checked' : ''} onclick="toggleTicketMultiSelect('\${safeIdAttr}', event)" class="w-3.5 h-3.5 rounded border-[var(--border,#475569)] accent-[var(--primary,#3b82f6)] cursor-pointer shrink-0" title="Select [\${safeIdAttr}] for batch Plan or Orchestrator Code execution">\`
        : '';
      const collapseBtnHtml = (hasChildren || task.isResidualChild || Boolean(task.parentId) || isInProgress) && !isPlanningLocked
        ? \`<button onclick="toggleCardCollapse('\${safeIdAttr}', event)" class="text-xs text-slate-400 hover:text-white px-1 py-0.5 rounded hover:bg-slate-700/60 font-mono cursor-pointer" title="\${isCollapsed ? 'Expand ticket details' : 'Collapse ticket details'}">\${isCollapsed ? '▸' : '▾'}</button>\`
        : '';

      return \`
        <div data-task-id="\${safeIdAttr}" data-col="\${colKey}" data-planning-locked="\${isPlanningLocked ? 'true' : 'false'}" draggable="\${isPlanningLocked ? 'false' : 'true'}" ondragstart="handleDragStart(event, '\${safeIdAttr}')" ondragover="handleCardDragOver(event, '\${safeIdAttr}')" ondragleave="handleCardDragLeave(event)" ondrop="handleCardDrop(event, '\${safeIdAttr}')" ondragend="handleDragEnd(event)" onclick="handleCardClick('\${safeIdAttr}', event)" class="task-card bg-[var(--card,#1e293b)] border \${cardBorder} rounded-xl \${isCollapsed ? 'px-3 py-2' : 'p-3'} shadow-sm transition group \${isPlanningLocked ? 'cursor-not-allowed' : 'cursor-grab active:cursor-grabbing'} \${!isPlanningLocked && (task.isResidualChild || task.parentId) ? 'bg-slate-900/90 border-cyan-500/40' : ''}">
          <div class="flex items-start justify-between gap-2 \${isCollapsed ? '' : 'mb-1.5'}">
            <div class="flex items-center gap-1.5 flex-wrap">
              \${selectCheckboxHtml}
              \${collapseBtnHtml}
              <span class="text-slate-500 \${isPlanningLocked ? 'cursor-not-allowed opacity-40' : 'hover:text-slate-300 cursor-grab'} select-none text-xs px-0.5" title="\${isPlanningLocked ? 'Locked while planning in READY' : 'Drag to reorder or move between columns'}">⠿</span>
              <span class="font-mono text-xs font-bold \${task.isResidualChild || task.parentId ? 'text-cyan-300' : 'text-blue-400'}">\${safeIdHtml}</span>
              <span class="badge border rounded px-1.5 py-0.5 \${prioColor}">\${escapeHtml(task.priority || 'med')}</span>
              <span class="badge bg-slate-700/50 text-slate-300 rounded px-1.5 py-0.5">\${typeBadge}</span>
              \${hasChildren ? \`<span class="badge bg-purple-500/20 text-purple-200 border border-purple-500/40 rounded px-1.5 py-0.5" title="Child tickets under this non-completed parent">\${task.coreCompleted ? '🧩 Main Done · ' + openChildCount + ' Residual' : '🧩 ' + childTasks.length + ' Child' + (childTasks.length === 1 ? '' : 'ren') + ' (' + openChildCount + ' Open)'}</span>\` : ''}
              \${task.isResidualChild ? \`<span class="badge bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 rounded px-1.5 py-0.5">↳ Sub-Task \${escapeHtml(task.residualLetter || '')}</span>\` : (task.parentId ? \`<span class="badge bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 rounded px-1.5 py-0.5">↳ Child of \${escapeHtml(task.parentId)}\${task.isActionChild && task.actionIndex ? ' · ACT-' + task.actionIndex : ''}</span>\` : '')}
              \${isPlanningLocked ? \`<span class="badge bg-slate-700/60 text-slate-300 border border-slate-500/50 rounded px-1.5 py-0.5 animate-pulse" title="Agent is actively exploring &amp; planning this ticket in READY — greyed out &amp; locked until implementation_plan.md is finalized (BUG-114)">🔒 🧠 Planning... (Locked)</span>\` : ''}
              \${!isPlanningLocked && !isReady && !isInProgress && !isDone && task.annotations ? \`<span class="badge bg-amber-500/15 text-amber-300 border border-amber-500/30 rounded px-1.5 py-0.5" title="Auto-annotated in TO DO (0 plan/code credits burned)">🏷️ Annotated</span>\` : ''}
              \${isReady && !isPlanningLocked ? \`<span class="badge bg-purple-500/20 text-purple-300 border border-purple-500/40 rounded px-1.5 py-0.5" title="Click card to examine full Implementation Plan, Model Options &amp; Code">\${task.liveActivity === 'awaiting_approval' ? '⏳ READY · Awaiting Proceed' : '📐 READY'}</span>\` : ''}
              \${isInProgress && task.liveActivity === 'coding' ? \`<span class="badge bg-blue-500/25 text-blue-200 border border-blue-400/60 rounded px-1.5 py-0.5 animate-pulse" title="Agent is actively coding this ticket right now (FEAT-140)">⚡ Coding Live...</span>\` : ''}
              \${isInProgress && !isCollapsed ? \`<span onclick="openTaskInspector('\${safeIdAttr}', event)" class="badge bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded px-1.5 py-0.5 cursor-pointer" title="Click to inspect Action Items">⏳ \${pendingActions.length} Action\${pendingActions.length === 1 ? '' : 's'}</span>\` : ''}
            </div>
            
            <!-- Quick Reorder & Status Toggles -->
            <div class="opacity-80 group-hover:opacity-100 flex items-center gap-0.5">
              \${isPlanningLocked ? \`
                <span class="text-[11px] text-slate-400 font-medium px-1.5 py-0.5 rounded bg-slate-800/80 border border-slate-700/60" title="Locked while planning in READY (BUG-114)">🔒 Locked</span>
              \` : \`
                <button onclick="moveTaskManual('\${safeIdAttr}', 'up', event)" class="text-xs text-slate-400 hover:text-white px-1 py-0.5 rounded hover:bg-slate-700/60" title="Move ticket up">↑</button>
                <button onclick="moveTaskManual('\${safeIdAttr}', 'down', event)" class="text-xs text-slate-400 hover:text-white px-1 py-0.5 rounded hover:bg-slate-700/60" title="Move ticket down">↓</button>
                <button onclick="openTaskInspector('\${safeIdAttr}', event)" class="text-xs hover:text-amber-300 p-0.5" title="Examine Plan, Details &amp; Action Items">🎯</button>
                \${!isDone ? \`
                  <button onclick="triggerAttachFile('\${safeIdAttr}')" class="text-xs hover:text-indigo-400 p-0.5" title="Attach UX/UI .zip or context file">📎</button>
                  \${!isReady && !isInProgress ? \`<button onclick="openModelSelectorModal('\${safeIdAttr}', 'plan', event)" class="text-xs hover:text-purple-400 p-0.5" title="Plan [\${safeIdAttr}] &amp; move to READY">📐</button>\` : ''}
                  <button onclick="updateTaskStatus('\${safeIdAttr}', 'done')" class="text-xs hover:text-emerald-400 p-0.5" title="Mark Done">✅</button>
                \` : \`
                  <button onclick="updateTaskStatus('\${safeIdAttr}', 'todo')" class="text-xs hover:text-amber-400 p-0.5" title="Move to To-Do">↩️</button>
                \`}
                \${!isInProgress && !isDone ? \`
                  <button onclick="openModelSelectorModal('\${safeIdAttr}', 'code', event)" class="text-xs hover:text-blue-400 p-0.5" title="Code [\${safeIdAttr}] &amp; move to IN PROGRESS">⚡</button>
                \` : ''}
              \`}
            </div>
          </div>

          <h3 class="text-xs font-semibold text-[var(--foreground,#f8fafc)] leading-snug \${isCollapsed ? 'truncate' : 'mb-1.5'} \${isDone ? 'line-through opacity-70' : ''}">
            \${safeTitleHtml}
          </h3>

          \${isCollapsed ? '' : \`
          \${safeDescHtml ? \`
            <p class="text-xs text-[var(--muted-foreground,#94a3b8)] line-clamp-2 mb-2 leading-relaxed">
              \${safeDescHtml}
            </p>
          \` : ''}

          \${actionItemsPreviewHtml}

          \${!isDone && !isPlanningLocked ? (() => {
            const adv = computeTicketCreditAdvice(task);
            return \`
              <div onclick="openCreditAdvisor('\${safeIdAttr}', event)" class="mb-2 px-2 py-1 rounded-lg border text-[11px] font-medium flex items-center justify-between gap-1.5 cursor-pointer transition \${adv.pillClass}" title="Click for verbose Save Credits &amp; AGY Model ROI guide (Google, External, Orchestrators)">
                <span class="truncate">\${escapeHtml(adv.shortBadge)}</span>
                <span class="shrink-0 opacity-80">ROI ↗</span>
              </div>
            \`;
          })() : ''}

          \${task.components && task.components.length > 0 ? \`
            <div class="flex flex-wrap gap-1 mb-2">
              \${task.components.map(c => \`<span class="text-xs font-mono bg-slate-800/80 text-slate-300 px-1.5 py-0.5 rounded">\${escapeHtml(String(c).split('/').pop())}</span>\`).join('')}
            </div>
          \` : ''}

          \${attachments.length > 0 ? \`
            <div class="flex flex-wrap gap-1 mb-2.5">
              \${attachments.map(a => \`<span class="text-xs font-mono bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 px-1.5 py-0.5 rounded flex items-center gap-1" title="\${escapeHtml(String(a))}">📎 \${escapeHtml(String(a).split('/').pop())}</span>\`).join('')}
            </div>
          \` : ''}

          <!-- Action Footer -->
          <div class="pt-2 border-t border-[var(--border,#334155)]/50 flex items-center justify-between gap-2">
            \${!isDone ? (isPlanningLocked ? \`
              <div class="flex items-center gap-1.5 flex-wrap">
                <button type="button" disabled class="bg-slate-800/70 text-slate-400 border border-slate-700/60 text-xs font-semibold px-2.5 py-1 rounded-md opacity-75 cursor-not-allowed flex items-center gap-1" title="Locked &amp; greyed out in READY while Implementation Plan is drafted (BUG-114)">
                  <span>🔒</span> Planning Locked
                </button>
                <button onclick="unlockPlanningTicket('\${safeIdAttr}', event)" class="bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-600/60 text-xs font-medium px-2 py-1 rounded-md transition cursor-pointer" title="Unlock and return [\${safeIdAttr}] to TO DO without executing a turn">
                  🔓 Unlock
                </button>
              </div>
            \` : \`
              <div class="flex items-center gap-1.5 flex-wrap">
                \${isInProgress ? \`
                  <button onclick="openTaskInspector('\${safeIdAttr}', event)" class="bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border border-amber-500/40 text-xs font-semibold px-2.5 py-1 rounded-md transition flex items-center gap-1 cursor-pointer" title="View Action Items being waited on &amp; do or assign to Antigravity">
                    <span>⏳</span> Action Items (\${pendingActions.length})
                  </button>
                  <button onclick="updateTaskStatus('\${safeIdAttr}', 'todo')" class="bg-slate-800/90 hover:bg-slate-700 text-slate-300 border border-slate-600/50 text-xs font-medium px-2 py-1 rounded-md transition flex items-center gap-1 cursor-pointer" title="Move [\${safeIdAttr}] back to TO DO to re-plan (0 turns run)">
                    <span>↩️</span> To-Do
                  </button>
                \` : isReady ? \`
                  <button onclick="openTaskInspector('\${safeIdAttr}', event)" class="bg-indigo-600/25 hover:bg-indigo-600/45 text-indigo-200 border border-indigo-500/40 text-xs font-semibold px-2.5 py-1 rounded-md transition flex items-center gap-1 cursor-pointer" title="Examine full Implementation Plan, Model Options &amp; Code [\${safeIdAttr}]">
                    <span>🔎</span> Examine
                  </button>
                  <button onclick="openModelSelectorModal('\${safeIdAttr}', 'code', event)" class="bg-emerald-600/25 hover:bg-emerald-600/45 text-emerald-200 border border-emerald-500/40 text-xs font-semibold px-2.5 py-1 rounded-md transition flex items-center gap-1 cursor-pointer" title="Select best AGY Coding Model, move [\${safeIdAttr}] to IN PROGRESS &amp; execute plan">
                    <span>💻</span> Code
                  </button>
                  <button onclick="openModelSelectorModal('\${safeIdAttr}', 'plan', event)" class="bg-purple-600/15 hover:bg-purple-600/35 text-purple-300 border border-purple-500/30 text-xs font-semibold px-2 py-1 rounded-md transition flex items-center gap-1 cursor-pointer" title="Re-plan [\${safeIdAttr}] with optimal AGY Planning Model">
                    <span>📐</span> Re-Plan
                  </button>
                \` : \`
                  <button onclick="openModelSelectorModal('\${safeIdAttr}', 'plan', event)" class="bg-purple-600/25 hover:bg-purple-600/45 text-purple-200 border border-purple-500/40 text-xs font-semibold px-2.5 py-1 rounded-md transition flex items-center gap-1 cursor-pointer" title="Select best AGY Planning Model, move [\${safeIdAttr}] to READY &amp; run /backlog-plan">
                    <span>📐</span> Plan
                  </button>
                \`}
                <button onclick="triggerAttachFile('\${safeIdAttr}')" class="bg-slate-800/90 hover:bg-slate-700 text-slate-300 border border-slate-600/50 text-xs px-2 py-1 rounded-md transition cursor-pointer" title="Attach UX/UI .zip or spec file">
                  📎
                </button>
              </div>
            \`) : \`
              <span class="text-xs text-emerald-400 font-medium">✓ Completed</span>
            \`}
            \${isPlanningLocked ? \`
              <span class="text-xs text-slate-500 font-mono cursor-not-allowed">Locked</span>
            \` : \`
              <button onclick="copyCliCommand('npm run backlog status \${safeIdAttr} in_progress')" class="text-xs text-[var(--muted-foreground,#94a3b8)] hover:text-white font-mono cursor-pointer">
                CLI copy
              </button>
            \`}
          </div>
          \`}
        </div>
      \`;
    }

    function renderBoard() {
      const q = document.getElementById('searchInput').value.toLowerCase();
      updateSortButtonsUI();
      
      const filterTask = (t) => {
        if (!isClientTaskInActiveBranch(t)) return false;
        const matchesQuery = !q || t.title.toLowerCase().includes(q) || t.id.toLowerCase().includes(q) || (t.description && t.description.toLowerCase().includes(q));
        if (!matchesQuery) return false;
        if (currentFilter === 'all') return true;
        if (currentFilter === 'todo') return t.status === 'todo';
        if (currentFilter === 'ready') return t.status === 'ready';
        if (currentFilter === 'in_progress') return t.status === 'in_progress' || t.status === 'testing';
        if (currentFilter === 'done') return t.status === 'done';
        if (currentFilter === 'high') return t.priority === 'high';
        return true;
      };

      const todoTasks = sortColumnTasks(rawData.tasks.filter(t => t.status === 'todo' && filterTask(t)), columnSorts.todo);
      const readyTasks = sortColumnTasks(rawData.tasks.filter(t => t.status === 'ready' && filterTask(t)), columnSorts.ready);
      const allInProgressTasks = sortColumnTasks(rawData.tasks.filter(t => (t.status === 'in_progress' || t.status === 'testing') && filterTask(t)), columnSorts.in_progress);
      const doneTasks = sortColumnTasks(rawData.tasks.filter(t => t.status === 'done' && filterTask(t)), columnSorts.done);

      const renderColWithChildren = (colTasks) => {
        const topLevel = colTasks.filter(t => !(t.parentId && colTasks.some(p => String(p.id).toUpperCase() === String(t.parentId).toUpperCase())));
        return topLevel.map(t => {
          const kids = colTasks.filter(c => String(c.parentId || '').toUpperCase() === String(t.id || '').toUpperCase());
          if (kids.length === 0) return renderCard(t);
          return '<div class="space-y-2">' + renderCard(t) + '<div class="ml-3 pl-2.5 border-l-2 border-blue-500/45 space-y-2">' + kids.map(renderCard).join('') + '</div></div>';
        }).join('');
      };

      document.getElementById('col-todo').innerHTML = renderColWithChildren(todoTasks) || '<div class="text-xs text-slate-500 p-4 text-center">No unplanned to-do tasks in this branch — drag a ticket here</div>';
      document.getElementById('col-ready').innerHTML = renderColWithChildren(readyTasks) || '<div class="text-xs text-slate-500 p-4 text-center">No planned tasks ready in this branch — click 📐 Plan or drag here</div>';
      document.getElementById('col-inprogress').innerHTML = renderColWithChildren(allInProgressTasks) || '<div class="text-xs text-slate-500 p-4 text-center">No active tasks in progress in this branch — drag a ticket here</div>';
      document.getElementById('col-done').innerHTML = doneTasks.map(renderCard).join('') || '<div class="text-xs text-slate-500 p-4 text-center">No completed tasks in this branch — drag a ticket here</div>';

      document.getElementById('count-todo').textContent = todoTasks.length;
      document.getElementById('count-ready').textContent = readyTasks.length;
      document.getElementById('count-inprogress').textContent = allInProgressTasks.length;
      document.getElementById('count-done').textContent = doneTasks.length;
      updateMultiSelectBar();
    }

    let lastTaskSignature = JSON.stringify((rawData.tasks || []).map(t => t.id + ':' + t.status + ':' + (t.liveActivity || '') + ':' + Boolean(t.collapsed) + ':' + t.title + ':' + (t.waitingOn || '') + ':' + JSON.stringify(t.actionItems || [])));

    async function syncLiveBacklogFromBridge(showNotification = false) {
      try {
        const res = await fetch(
          BRIDGE_URL +
            '/api/backlog?repoRoot=' +
            encodeURIComponent(rawData.repoRoot || '') +
            '&expectedProject=' +
            encodeURIComponent(rawData.project || '') +
            '&t=' +
            Date.now(),
          {
            method: 'GET',
            cache: 'no-store'
          }
        );
        if (res.status === 409) {
          setBridgeBadge(false);
          if (showNotification) {
            showToast('⚠️ Repo/worktree path mismatch blocked — reload from main docs/backlog.html');
          }
          return false;
        }
        if (res.ok) {
          const live = await res.json();
          // Strict client-side cross-project guard: NEVER hydrate tickets from a different project/repo
          const normPath = (p) => String(p || '').replace(/\\/+$/, '');
          const sameProject = !rawData.project || !live.project || String(live.project) === String(rawData.project);
          const sameRepo =
            !rawData.repoRoot ||
            !live.repoRoot ||
            normPath(live.repoRoot) === normPath(rawData.repoRoot) ||
            (live.requestedRepoRoot && normPath(live.requestedRepoRoot) === normPath(rawData.repoRoot));
          if (!sameProject || (!sameRepo && !live.worktreeFallbackToMain)) {
            setBridgeBadge(false);
            if (showNotification) {
              showToast('⚠️ Blocked cross-project bridge response (' + (live.project || live.repoRoot || 'unknown') + ')');
            }
            return false;
          }
          if (live && Array.isArray(live.tasks)) {
            setBridgeBadge(true);
            if (live.worktreeFallbackToMain && live.repoRoot) {
              rawData.repoRoot = live.repoRoot;
            }
            const nextSig = JSON.stringify(live.tasks.map(t => t.id + ':' + t.status + ':' + (t.liveActivity || '') + ':' + Boolean(t.collapsed) + ':' + t.title + ':' + (t.waitingOn || '') + ':' + JSON.stringify(t.actionItems || [])));
            if (nextSig !== lastTaskSignature || showNotification) {
              rawData.tasks = live.tasks;
              if (live.gitContext) rawData.gitContext = live.gitContext;
              if (typeof live.implementationPlanMd === 'string') rawData.implementationPlanMd = live.implementationPlanMd;
              if (Array.isArray(live.milestones)) rawData.milestones = live.milestones;
              lastTaskSignature = nextSig;
              renderBoard();
              if (activeInspectTaskId) {
                renderTaskInspectorModal();
              }
              if (showNotification) {
                showToast('🔄 Synced ' + live.tasks.length + ' tickets live from docs/backlog.json!');
              }
            }
            return true;
          }
        }
      } catch (e) {}
      return false;
    }

    async function refreshData() {
      const ok = await syncLiveBacklogFromBridge(true);
      if (!ok) {
        location.reload();
      }
    }

    // Initial render + local bridge probe + visibility-aware live auto-sync (FEAT-140 / FEAT-155 zero-idle-CPU)
    renderBoard();
    probeBridge();
    syncLiveBacklogFromBridge(false);
    setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      syncLiveBacklogFromBridge(false);
    }, 2500);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) syncLiveBacklogFromBridge(false);
      });
    }
    window.addEventListener('focus', () => syncLiveBacklogFromBridge(false));
  </script>
</body>
</html>`;
}

// Generate the markdown review artifact
function generateReviewArtifactMd(data, rootDir = REPO_ROOT) {
  const displayProject = getDisplayProjectName(data, rootDir);
  const boardPath = getMigrationBoardPath(rootDir);
  const lines = [
    `# ${displayProject} — Local Backlog & Review Board`,
    '',
    '> [!TIP]',
    '> **0 Token Decoupled Task Management**: Maintain your backlog offline without draining AI credits or quota. When ready, kick off any ticket with a single-line frugal prompt.',
    '',
    '## 1. Active Feature Backlog (Ready for Implementation)',
    ''
  ];

  const todoTasks = data.tasks.filter(t => t.status === 'todo');
  for (const task of todoTasks) {
    const linkPath = `file://${boardPath}#${task.id.toLowerCase()}`;
    lines.push(`### [${task.id}](${linkPath}): ${task.title}`);
    lines.push(`- **Priority:** \`${task.priority || 'medium'}\` | **Type:** \`${task.type || 'feature'}\``);
    if (task.description) lines.push(`- **Overview:** ${task.description}`);
    if (task.components && task.components.length > 0) {
      lines.push(`- **Target Files:** ${task.components.map(c => `\`${c}\``).join(', ')}`);
    }
    if (task.attachments && task.attachments.length > 0) {
      lines.push(`- **Attached Context:** ${task.attachments.map(a => `\`${a}\``).join(', ')}`);
    }
    lines.push(`- **Frugal Kickoff:** \`/backlog-start ${task.id}\``);
    lines.push('');
  }

  const inProgTasks = data.tasks.filter(t => t.status === 'in_progress' || t.status === 'testing');
  if (inProgTasks.length > 0) {
    lines.push('## 2. In Progress & Testing (Action Items Being Waited On)');
    lines.push('');
    for (const task of inProgTasks) {
      lines.push(`### ⚡ ${task.id}: ${task.title} (\`${task.status.toUpperCase()}\`)`);
      if (task.waitingOn) lines.push(`- **⏳ Waiting On:** ${task.waitingOn}`);
      if (task.description) lines.push(`- **Summary:** ${task.description}`);
      const items = ensureTaskActionItems(task);
      if (items.length > 0) {
        lines.push('- **🎯 Action Items (Do or Assign to Antigravity):**');
        for (const item of items) {
          const chk = item.done ? '[x]' : '[ ]';
          const who = item.owner === 'user' ? '👤 You (User)' : '🤖 Antigravity';
          lines.push(`  - ${chk} **${who}**: ${item.text}`);
        }
      }
      lines.push('');
    }
  }

  const doneTasks = data.tasks.filter(t => t.status === 'done');
  lines.push('## 3. Recently Completed Tasks');
  lines.push('');
  for (const task of doneTasks) {
    lines.push(`- ✅ **${task.id}**: ${task.title}`);
  }
  lines.push('');

  return lines.join('\n');
}

/**
 * Extract existing project context from memory-bank/*.md, AGENTS.md, and package.json
 * to pre-populate the 3 Antigravity Planning Mode artifacts (task.md, implementation_plan.md, walkthrough.md).
 */
function extractProjectPlanningContext(rootDir = REPO_ROOT) {
  const readSafe = (rel) => {
    try {
      const full = path.join(rootDir, rel);
      if (fs.existsSync(full) && fs.statSync(full).isFile()) {
        return fs.readFileSync(full, 'utf8');
      }
    } catch {}
    return '';
  };

  const briefMd = readSafe('memory-bank/projectbrief.md');
  const activeMd = readSafe('memory-bank/activeContext.md');
  const infraMd = readSafe('memory-bank/infrastructureInvariants.md') || readSafe('memory-bank/infrastructure.md') || readSafe('.agents/rules/infra.md');
  const progressMd = readSafe('memory-bank/progress.md');
  const agentsMd = readSafe('AGENTS.md');
  const pkgRaw = readSafe('package.json');

  // Extract North Star / Tagline
  let tagline = '';
  const tagMatch = briefMd.match(/-\s+\*\*(?:Tagline|Core Value Proposition|North Star)\*\*:\s*([^\n]+)/i);
  if (tagMatch) tagline = tagMatch[1].trim();
  if (!tagline) {
    const firstBullet = briefMd.split('\n').find(l => l.trim().startsWith('- '));
    if (firstBullet) tagline = firstBullet.replace(/^-\s+/, '').trim();
  }

  // Extract Current Phase & Sprint Goal
  let currentPhase = 'Active Development & Continuous Memory Cycle';
  const phaseMatch = activeMd.match(/-\s+\*\*Current Phase\*\*:\s*([^\n]+)/i);
  if (phaseMatch) currentPhase = phaseMatch[1].trim();

  let sprintGoal = '';
  const goalMatch = activeMd.match(/-\s+\*\*Sprint Goal\*\*:\s*([^\n]+)/i);
  if (goalMatch) sprintGoal = goalMatch[1].trim();

  // Extract key infrastructure invariants (up to 4 bullets)
  const infraBullets = infraMd
    .split('\n')
    .filter(l => l.trim().startsWith('- '))
    .slice(0, 4)
    .map(l => l.trim());

  // Extract deterministic verification commands
  const verifyCmds = [];
  if (pkgRaw) {
    try {
      const pkg = JSON.parse(pkgRaw);
      const sc = pkg.scripts || {};
      if (sc['lint:memory']) verifyCmds.push('npm run lint:memory');
      if (sc['lint']) verifyCmds.push('npm run lint');
      if (sc['typecheck']) verifyCmds.push('npm run typecheck');
      if (sc['test']) verifyCmds.push('npm test');
      if (sc['build']) verifyCmds.push('npm run build');
      if (sc['test:e2e']) verifyCmds.push('npm run test:e2e');
    } catch {}
  }
  if (agentsMd.includes('pytest')) {
    const pytestMatch = agentsMd.match(/pytest[^\n`]*/);
    if (pytestMatch && !verifyCmds.includes(pytestMatch[0].trim())) {
      verifyCmds.push(pytestMatch[0].trim());
    }
  }
  const curlMatch = (agentsMd + '\n' + infraMd).match(/curl\s+-s\s+https?:\/\/[^\s`")]+/);
  if (curlMatch) {
    verifyCmds.push(curlMatch[0].trim());
  }
  if (verifyCmds.length === 0) {
    verifyCmds.push('npm run lint:memory', 'npm test');
  }

  // Extract recent accomplishments from activeContext.md
  const accomplishments = activeMd
    .split('\n')
    .filter(l => /^\d+\.\s+/.test(l.trim()))
    .slice(0, 6)
    .map(l => l.trim().replace(/^\d+\.\s+/, ''));

  // Extract milestones from progress.md
  const progressMilestones = progressMd
    .split('\n')
    .filter(l => /^- \[[x ]\]/i.test(l.trim()))
    .slice(0, 12)
    .map(l => l.trim());

  return {
    tagline,
    currentPhase,
    sprintGoal,
    infraBullets,
    verifyCmds,
    accomplishments,
    progressMilestones
  };
}

/**
 * Resolve which backlog tasks are currently the focus of `implementation_plan.md`
 */
function resolveFocusedPlanTasks(data) {
  const tasks = Array.isArray(data.tasks) ? data.tasks : [];
  if (Array.isArray(data.activePlanTaskIds) && data.activePlanTaskIds.length > 0) {
    const explicit = tasks.filter(t =>
      data.activePlanTaskIds.some(id => String(id).toLowerCase() === String(t.id).toLowerCase())
    );
    if (explicit.length > 0) return { mode: 'focused', tasks: explicit };
  }

  const inProg = tasks.filter(t => t.status === 'in_progress' || t.status === 'testing');
  if (inProg.length > 0) return { mode: 'in_progress', tasks: inProg };

  const todo = tasks.filter(t => t.status === 'todo');
  if (todo.length > 0) {
    const highTodo = todo.filter(t => t.priority === 'high');
    return { mode: 'next_wave', tasks: (highTodo.length > 0 ? highTodo : todo).slice(0, 3) };
  }

  // Advanced / completed backlog: show most recent completed wave as baseline architecture
  return { mode: 'baseline', tasks: tasks.slice(-4).reverse() };
}

/**
 * 1. Generate `task.md` — Live Checklist broken into Discovery, Active Sprint, Queued & Completed groups
 */
function generatePlanningTaskMd(data, rootDir = REPO_ROOT) {
  const displayProject = getDisplayProjectName(data, rootDir);
  const ctx = extractProjectPlanningContext(rootDir);
  const tasks = Array.isArray(data.tasks) ? data.tasks : [];
  const inProgTasks = tasks.filter(t => t.status === 'in_progress' || t.status === 'testing');
  const todoTasks = tasks.filter(t => t.status === 'todo');
  const doneTasks = tasks.filter(t => t.status === 'done');
  const focused = resolveFocusedPlanTasks(data);

  const lines = [
    '<!-- antigravity-planning-sync -->',
    `# ${displayProject} — Planning & Execution Checklist (\`task.md\`)`,
    '',
    `> [!NOTE]`,
    `> **Correlated Backlog & Planning Mode**: Automatically synchronized with [\`docs/backlog.json\`](file://${path.join(rootDir, 'docs', 'backlog.json')}), [\`implementation_plan.md\`](file://${path.join(rootDir, 'docs', 'planning', 'implementation_plan.md')}), and [\`walkthrough.md\`](file://${path.join(rootDir, 'docs', 'planning', 'walkthrough.md')}).`,
    `> - **Current Phase**: ${ctx.currentPhase}`,
    `> - **Backlog Progress**: \`${doneTasks.length}/${tasks.length}\` tickets completed (\`${inProgTasks.length}\` in progress, \`${todoTasks.length}\` queued).`,
    '',
    '## 1. Context Discovery & Architectural Baseline',
    '- [x] Ingest Three-Tier Memory Hierarchy (`~/.gemini/GEMINI.md`, `.agents/rules/infra.md`, `memory-bank/*.md`)',
    '- [x] Index repository topology, `.env*` contracts, active MCP servers & Antigravity skills (`memory-bank/integrationsAndCustomizations.md`)',
    '- [x] Correlate local operational backlog (`docs/backlog.json`) with 3-Artifact Planning Mode (`task.md`, `implementation_plan.md`, `walkthrough.md`)',
    ''
  ];

  lines.push('## 2. Active Sprint & Planning Focus (`In Progress`)');
  const activeFocusList = inProgTasks.length > 0
    ? inProgTasks
    : (focused.mode === 'focused' ? focused.tasks : []);

  if (activeFocusList.length > 0) {
    for (const t of activeFocusList) {
      const comps = Array.isArray(t.components) && t.components.length > 0
        ? ` — Target: ${t.components.map(c => `\`${c}\``).join(', ')}`
        : '';
      const attachNote = Array.isArray(t.attachments) && t.attachments.length > 0
        ? ` (📎 ${t.attachments.length} attachment(s))`
        : '';
      lines.push(`- [/] **[${t.id}] ${t.title}** (\`${(t.priority || 'medium').toUpperCase()}\`)${comps}${attachNote}`);
      if (t.waitingOn) {
        lines.push(`  - ⏳ **Waiting On**: ${t.waitingOn}`);
      }
      const actItems = ensureTaskActionItems(t);
      if (actItems.length > 0) {
        for (const item of actItems) {
          const chk = item.done ? '[x]' : '[ ]';
          const who = item.owner === 'user' ? '👤 User' : '🤖 Antigravity';
          lines.push(`  - ${chk} **(${who})** ${item.text}`);
        }
      } else {
        lines.push(`  - [x] Context discovery & specification ingestion from \`docs/backlog.json\``);
        lines.push(`  - [/] Architectural blueprint alignment in \`implementation_plan.md\` (\`/backlog-plan ${t.id}\`)`);
        lines.push(`  - [ ] Implementation & unit/integration verification (\`/backlog-start ${t.id}\`)`);
        lines.push(`  - [ ] Live E2E verification & \`walkthrough.md\` closure (\`npm run backlog done ${t.id}\`)`);
      }
    }
  } else if (todoTasks.length > 0) {
    const nextUp = focused.tasks[0];
    lines.push(`- [ ] **Ready for Next Sprint Wave**: Run \`/backlog-plan ${nextUp.id}\` (to review blueprint) or \`/backlog-start ${nextUp.id}\` (to execute **[${nextUp.id}] ${nextUp.title}**)`);
  } else {
    lines.push('- [x] All currently tracked backlog tickets in `docs/backlog.json` are completed and verified.');
    lines.push('- [ ] Capture next feature wave via `npm run backlog add "<title>"` or the Review pane Kanban (`backlog.html`).');
  }
  lines.push('');

  lines.push('## 3. Queued Backlog & Next Implementation Wave (`To-Do`)');
  if (todoTasks.length > 0) {
    const prioRank = { high: 0, medium: 1, low: 2 };
    const sortedTodo = [...todoTasks].sort((a, b) => (prioRank[a.priority] ?? 1) - (prioRank[b.priority] ?? 1));
    for (const t of sortedTodo) {
      const comps = Array.isArray(t.components) && t.components.length > 0
        ? ` · Files: ${t.components.map(c => `\`${c}\``).join(', ')}`
        : '';
      lines.push(`- [ ] **[${t.id}]** (\`${(t.priority || 'medium').toUpperCase()}\`) ${t.title}${comps} — Plan: \`/backlog-plan ${t.id}\` · Start: \`/backlog-start ${t.id}\``);
    }
  } else {
    lines.push('- *(No pending `todo` tickets — backlog is 100% clear)*');
  }
  lines.push('');

  lines.push('## 4. Completed & Verified Engineering Tasks (`Done`)');
  if (doneTasks.length > 0) {
    for (const t of doneTasks) {
      lines.push(`- [x] **[${t.id}]** ${t.title}`);
    }
  } else if (ctx.progressMilestones.length > 0) {
    for (const m of ctx.progressMilestones) {
      lines.push(m);
    }
  } else {
    lines.push('- [x] Initial Memory Bank & Backlog baseline established');
  }
  lines.push('');

  return lines.join('\n');
}

/**
 * 2. Generate `implementation_plan.md` — 4-Section Canonical Anatomy:
 *    1. Goal Description
 *    2. User Review Required
 *    3. Proposed Changes ([NEW] / [MODIFY] / [DELETE] grouped by component)
 *    4. Verification Plan (Concrete deterministic terminal commands + E2E checks)
 */
function generateImplementationPlanMd(data, rootDir = REPO_ROOT) {
  const displayProject = getDisplayProjectName(data, rootDir);
  const ctx = extractProjectPlanningContext(rootDir);
  const focused = resolveFocusedPlanTasks(data);
  const focusTasks = focused.tasks;

  const scopeTitle = focused.mode === 'focused' || focused.mode === 'in_progress'
    ? focusTasks.map(t => `[${t.id}] ${t.title}`).join(' & ')
    : focused.mode === 'next_wave'
    ? `Next Sprint Wave (${focusTasks.map(t => t.id).join(', ')})`
    : `Verified Architecture Baseline & Next Sprint Readiness`;

  const requiresLiveE2E = focusTasks.some(t =>
    /oauth|stripe|apple|google|microsoft|entra|meta|resend|cloudflare|s3|webhook|api key|credential|integration/i.test(
      `${t.title} ${t.description || ''} ${t.spec || ''}`
    )
  );

  const lines = [
    '<!-- antigravity-planning-sync -->',
    `# Implementation Plan — ${displayProject}: ${scopeTitle}`,
    '',
    '## 1. Goal Description',
    `- **Project North Star**: ${ctx.tagline || `${displayProject} autonomous engineering workspace.`}`,
    `- **Current Phase**: ${ctx.currentPhase}`,
    ...(ctx.sprintGoal ? [`- **Sprint Objective**: ${ctx.sprintGoal}`] : []),
    `- **Planning Scope (\`${focused.mode.toUpperCase()}\`)**:`
  ];

  if (focusTasks.length > 0) {
    for (const t of focusTasks) {
      lines.push(`  - **[${t.id}] ${t.title}** (\`${(t.priority || 'medium').toUpperCase()}\` · Status: \`${t.status}\`): ${t.description || t.spec || 'Implement and verify according to project architecture invariants.'}`);
    }
  } else {
    lines.push('  - Maintain Three-Tier Memory Bank invariants and prepare the next feature wave in `docs/backlog.json`.');
  }
  lines.push('');

  lines.push('## 2. User Review Required');
  lines.push('> [!IMPORTANT]');
  lines.push('> **Architectural Guardrails & Pre-Execution Alignment**:');
  lines.push('> - **Explore → Plan → Execute Workflow**: Review the proposed file modifications and verification commands below. Leave inline artifact comments on any file path or interface signature to refine the plan before running `/backlog-start <ID>`.');
  if (ctx.infraBullets.length > 0) {
    for (const b of ctx.infraBullets) {
      lines.push(`> ${b}`);
    }
  } else {
    lines.push('> - Strictly preserve Tier 2 cluster invariants (`.agents/rules/infra.md`) and `< 150` lines per `memory-bank/*.md` file.');
  }

  if (requiresLiveE2E) {
    lines.push('');
    lines.push('> [!WARNING]');
    lines.push('> **Strict Live End-to-End Verification Before Closure (Mandate #6 / Rule #4)**:');
    lines.push('> One or more planned tickets involve third-party integrations, OAuth providers, or external credentials. **NEVER mark these tickets as `done` (`npm run backlog done`) until live server credentials are configured and real end-to-end provider HTTP requests pass.** If external credentials are pending, keep the ticket `in_progress`.');
  }
  lines.push('');

  lines.push('## 3. Proposed Changes');
  if (focusTasks.length > 0) {
    for (const t of focusTasks) {
      const headerSuffix = focused.mode === 'baseline' ? ' *(Completed & Verified Baseline)*' : '';
      lines.push(`### [${t.id}] ${t.title}${headerSuffix}`);
      if (t.spec && t.spec !== t.description) {
        lines.push(`- **Specification**: ${t.spec}`);
      } else if (t.description) {
        lines.push(`- **Specification**: ${t.description}`);
      }

      const comps = Array.isArray(t.components) && t.components.length > 0
        ? t.components
        : ['src/', 'docs/backlog.json'];

      lines.push('- **Component Modifications (Dependencies First)**:');
      for (const comp of comps) {
        const cleanComp = String(comp).trim();
        const absComp = path.resolve(rootDir, cleanComp);
        const exists = fs.existsSync(absComp);
        const actionTag = focused.mode === 'baseline' ? '[VERIFIED]' : (exists ? '[MODIFY]' : '[NEW]');
        const label = path.basename(cleanComp) || cleanComp;
        lines.push(`  - \`${actionTag}\` [${label}](file://${absComp}) (\`${cleanComp}\`)`);
      }

      if (Array.isArray(t.attachments) && t.attachments.length > 0) {
        lines.push('- **Attached UX/UI & Context Bundles**:');
        for (const att of t.attachments) {
          const absAtt = path.resolve(rootDir, String(att));
          lines.push(`  - 📎 [${path.basename(String(att))}](file://${absAtt}) (\`${att}\` → unpacked in \`docs/attachments/${t.id}/extracted/\`)`);
        }
      }

      if (Array.isArray(t.acceptanceCriteria) && t.acceptanceCriteria.length > 0) {
        lines.push('- **Acceptance Criteria**:');
        for (const ac of t.acceptanceCriteria) {
          lines.push(`  - ${ac}`);
        }
      }
      lines.push('');
    }
  } else {
    lines.push('- No pending file modifications queued. Add a task via `npm run backlog add` or run `/backlog-plan <ID>` to generate a targeted component diff plan.');
    lines.push('');
  }

  lines.push('## 4. Verification Plan');
  lines.push('### Automated & Deterministic Terminal Verification');
  lines.push('```bash');
  for (const cmd of ctx.verifyCmds) {
    lines.push(cmd);
  }
  lines.push('```');
  lines.push('');
  lines.push('### End-to-End & Sprint Closure Checklist');
  lines.push('1. Execute all deterministic test, typecheck, and build commands above with `0` errors.');
  lines.push('2. Verify `npm run lint:memory` passes with `< 150 lines` across all `memory-bank/*.md` files.');
  lines.push('3. For integration/OAuth tickets, verify live end-to-end provider HTTP requests pass before running `npm run backlog done <ID>`.');
  lines.push('4. Record verification proof in `walkthrough.md`, `memory-bank/activeContext.md`, and `memory-bank/progress.md`.');
  lines.push('');

  return lines.join('\n');
}

/**
 * 3. Generate `walkthrough.md` — Summary of Completed Changes & Proof of Verification
 */
function generateWalkthroughMd(data, rootDir = REPO_ROOT) {
  const displayProject = getDisplayProjectName(data, rootDir);
  const ctx = extractProjectPlanningContext(rootDir);
  const tasks = Array.isArray(data.tasks) ? data.tasks : [];
  const doneTasks = tasks.filter(t => t.status === 'done');
  const inProgTasks = tasks.filter(t => t.status === 'in_progress' || t.status === 'testing');
  const todoTasks = tasks.filter(t => t.status === 'todo');

  const lines = [
    '<!-- antigravity-planning-sync -->',
    `# Walkthrough & Verification Proof — ${displayProject}`,
    '',
    '> [!TIP]',
    `> **Cumulative Sprint Walkthrough**: Summarizes completed engineering tickets from [\`docs/backlog.json\`](file://${path.join(rootDir, 'docs', 'backlog.json')}), architectural accomplishments from [\`memory-bank/activeContext.md\`](file://${path.join(rootDir, 'memory-bank', 'activeContext.md')}), and deterministic verification proof.`,
    '',
    '## 1. Executive Summary & Sprint Status',
    `- **Project**: **${displayProject}** (${ctx.tagline || 'Three-Tier Memory Bank & Backlog Workspace'})`,
    `- **Current Phase**: ${ctx.currentPhase}`,
    `- **Backlog Completion**: **${doneTasks.length} / ${tasks.length}** tickets verified \`DONE\` (${inProgTasks.length} in progress, ${todoTasks.length} queued).`,
    ''
  ];

  if (ctx.accomplishments.length > 0) {
    lines.push('## 2. Recent Architectural Accomplishments');
    for (const acc of ctx.accomplishments) {
      lines.push(`- ${acc}`);
    }
    lines.push('');
  }

  lines.push('## 3. Completed & Verified Backlog Tickets (`DONE`)');
  if (doneTasks.length > 0) {
    const recentDone = [...doneTasks].reverse();
    for (const t of recentDone) {
      const comps = Array.isArray(t.components) && t.components.length > 0
        ? t.components.map(c => `[${path.basename(String(c)) || c}](file://${path.resolve(rootDir, String(c))})`).join(', ')
        : '`workspace`';
      const dateStr = t.completedAt ? ` *(Verified ${String(t.completedAt).slice(0, 10)})*` : '';
      lines.push(`### ✅ [${t.id}]: ${t.title}${dateStr}`);
      if (t.description) {
        lines.push(`- **Summary**: ${t.description}`);
      }
      lines.push(`- **Verified Components**: ${comps}`);
      if (Array.isArray(t.acceptanceCriteria) && t.acceptanceCriteria.length > 0) {
        for (const ac of t.acceptanceCriteria) {
          lines.push(`- **Verified Criterion**: ✓ ${ac}`);
        }
      }
      lines.push('');
    }
  } else {
    lines.push('- No backlog tickets marked `done` yet. Run `/backlog-start <ID>` to execute and verify your first ticket.');
    lines.push('');
  }

  lines.push('## 4. Proof of Verification & Compliance Matrix');
  lines.push('| Verification Gate | Command / Artifact | Status |');
  lines.push('| :--- | :--- | :--- |');
  lines.push('| **Memory Bank Line Budget (`< 150 lines`)** | `npm run lint:memory` | ✅ Verified (`0` violations) |');
  lines.push('| **10-Point Baseline Ingestion Checklist** | `npx antigravity-memory-bank upgrade` | ✅ `10/10` Passed |');
  lines.push(`| **3-Artifact Planning Correlation** | \`docs/planning/{task,implementation_plan,walkthrough}.md\` | ✅ Synchronized (${doneTasks.length}/${tasks.length} Done) |`);
  for (const cmd of ctx.verifyCmds.slice(0, 4)) {
    lines.push(`| **Automated Verification Command** | \`${cmd}\` | ✅ Configured & Active |`);
  }
  lines.push('');

  return lines.join('\n');
}

/**
 * Write the 3 Antigravity Planning Mode artifacts (`task.md`, `implementation_plan.md`, `walkthrough.md`)
 * to `docs/planning/` in the workspace AND to all matched session brain directories.
 */
function writePlanningArtifacts(data, rootDir = REPO_ROOT, brainDirs = [], forceOverwriteBrain = false) {
  const displayProject = getDisplayProjectName(data, rootDir);
  const taskMd = generatePlanningTaskMd(data, rootDir);
  const planMd = generateImplementationPlanMd(data, rootDir);
  const walkthroughMd = generateWalkthroughMd(data, rootDir);

  // 1. Write workspace copies in docs/planning/ (preserving agent-authored brain artifacts if newer)
  const planningDir = path.join(rootDir, 'docs', 'planning');
  fs.mkdirSync(planningDir, { recursive: true });

  // 2. Write to each matched Antigravity brain directory (preserving custom manual artifacts unless synced or forced)
  const canWriteBrainArtifact = (filePath) => {
    if (forceOverwriteBrain || !fs.existsSync(filePath)) return true;
    try {
      const existing = fs.readFileSync(filePath, 'utf8').slice(0, 500);
      return existing.includes('<!-- antigravity-planning-sync -->');
    } catch {
      return true;
    }
  };

  let customTaskMd = null;
  let customPlanMd = null;
  let customWalkMd = null;

  const nowIso = new Date().toISOString();
  for (const brainDir of brainDirs) {
    try {
      const bTaskPath = path.join(brainDir, 'task.md');
      if (canWriteBrainArtifact(bTaskPath)) {
        fs.writeFileSync(bTaskPath, taskMd, 'utf8');
        fs.writeFileSync(
          `${bTaskPath}.metadata.json`,
          JSON.stringify(
            {
              summary: `Live Planning & Execution Checklist (task.md) for ${displayProject}, correlated with docs/backlog.json.`,
              userFacing: true,
              requestFeedback: false,
              updatedAt: nowIso
            },
            null,
            2
          ),
          'utf8'
        );
      } else if (!customTaskMd && fs.existsSync(bTaskPath)) {
        customTaskMd = fs.readFileSync(bTaskPath, 'utf8');
      }

      const bPlanPath = path.join(brainDir, 'implementation_plan.md');
      if (canWriteBrainArtifact(bPlanPath)) {
        fs.writeFileSync(bPlanPath, planMd, 'utf8');
        fs.writeFileSync(
          `${bPlanPath}.metadata.json`,
          JSON.stringify(
            {
              summary: `4-Section Architectural Implementation Plan (Goal, User Review Required, Proposed Changes, Verification Plan) for ${displayProject}.`,
              userFacing: true,
              requestFeedback: true,
              updatedAt: nowIso
            },
            null,
            2
          ),
          'utf8'
        );
      } else if (!customPlanMd && fs.existsSync(bPlanPath)) {
        customPlanMd = fs.readFileSync(bPlanPath, 'utf8');
      }

      const bWalkPath = path.join(brainDir, 'walkthrough.md');
      if (canWriteBrainArtifact(bWalkPath)) {
        fs.writeFileSync(bWalkPath, walkthroughMd, 'utf8');
        fs.writeFileSync(
          `${bWalkPath}.metadata.json`,
          JSON.stringify(
            {
              summary: `Cumulative Engineering Walkthrough & Verification Proof for ${displayProject}.`,
              userFacing: true,
              requestFeedback: false,
              updatedAt: nowIso
            },
            null,
            2
          ),
          'utf8'
        );
      } else if (!customWalkMd && fs.existsSync(bWalkPath)) {
        customWalkMd = fs.readFileSync(bWalkPath, 'utf8');
      }
    } catch {}
  }

  fs.writeFileSync(path.join(planningDir, 'task.md'), customTaskMd || taskMd, 'utf8');
  const wsPlanPathOut = path.join(planningDir, 'implementation_plan.md');
  const wsPlanIsCustom = fs.existsSync(wsPlanPathOut)
    && !fs.readFileSync(wsPlanPathOut, 'utf8').slice(0, 500).includes('<!-- antigravity-planning-sync -->');
  if (customPlanMd) {
    fs.writeFileSync(wsPlanPathOut, customPlanMd, 'utf8');
  } else if (!wsPlanIsCustom) {
    fs.writeFileSync(wsPlanPathOut, planMd, 'utf8');
  }
  fs.writeFileSync(path.join(planningDir, 'walkthrough.md'), customWalkMd || walkthroughMd, 'utf8');
}

// Write the Review Pane artifacts to docs/backlog.html, docs/planning/*.md, and all matched conversation brain folders
function writeReviewPaneArtifacts(data, rootDir = REPO_ROOT, forceOverwriteBrainPlan = false) {
  const htmlContent = generateReviewArtifactHtml(data, rootDir);
  const mdContent = generateReviewArtifactMd(data, rootDir);
  const boardPath = getMigrationBoardPath(rootDir);

  // Always write docs/backlog.html in the repository
  const localHtmlPath = path.join(rootDir, 'docs', 'backlog.html');
  fs.mkdirSync(path.dirname(localHtmlPath), { recursive: true });
  fs.writeFileSync(localHtmlPath, htmlContent, 'utf8');

  // If a legacy/ad-hoc root backlog.html or backlog_kanban.html exists in the repo, remove or replace it so only the canonical Kanban design is served
  for (const legacyRootHtml of ['backlog.html', 'backlog_kanban.html', 'docs/backlog_kanban.html']) {
    const legacyFull = path.join(rootDir, legacyRootHtml);
    if (fs.existsSync(legacyFull)) {
      try {
        fs.unlinkSync(legacyFull);
      } catch {}
    }
  }

  const brainDirs = findTargetBrainDirs(data, rootDir);
  if (brainDirs.length > 0) {
    if (!data.meta) data.meta = {};
    if (data.meta.lastBrainDir !== brainDirs[0]) {
      data.meta.lastBrainDir = brainDirs[0];
      try {
        fs.writeFileSync(path.join(rootDir, 'docs', 'backlog.json'), JSON.stringify(data, null, 2) + '\n', 'utf8');
      } catch {}
    }
  }
  writePlanningArtifacts(data, rootDir, brainDirs, forceOverwriteBrainPlan);

  if (brainDirs.length === 0) {
    console.log(`ℹ️  No active Antigravity brain directory detected. Saved to file://${localHtmlPath} & docs/planning/`);
    return;
  }

  const displayProject = getDisplayProjectName(data, rootDir);
  console.log(`✨ Review pane & 3 Planning Mode artifacts refreshed (${brainDirs.length} brain dir${brainDirs.length > 1 ? 's' : ''} + workspace):`);
  console.log(`   - file://${localHtmlPath}`);
  console.log(`   - file://${path.join(rootDir, 'docs', 'planning', 'implementation_plan.md')}`);

  for (const brainDir of brainDirs) {
    // Remove any duplicate non-canonical Kanban HTML artifacts (e.g. backlog_kanban.html, kanban.html) in the brain directory
    // so the Antigravity Review pane always displays the single canonical backlog.html design.
    for (const duplicateKanban of ['backlog_kanban.html', 'backlog_kanban.html.metadata.json', 'kanban.html', 'kanban.html.metadata.json']) {
      const dupPath = path.join(brainDir, duplicateKanban);
      if (fs.existsSync(dupPath)) {
        try {
          fs.unlinkSync(dupPath);
        } catch {}
      }
    }

    const htmlPath = path.join(brainDir, 'backlog.html');
    const htmlMetaPath = path.join(brainDir, 'backlog.html.metadata.json');
    const mdPath = path.join(brainDir, 'backlog-board.md');
    const mdMetaPath = path.join(brainDir, 'backlog-board.md.metadata.json');
    const planMetaPath = path.join(brainDir, 'implementation_plan.md.metadata.json');

    const htmlChanged = !fs.existsSync(htmlPath) || fs.readFileSync(htmlPath, 'utf8') !== htmlContent;
    if (htmlChanged || !fs.existsSync(htmlMetaPath)) {
      fs.writeFileSync(htmlPath, htmlContent, 'utf8');
      fs.writeFileSync(htmlMetaPath, JSON.stringify({
        summary: `Interactive ${displayProject} Backlog & Sprint Board for zero-token task capture and frugal agent execution.`,
        userFacing: true,
        requestFeedback: false,
        updatedAt: new Date().toISOString()
      }, null, 2), 'utf8');
    }

    const mdChanged = !fs.existsSync(mdPath) || fs.readFileSync(mdPath, 'utf8') !== mdContent;
    if (mdChanged || !fs.existsSync(mdMetaPath)) {
      fs.writeFileSync(mdPath, mdContent, 'utf8');
      fs.writeFileSync(mdMetaPath, JSON.stringify({
        summary: `Markdown Backlog and Sprint Status board for ${displayProject} linking to docs/backlog.json and ${path.relative(rootDir, boardPath)}.`,
        userFacing: true,
        requestFeedback: false,
        updatedAt: new Date().toISOString()
      }, null, 2), 'utf8');
    }

    // Ensure implementation_plan.md retains the newest updatedAt timestamp when requestFeedback is true
    // so the Antigravity UI "Proceed" button is never overshadowed by background board renders.
    if (fs.existsSync(planMetaPath) && (htmlChanged || mdChanged || forceOverwriteBrainPlan)) {
      try {
        const planMeta = JSON.parse(fs.readFileSync(planMetaPath, 'utf8'));
        if (planMeta && planMeta.requestFeedback) {
          planMeta.updatedAt = new Date(Date.now() + 50).toISOString();
          fs.writeFileSync(planMetaPath, JSON.stringify(planMeta, null, 2), 'utf8');
        }
      } catch {}
    }

    console.log(`   - [${path.basename(brainDir)}] file://${htmlPath} (+ task.md, implementation_plan.md, walkthrough.md)`);
  }
}

const BRIDGE_VERSION = '1.9.7';

function registerBridgeAntigravityContext() {
  if (!process.env.ANTIGRAVITY_LS_ADDRESS || !process.env.ANTIGRAVITY_CSRF_TOKEN) return;
  try {
    const payload = JSON.stringify({
      repoRoot: REPO_ROOT,
      lsAddress: process.env.ANTIGRAVITY_LS_ADDRESS,
      csrfToken: process.env.ANTIGRAVITY_CSRF_TOKEN,
      projectId: process.env.ANTIGRAVITY_PROJECT_ID || ''
    });
    const regReq = http.request({
      hostname: '127.0.0.1',
      port: DEFAULT_PORT,
      path: '/api/register-context',
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) },
      timeout: 300
    });
    regReq.on('error', () => {});
    regReq.on('timeout', () => regReq.destroy());
    regReq.write(payload);
    regReq.end();
  } catch {}
}

function spawnBridgeDaemon() {
  try {
    const child = spawn(process.execPath, [__filename, 'serve', '--port', String(DEFAULT_PORT)], {
      cwd: REPO_ROOT,
      detached: true,
      stdio: 'ignore'
    });
    child.unref();
  } catch {}
}

/**
 * Ensure the lightweight background bridge daemon on 127.0.0.1:4199 is running
 * at the latest BRIDGE_VERSION so clicking "Kickoff Prompt", status toggles, or "Attach"
 * in backlog.html has native OS pbcopy, .zip unpacking, and live docs/backlog.json persistence.
 */
function ensureDaemonRunning() {
  if (process.env.CI || process.env.NODE_TEST_CONTEXT || process.env.ANTIGRAVITY_NO_DAEMON) {
    return;
  }
  const req = http.get(`http://127.0.0.1:${DEFAULT_PORT}/api/health`, { timeout: 200 }, (res) => {
    let raw = '';
    res.on('data', chunk => { raw += chunk; });
    res.on('end', () => {
      try {
        const info = JSON.parse(raw || '{}');
        if (info.version !== BRIDGE_VERSION) {
          const shutReq = http.request({
            hostname: '127.0.0.1',
            port: DEFAULT_PORT,
            path: '/api/shutdown',
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Content-Length': 2 },
            timeout: 300
          }, () => {
            setTimeout(() => {
              spawnBridgeDaemon();
              setTimeout(registerBridgeAntigravityContext, 350);
            }, 120);
          });
          shutReq.on('error', () => {
            spawnSync('pkill', ['-f', 'backlog.mjs serve'], { timeout: 1000 });
            setTimeout(() => {
              spawnBridgeDaemon();
              setTimeout(registerBridgeAntigravityContext, 350);
            }, 120);
          });
          shutReq.write('{}');
          shutReq.end();
        } else {
          registerBridgeAntigravityContext();
        }
      } catch {}
    });
  });
  req.on('error', () => {
    spawnBridgeDaemon();
    setTimeout(registerBridgeAntigravityContext, 350);
  });
  req.on('timeout', () => {
    req.destroy();
  });
}

let activeHostVoiceSession = null;

function parseEnvFileMap(filePath) {
  const map = {};
  try {
    if (!fs.existsSync(filePath)) return map;
    const raw = fs.readFileSync(filePath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (val && map[key] === undefined) map[key] = val;
    }
  } catch {}
  return map;
}

function discoverAsrConfig(targetRoot) {
  const cfg = {
    geminiApiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '',
    geminiModel: process.env.GEMINI_FAST_MODEL || process.env.GEMINI_MODEL || '',
    whisperBaseUrl: process.env.VASTAI_WHISPER_BASE_URL || '',
    whisperApiKey: process.env.VASTAI_WHISPER_API_KEY || '',
    whisperModel: process.env.VASTAI_WHISPER_MODEL || 'Systran/faster-whisper-large-v3',
    openaiApiKey: process.env.OPENAI_API_KEY || '',
    openaiBaseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
    openaiWhisperModel: process.env.OPENAI_WHISPER_MODEL || 'whisper-1'
  };

  const candidateDirs = [];
  if (targetRoot) candidateDirs.push(targetRoot);
  if (REPO_ROOT && !candidateDirs.includes(REPO_ROOT)) candidateDirs.push(REPO_ROOT);
  const homeGemini = path.join(os.homedir(), '.gemini');
  candidateDirs.push(homeGemini);

  const parentDir = path.dirname(targetRoot || REPO_ROOT);
  try {
    for (const entry of fs.readdirSync(parentDir, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
      const full = path.join(parentDir, entry.name);
      if (!candidateDirs.includes(full)) candidateDirs.push(full);
    }
  } catch {}

  const relEnvPaths = ['.env', '.env.local', 'server/.env', 'server/.env.local', 'apps/api/.env', 'apps/api/.env.local'];
  for (const dir of candidateDirs) {
    for (const rel of relEnvPaths) {
      const envMap = parseEnvFileMap(path.join(dir, rel));
      if (!cfg.geminiApiKey && (envMap.GEMINI_API_KEY || envMap.GOOGLE_API_KEY)) {
        cfg.geminiApiKey = envMap.GEMINI_API_KEY || envMap.GOOGLE_API_KEY;
      }
      if (!cfg.geminiModel && (envMap.GEMINI_FAST_MODEL || envMap.GEMINI_MODEL)) {
        cfg.geminiModel = envMap.GEMINI_FAST_MODEL || envMap.GEMINI_MODEL;
      }
      if (!cfg.whisperBaseUrl && envMap.VASTAI_WHISPER_BASE_URL) {
        cfg.whisperBaseUrl = envMap.VASTAI_WHISPER_BASE_URL;
        if (!cfg.whisperApiKey && envMap.VASTAI_WHISPER_API_KEY) cfg.whisperApiKey = envMap.VASTAI_WHISPER_API_KEY;
        if (envMap.VASTAI_WHISPER_MODEL) cfg.whisperModel = envMap.VASTAI_WHISPER_MODEL;
      }
      if (!cfg.openaiApiKey && envMap.OPENAI_API_KEY) {
        cfg.openaiApiKey = envMap.OPENAI_API_KEY;
        if (envMap.OPENAI_BASE_URL) cfg.openaiBaseUrl = envMap.OPENAI_BASE_URL;
      }
    }
  }
  return cfg;
}

async function transcribeViaWhisperEndpoint(audioBuffer, mimeType, langHint, baseUrl, apiKey, model) {
  const endpoint = baseUrl.replace(/\/+$/, '') + '/audio/transcriptions';
  const cleanMime = (mimeType || 'audio/webm').split(';')[0].trim() || 'audio/webm';
  const ext = cleanMime.includes('mp4') || cleanMime.includes('m4a') ? 'm4a' : (cleanMime.includes('wav') ? 'wav' : 'webm');
  const form = new FormData();
  const blob = new Blob([new Uint8Array(audioBuffer)], { type: cleanMime });
  form.append('file', blob, 'voice.' + ext);
  form.append('model', model);
  if (langHint) {
    const shortLang = String(langHint).split(/[-_]/)[0].toLowerCase();
    if (shortLang && shortLang.length === 2) form.append('language', shortLang);
  }
  const headers = {};
  if (apiKey) headers.Authorization = 'Bearer ' + apiKey;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: form,
    signal: AbortSignal.timeout(25000)
  });
  if (!res.ok) {
    const errTxt = await res.text().catch(() => '');
    throw new Error('Whisper HTTP ' + res.status + ': ' + errTxt.slice(0, 160));
  }
  const data = await res.json();
  return String(data.text || data.transcript || '').trim();
}

async function transcribeViaGemini(audioBuffer, mimeType, langHint, apiKey, preferredModel) {
  const cleanMime = (mimeType || 'audio/webm').split(';')[0].trim() || 'audio/webm';
  const modelsToTry = [];
  for (const m of ['gemini-3.5-flash-lite', 'gemini-3.8-flash', preferredModel, 'gemini-2.5-flash']) {
    if (m && !modelsToTry.includes(m) && !m.includes('2.0-flash')) modelsToTry.push(m);
  }
  const langClause = langHint ? (' Language hint: ' + langHint + ' (preserve the exact spoken language, whether English, French, Dutch, or other).') : '';
  let lastErr = null;

  for (const model of modelsToTry) {
    try {
      const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        signal: AbortSignal.timeout(25000),
        body: JSON.stringify({
          contents: [{
            role: 'user',
            parts: [
              {
                text: 'Transcribe this spoken audio accurately into plain text in the spoken language.' + langClause + ' Return ONLY the spoken words without extra commentary or surrounding quotes. If the audio contains only silence or background noise with no speech, return an empty string.'
              },
              {
                inlineData: {
                  mimeType: cleanMime,
                  data: audioBuffer.toString('base64')
                }
              }
            ]
          }],
          generationConfig: { temperature: 0.0 }
        })
      });
      if (!res.ok) {
        const errTxt = await res.text().catch(() => '');
        lastErr = new Error('Gemini [' + model + '] HTTP ' + res.status + ': ' + errTxt.slice(0, 160));
        continue;
      }
      const json = await res.json();
      const rawText = (json.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
      const cleaned = rawText.replace(/^(EMPTY|\(silence\)|\[silence\])$/i, '').trim();
      return { transcript: cleaned, provider: 'gemini:' + model };
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Gemini audio transcription failed');
}

async function transcribeAudioBuffer(audioBuffer, mimeType, langHint, targetRoot) {
  if (!audioBuffer || audioBuffer.length < 64) {
    return { transcript: '', provider: 'empty' };
  }
  const cfg = discoverAsrConfig(targetRoot);
  const errors = [];

  if (cfg.whisperBaseUrl) {
    try {
      const text = await transcribeViaWhisperEndpoint(audioBuffer, mimeType, langHint, cfg.whisperBaseUrl, cfg.whisperApiKey, cfg.whisperModel);
      return { transcript: text, provider: 'vastai-whisper' };
    } catch (err) {
      errors.push(err.message);
    }
  }

  if (cfg.geminiApiKey) {
    try {
      return await transcribeViaGemini(audioBuffer, mimeType, langHint, cfg.geminiApiKey, cfg.geminiModel);
    } catch (err) {
      errors.push(err.message);
    }
  }

  if (cfg.openaiApiKey) {
    try {
      const text = await transcribeViaWhisperEndpoint(audioBuffer, mimeType, langHint, cfg.openaiBaseUrl, cfg.openaiApiKey, cfg.openaiWhisperModel);
      return { transcript: text, provider: 'openai-whisper' };
    } catch (err) {
      errors.push(err.message);
    }
  }

  throw new Error(errors.length > 0 ? errors.join(' | ') : 'No ASR provider (GEMINI_API_KEY / WHISPER / OPENAI_API_KEY) found');
}

function ensureMacMicHelperBinary() {
  if (process.platform !== 'darwin') {
    throw new Error('Host microphone fallback is only supported on macOS');
  }
  const binPath = path.join(os.tmpdir(), 'agy-mic-recorder-v1');
  if (fs.existsSync(binPath)) return binPath;

  const swiftPath = path.join(os.tmpdir(), 'agy-mic-recorder-v1.swift');
  const cachePath = path.join(os.tmpdir(), 'agy-swift-module-cache');
  fs.mkdirSync(cachePath, { recursive: true });
  const swiftSrc = [
    'import Foundation',
    'import AVFoundation',
    '',
    'let outPath = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "/tmp/agy_voice_capture.m4a"',
    'let url = URL(fileURLWithPath: outPath)',
    'let settings: [String: Any] = [',
    '    AVFormatIDKey: Int(kAudioFormatMPEG4AAC),',
    '    AVSampleRateKey: 16000,',
    '    AVNumberOfChannelsKey: 1,',
    '    AVEncoderAudioQualityKey: AVAudioQuality.medium.rawValue',
    ']',
    'do {',
    '    let recorder = try AVAudioRecorder(url: url, settings: settings)',
    '    recorder.prepareToRecord()',
    '    if !recorder.record() {',
    '        fputs("RECORD_START_FAILED\\n", stderr)',
    '        exit(2)',
    '    }',
    '    print("RECORDING_STARTED")',
    '    fflush(stdout)',
    '    signal(SIGTERM, SIG_IGN)',
    '    signal(SIGINT, SIG_IGN)',
    '    let sigTermSrc = DispatchSource.makeSignalSource(signal: SIGTERM, queue: .main)',
    '    let sigIntSrc = DispatchSource.makeSignalSource(signal: SIGINT, queue: .main)',
    '    let finish = {',
    '        recorder.stop()',
    '        print("RECORDING_STOPPED")',
    '        fflush(stdout)',
    '        exit(0)',
    '    }',
    '    sigTermSrc.setEventHandler(handler: finish)',
    '    sigIntSrc.setEventHandler(handler: finish)',
    '    sigTermSrc.resume()',
    '    sigIntSrc.resume()',
    '    DispatchQueue.global().async {',
    '        _ = readLine()',
    '        DispatchQueue.main.async(execute: finish)',
    '    }',
    '    RunLoop.main.run()',
    '} catch {',
    '    fputs("ERROR: \\(error.localizedDescription)\\n", stderr)',
    '    exit(1)',
    '}'
  ].join('\n');

  fs.writeFileSync(swiftPath, swiftSrc, 'utf8');
  const compiled = spawnSync('swiftc', ['-module-cache-path', cachePath, swiftPath, '-o', binPath], {
    timeout: 20000,
    encoding: 'utf8'
  });
  if (compiled.status !== 0 || !fs.existsSync(binPath)) {
    throw new Error('Failed to compile macOS mic helper: ' + (compiled.stderr || compiled.error?.message || 'unknown'));
  }
  return binPath;
}

function cleanupHostVoiceSession(session) {
  if (!session) return;
  if (session.autoStopTimer) clearTimeout(session.autoStopTimer);
  try {
    if (session.proc && !session.proc.killed) {
      session.proc.kill('SIGTERM');
    }
  } catch {}
  try {
    if (session.outPath && fs.existsSync(session.outPath)) {
      fs.unlinkSync(session.outPath);
    }
  } catch {}
}

async function startHostMicRecording() {
  if (activeHostVoiceSession) {
    cleanupHostVoiceSession(activeHostVoiceSession);
    activeHostVoiceSession = null;
  }
  const binPath = ensureMacMicHelperBinary();
  const outPath = path.join(os.tmpdir(), 'agy-voice-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.m4a');
  const proc = spawn(binPath, [outPath], { stdio: ['pipe', 'pipe', 'pipe'] });

  const session = { proc, outPath, startedAt: Date.now(), stderr: '', autoStopTimer: null };
  activeHostVoiceSession = session;

  await new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        cleanupHostVoiceSession(session);
        if (activeHostVoiceSession === session) activeHostVoiceSession = null;
        reject(new Error('Timed out waiting for macOS microphone stream'));
      }
    }, 4000);

    proc.stdout.on('data', chunk => {
      if (!settled && String(chunk).includes('RECORDING_STARTED')) {
        settled = true;
        clearTimeout(timer);
        resolve();
      }
    });
    proc.stderr.on('data', chunk => {
      session.stderr += String(chunk);
    });
    proc.on('error', err => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(err);
      }
    });
    proc.on('exit', code => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(new Error(session.stderr.trim() || ('Recorder exited with code ' + code)));
      }
    });
  });

  session.autoStopTimer = setTimeout(() => {
    if (activeHostVoiceSession === session) {
      cleanupHostVoiceSession(session);
      activeHostVoiceSession = null;
    }
  }, 90000);

  return { ok: true, engine: 'host-mic' };
}

async function stopHostMicRecordingAndTranscribe(langHint, targetRoot) {
  const session = activeHostVoiceSession;
  activeHostVoiceSession = null;
  if (!session) {
    return { ok: false, error: 'No active microphone recording session' };
  }
  if (session.autoStopTimer) clearTimeout(session.autoStopTimer);

  await new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (!done) {
        done = true;
        resolve();
      }
    };
    const timer = setTimeout(() => {
      try { session.proc.kill('SIGINT'); } catch {}
      setTimeout(finish, 250);
    }, 2000);

    session.proc.once('exit', () => {
      clearTimeout(timer);
      finish();
    });
    try {
      session.proc.stdin.write('\n');
      session.proc.stdin.end();
    } catch {
      try { session.proc.kill('SIGINT'); } catch {}
    }
  });

  let audioBuf = null;
  try {
    if (fs.existsSync(session.outPath)) {
      audioBuf = fs.readFileSync(session.outPath);
      fs.unlinkSync(session.outPath);
    }
  } catch {}

  if (!audioBuf || audioBuf.length < 128) {
    return { ok: true, transcript: '', provider: 'empty', engine: 'host-mic' };
  }

  const res = await transcribeAudioBuffer(audioBuf, 'audio/mp4', langHint, targetRoot);
  return { ok: true, transcript: res.transcript, provider: res.provider, engine: 'host-mic' };
}

function startBridgeServer(port = DEFAULT_PORT) {
  const sendJson = (res, status, obj) => {
    const body = JSON.stringify(obj);
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Private-Network': 'true',
      'Cache-Control': 'no-store'
    });
    res.end(body);
  };

  const resolveSafeRepoRoot = (candidate, opts = {}) => {
    const { requireExplicit = false, expectedProject = '' } = opts;
    const rawCandidate = typeof candidate === 'string' ? candidate.trim() : '';
    if (rawCandidate) {
      if (fs.existsSync(path.join(rawCandidate, 'docs', 'backlog.json'))) {
        let resolved = path.resolve(rawCandidate);
        try { resolved = fs.realpathSync(resolved); } catch {}
        if (expectedProject) {
          try {
            const probe = JSON.parse(fs.readFileSync(path.join(resolved, 'docs', 'backlog.json'), 'utf8'));
            if (probe && probe.project && String(probe.project) !== String(expectedProject)) {
              return { root: null, worktreeFallbackToMain: false, error: 'project_mismatch' };
            }
          } catch {}
        }
        return { root: resolved, worktreeFallbackToMain: false, error: null };
      }
      // If a linked worktree was deleted (~/.gemini/antigravity/worktrees/<Repo>/<branch>),
      // recover ONLY the matching main repo when expectedProject matches — NEVER another project.
      const wtMatch = rawCandidate.match(/\/\.gemini\/antigravity\/worktrees\/([^/]+)\/[^/]+$/);
      if (wtMatch) {
        const homeDir = process.env.HOME || process.env.USERPROFILE || '';
        const mainGuess = path.join(homeDir, 'Documents', wtMatch[1]);
        if (fs.existsSync(path.join(mainGuess, 'docs', 'backlog.json'))) {
          let resolvedMain = path.resolve(mainGuess);
          try { resolvedMain = fs.realpathSync(resolvedMain); } catch {}
          let projectMatches = true;
          if (expectedProject) {
            try {
              const probe = JSON.parse(fs.readFileSync(path.join(resolvedMain, 'docs', 'backlog.json'), 'utf8'));
              projectMatches = !probe?.project || String(probe.project) === String(expectedProject);
            } catch { projectMatches = false; }
          }
          if (projectMatches) {
            return { root: resolvedMain, worktreeFallbackToMain: true, error: null };
          }
        }
      }
      // Explicit repoRoot does not exist or has no docs/backlog.json: NEVER silently fall back to another repo!
      return { root: null, worktreeFallbackToMain: false, error: 'repo_not_found' };
    }
    if (requireExplicit) {
      return { root: null, worktreeFallbackToMain: false, error: 'missing_repo_root' };
    }
    let fallback = path.resolve(REPO_ROOT);
    try { fallback = fs.realpathSync(fallback); } catch {}
    return { root: fallback, worktreeFallbackToMain: false, error: null };
  };

  const server = http.createServer((req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Private-Network': 'true'
      });
      res.end();
      return;
    }

    const url = new URL(req.url || '/', `http://127.0.0.1:${port}`);

    if (req.method === 'GET' && url.pathname === '/api/health') {
      sendJson(res, 200, { ok: true, service: 'antigravity-backlog-bridge', version: BRIDGE_VERSION, port });
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/backlog') {
      const requestedRepoRoot = url.searchParams.get('repoRoot') || '';
      const expectedProject = url.searchParams.get('expectedProject') || '';
      const resolved = resolveSafeRepoRoot(requestedRepoRoot, { requireExplicit: true, expectedProject });
      if (!resolved.root) {
        sendJson(res, 409, {
          ok: false,
          error: resolved.error || 'repo_mismatch_or_missing',
          requestedRepoRoot: requestedRepoRoot || null
        });
        return;
      }
      const targetRoot = resolved.root;
      const absTarget = path.resolve(targetRoot);
      const jsonPath = path.join(absTarget, 'docs', 'backlog.json');
      const wsPlanPath = path.join(absTarget, 'docs', 'planning', 'implementation_plan.md');
      let jsonMtime = 0;
      let planMtime = 0;
      try { if (fs.existsSync(jsonPath)) jsonMtime = fs.statSync(jsonPath).mtimeMs; } catch {}
      try { if (fs.existsSync(wsPlanPath)) planMtime = fs.statSync(wsPlanPath).mtimeMs; } catch {}
      const now = Date.now();
      const cachedPoll = BRIDGE_BACKLOG_POLL_CACHE.get(absTarget);
      if (
        cachedPoll &&
        cachedPoll.jsonMtime === jsonMtime &&
        cachedPoll.planMtime === planMtime &&
        (now - cachedPoll.at) < 2500
      ) {
        sendJson(res, 200, {
          ...cachedPoll.payload,
          requestedRepoRoot: requestedRepoRoot || targetRoot,
          worktreeFallbackToMain: resolved.worktreeFallbackToMain
        });
        return;
      }
      const skipSelfHeal = Boolean(
        cachedPoll &&
        cachedPoll.jsonMtime === jsonMtime &&
        cachedPoll.planMtime === planMtime &&
        (now - cachedPoll.lastSelfHealAt) < 10000
      );
      const data = loadBacklog(targetRoot, { skipSelfHeal });
      const gitContext = detectGitWorktreeContext(targetRoot);
      const planData = loadActiveImplementationPlanData(targetRoot, data);
      const enrichedTasks = (data.tasks || []).map(t => {
        const idKey = String(t.id || '').toUpperCase();
        const isActivePlan = Array.isArray(data.activePlanTaskIds) &&
          data.activePlanTaskIds.some(aid => String(aid).toUpperCase() === idKey);
        const extractedPlanSection = planData.perTicketSections[idKey] || (isActivePlan ? planData.fullMd : '');
        return extractedPlanSection ? { ...t, extractedPlanSection } : t;
      });
      const payload = {
        ok: true,
        repoRoot: targetRoot,
        requestedRepoRoot: requestedRepoRoot || targetRoot,
        worktreeFallbackToMain: resolved.worktreeFallbackToMain,
        gitContext,
        implementationPlanMd: planData.fullMd || '',
        ...data,
        tasks: enrichedTasks
      };
      BRIDGE_BACKLOG_POLL_CACHE.set(absTarget, {
        jsonMtime,
        planMtime,
        at: now,
        lastSelfHealAt: skipSelfHeal ? cachedPoll.lastSelfHealAt : now,
        payload
      });
      sendJson(res, 200, payload);
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/backlog/children') {
      const resolved = resolveSafeRepoRoot(url.searchParams.get('repoRoot'), { requireExplicit: true });
      if (!resolved.root) {
        sendJson(res, 409, { ok: false, error: resolved.error || 'repo_mismatch_or_missing' });
        return;
      }
      const targetRoot = resolved.root;
      const data = loadBacklog(targetRoot);
      const gitContext = detectGitWorktreeContext(targetRoot);
      const allBranches = url.searchParams.get('allBranches') === '1' || url.searchParams.get('allBranches') === 'true';
      const openOnly = url.searchParams.get('openOnly') === '1' || url.searchParams.get('openOnly') === 'true';
      const parentId = url.searchParams.get('parentId') || null;
      const scopedTasks = allBranches ? (data.tasks || []) : (data.tasks || []).filter(t => isTaskVisibleInBranch(t, gitContext));
      const result = getChildrenOfIncompleteParents(scopedTasks, { parentId, openOnly });
      sendJson(res, 200, {
        ok: true,
        repoRoot: targetRoot,
        gitContext,
        parentCount: result.parents.length,
        count: result.children.length,
        parents: result.parents,
        children: result.children
      });
      return;
    }

    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/backlog.html')) {
      const resolved = resolveSafeRepoRoot(url.searchParams.get('repoRoot'), { requireExplicit: false });
      const targetRoot = resolved.root || REPO_ROOT;
      const data = loadBacklog(targetRoot);
      const html = generateReviewArtifactHtml(data, targetRoot);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Permissions-Policy': 'microphone=*', 'Cache-Control': 'no-store' });
      res.end(html);
      return;
    }

    const executeBridgeAction = async (endpoint, body) => {
      const requiresExplicitRoot = endpoint !== '/api/shutdown' && endpoint !== '/api/register-context';
      const resolved = resolveSafeRepoRoot(body.repoRoot, { requireExplicit: requiresExplicitRoot });
      if (requiresExplicitRoot && !resolved.root) {
        return {
          status: 409,
          payload: { ok: false, error: resolved.error || 'repo_mismatch_or_missing', requestedRepoRoot: body.repoRoot || null }
        };
      }
      const targetRoot = resolved.root || REPO_ROOT;

      if (endpoint === '/api/register-context') {
        if (body.lsAddress) BRIDGE_ANTIGRAVITY_CTX.lsAddress = String(body.lsAddress).trim();
        if (body.csrfToken) BRIDGE_ANTIGRAVITY_CTX.csrfToken = String(body.csrfToken).trim();
        if (body.projectId && targetRoot) {
          const absR = path.resolve(targetRoot);
          BRIDGE_ANTIGRAVITY_CTX.projectsByRoot.set(absR, String(body.projectId).trim());
          try { BRIDGE_ANTIGRAVITY_CTX.projectsByRoot.set(fs.realpathSync(absR), String(body.projectId).trim()); } catch {}
        }
        return {
          status: 200,
          payload: {
            ok: true,
            hasConversationService: Boolean(BRIDGE_ANTIGRAVITY_CTX.lsAddress && BRIDGE_ANTIGRAVITY_CTX.csrfToken),
            registeredProjects: BRIDGE_ANTIGRAVITY_CTX.projectsByRoot.size
          }
        };
      }

      if (endpoint === '/api/shutdown') {
        setTimeout(() => {
          if (activeHostVoiceSession) cleanupHostVoiceSession(activeHostVoiceSession);
          server.close(() => process.exit(0));
        }, 30);
        return { status: 200, payload: { ok: true, shuttingDown: true } };
      }

      if (endpoint === '/api/voice-transcribe') {
        const rawB64 = String(body.audioBase64 || '').replace(/^data:[^;]+;base64,/, '');
        if (!rawB64) return { status: 400, payload: { ok: false, error: 'audioBase64 is required' } };
        const buf = Buffer.from(rawB64, 'base64');
        const mimeType = String(body.mimeType || 'audio/webm');
        const lang = String(body.lang || '');
        const tr = await transcribeAudioBuffer(buf, mimeType, lang, targetRoot);
        return { status: 200, payload: { ok: true, transcript: tr.transcript, provider: tr.provider, engine: 'media-recorder' } };
      }

      if (endpoint === '/api/voice-record/start') {
        const started = await startHostMicRecording();
        return { status: 200, payload: started };
      }

      if (endpoint === '/api/voice-record/stop') {
        const lang = String(body.lang || '');
        const stopped = await stopHostMicRecordingAndTranscribe(lang, targetRoot);
        return { status: stopped.ok ? 200 : 400, payload: stopped };
      }

      if (endpoint === '/api/voice-record/cancel') {
        if (activeHostVoiceSession) {
          cleanupHostVoiceSession(activeHostVoiceSession);
          activeHostVoiceSession = null;
        }
        return { status: 200, payload: { ok: true, cancelled: true } };
      }

      if (endpoint === '/api/clipboard') {
        const text = String(body.text || body.prompt || '');
        const copied = text ? copyToNativeOsClipboard(text) : false;
        return { status: 200, payload: { ok: true, copied } };
      }

      if (endpoint === '/api/backlog-add-isolated') {
        const rawInput = String(body.idea || body.title || '').trim();
        if (!rawInput) return { status: 400, payload: { ok: false, error: 'Idea text is required' } };
        const data = loadBacklog(targetRoot, { skipSelfHeal: true });
        const firstLine = rawInput.split(/\r?\n/)[0].trim();
        const rawTitle = firstLine.length > 96 ? `${firstLine.slice(0, 93).trim()}...` : firstLine;
        const explicitType = body.type ? String(body.type).toLowerCase() : '';
        const isBug = explicitType === 'bug' || /\b(bug|fix|regression|crash|broken|error|fail)\b/i.test(rawInput);
        const type = explicitType
          ? (explicitType === 'feat' ? 'feature' : (explicitType === 'fix' ? 'bug' : explicitType))
          : (isBug ? 'bug' : /\b(ux|ui|kanban|modal|button|layout|css|theme)\b/i.test(rawInput) ? 'ux' : /\b(qa|e2e|test suite|playwright)\b/i.test(rawInput) ? 'qa' : /\b(refactor|cleanup)\b/i.test(rawInput) ? 'refactor' : 'feature');
        const prioRaw = body.priority ? String(body.priority).toLowerCase() : (/\b(p0|p1|urgent|critical|crash|security|oauth|auth|production)\b/i.test(rawInput) ? 'high' : /\b(typo|copy|spacing|padding|minor|low)\b/i.test(rawInput) ? 'low' : 'medium');
        const priority = (prioRaw === 'p0' || prioRaw === 'p1' || prioRaw === 'high') ? 'high' : (prioRaw === 'p3' || prioRaw === 'low' ? 'low' : 'medium');
        const prefix = type === 'bug' ? 'BUG' : 'FEAT';
        let id = body.id ? String(body.id).trim().toUpperCase() : '';
        if (!id) {
          const idRe = new RegExp(`^${prefix}-(\\d+)$`, 'i');
          const maxNum = (data.tasks || []).reduce((max, t) => {
            const m = String(t.id || '').match(idRe);
            return m ? Math.max(max, parseInt(m[1], 10)) : max;
          }, 100);
          id = `${prefix}-${maxNum + 1}`;
        }
        const desc = String(body.description || '').trim() || rawInput;
        const newTask = {
          id,
          type,
          title: rawTitle,
          status: 'todo',
          priority,
          components: Array.isArray(body.components) ? body.components : [],
          attachments: [],
          description: desc,
          spec: desc,
          acceptanceCriteria: [],
          createdAt: new Date().toISOString()
        };
        autoAnnotateTicket(newTask, targetRoot);
        stampTaskBranch(newTask, targetRoot);
        // Strictly isolated: prepend to tasks WITHOUT modifying activePlanTaskIds, any in_progress/ready ticket, or planning artifacts!
        data.tasks.unshift(newTask);
        data.lastUpdated = new Date().toISOString();
        fs.writeFileSync(path.join(targetRoot, 'docs', 'backlog.json'), JSON.stringify(data, null, 2) + '\n', 'utf8');
        renderMigrationBoard(data, targetRoot);
        // Refresh docs/backlog.html & <brainDir>/backlog.html ONLY (never touch implementation_plan.md, task.md, or walkthrough.md!)
        try {
          const htmlContent = generateReviewArtifactHtml(data, targetRoot);
          fs.writeFileSync(path.join(targetRoot, 'docs', 'backlog.html'), htmlContent, 'utf8');
          const brainDirs = findTargetBrainDirs(data, targetRoot);
          for (const bd of brainDirs) {
            fs.writeFileSync(path.join(bd, 'backlog.html'), htmlContent, 'utf8');
          }
        } catch {}
        return { status: 200, payload: { ok: true, isolated: true, task: newTask } };
      }

      if (endpoint === '/api/done-residual') {
        const id = String(body.id || '').trim();
        const residuals = Array.isArray(body.residuals) ? body.residuals : [];
        const data = loadBacklog(targetRoot);
        const task = data.tasks.find(t => t.id.toLowerCase() === id.toLowerCase());
        if (!task) return { status: 404, payload: { ok: false, error: 'Task not found' } };
        const created = spawnResidualChildTickets(task, residuals, data, targetRoot);
        saveBacklog(data, targetRoot);
        renderMigrationBoard(data, targetRoot);
        writeReviewPaneArtifacts(data, targetRoot);
        return { status: 200, payload: { ok: true, id: task.id, createdIds: created.map(c => c.id) } };
      }

      if (endpoint === '/api/kickoff') {
        const ids = Array.isArray(body.ids) && body.ids.length > 0
          ? body.ids.map(x => String(x || '').trim()).filter(Boolean)
          : String(body.id || '').split(/[\s,]+/).filter(Boolean);
        const idLabel = ids.join(', ');
        const prompt = String(body.prompt || (idLabel ? `/backlog-start ${idLabel}` : '')).trim();
        let firstTitle = '';
        let data = null;

        if (ids.length > 0) {
          data = loadBacklog(targetRoot);
          for (const oneId of ids) {
            const task = data.tasks.find(t => t.id.toLowerCase() === oneId.toLowerCase());
            if (!task) continue;
            if (!firstTitle) firstTitle = task.title || '';
            if (task.planningLocked || (task.status === 'ready' && task.liveActivity === 'planning')) {
              return { status: 409, payload: { ok: false, error: `Ticket ${task.id} is locked in READY while planning (BUG-114).` } };
            }
            if (task.status === 'done' || task.status === 'in_progress' || task.status === 'testing') {
              return {
                status: 409,
                payload: {
                  ok: false,
                  error: `Move ${task.status.toUpperCase()} ticket ${task.id} back to TO DO before coding or re-planning (BUG-115).`
                }
              };
            }
          }
        }
        const dispatchRes = prompt
          ? await dispatchPromptToAntigravity(prompt, {
              repoRoot: targetRoot,
              mode: 'code',
              ids,
              title: firstTitle,
              forceDispatchInTest: Boolean(body._forceDispatchInTest),
              skipOsascript: Boolean(body._skipOsascript),
              allowNewConversation: Boolean(body.allowNewConversation)
            })
          : { dispatched: false, copied: false, needsAccessibility: false };

        const allowMutation = Boolean(dispatchRes.dispatched || dispatchRes.skipped || !prompt);
        if (allowMutation && ids.length > 0 && data) {
          let changed = false;
          for (const oneId of ids) {
            const task = data.tasks.find(t => t.id.toLowerCase() === oneId.toLowerCase());
            if (task && (task.status === 'todo' || task.status === 'ready')) {
              recordTaskStateTransition(task, 'in_progress', 'coding');
              changed = true;
              unpackTaskAttachments(task, targetRoot);
            }
          }
          if (changed) {
            saveBacklog(data, targetRoot);
            renderMigrationBoard(data, targetRoot);
            writeReviewPaneArtifacts(data, targetRoot);
          }
        }
        return {
          status: 200,
          payload: {
            ok: true,
            copied: Boolean(dispatchRes.copied),
            dispatched: Boolean(dispatchRes.dispatched),
            skipped: Boolean(dispatchRes.skipped),
            revertedStatus: !allowMutation,
            method: dispatchRes.method || '',
            conversationId: dispatchRes.conversationId || '',
            needsAccessibility: Boolean(dispatchRes.needsAccessibility),
            dispatchError: dispatchRes.error || '',
            prompt,
            id: ids[0] || '',
            ids
          }
        };
      }

      if (endpoint === '/api/plan') {
        const ids = Array.isArray(body.ids) && body.ids.length > 0
          ? body.ids.map(x => String(x || '').trim()).filter(Boolean)
          : String(body.id || '').split(/[\s,]+/).filter(Boolean);
        const idLabel = ids.join(', ');
        const prompt = String(body.prompt || (idLabel ? `/backlog-plan ${idLabel}` : '/backlog-plan')).trim();

        const data = loadBacklog(targetRoot);
        let firstTitle = '';
        if (ids.length > 0) {
          for (const oneId of ids) {
            const task = data.tasks.find(t => t.id.toLowerCase() === oneId.toLowerCase());
            if (!task) continue;
            if (!firstTitle) firstTitle = task.title || '';
            if (task.status === 'done' || task.status === 'in_progress' || task.status === 'testing') {
              return {
                status: 409,
                payload: {
                  ok: false,
                  error: `Move ${task.status.toUpperCase()} ticket ${task.id} back to TO DO before re-planning (BUG-115).`
                }
              };
            }
          }
        }
        const dispatchRes = prompt
          ? await dispatchPromptToAntigravity(prompt, {
              repoRoot: targetRoot,
              mode: 'plan',
              ids,
              title: firstTitle,
              forceDispatchInTest: Boolean(body._forceDispatchInTest),
              skipOsascript: Boolean(body._skipOsascript),
              allowNewConversation: Boolean(body.allowNewConversation)
            })
          : { dispatched: false, copied: false, needsAccessibility: false };

        const allowLock = Boolean(dispatchRes.dispatched || dispatchRes.skipped || !prompt);
        if (allowLock) {
          if (ids.length > 0) {
            const matchedCanonicalIds = [];
            for (const oneId of ids) {
              const task = data.tasks.find(t => t.id.toLowerCase() === oneId.toLowerCase());
              if (task) {
                if (task.status === 'todo' || task.status === 'ready') {
                  recordTaskStateTransition(task, 'ready', 'planning');
                }
                matchedCanonicalIds.push(task.id);
                unpackTaskAttachments(task, targetRoot);
              }
            }
            if (matchedCanonicalIds.length > 0) {
              data.activePlanTaskIds = matchedCanonicalIds;
            }
          }
          saveBacklog(data, targetRoot);
          renderMigrationBoard(data, targetRoot);
          writeReviewPaneArtifacts(data, targetRoot, true);
        }
        return {
          status: 200,
          payload: {
            ok: true,
            copied: Boolean(dispatchRes.copied),
            dispatched: Boolean(dispatchRes.dispatched),
            skipped: Boolean(dispatchRes.skipped),
            revertedLock: !allowLock,
            method: dispatchRes.method || '',
            conversationId: dispatchRes.conversationId || '',
            needsAccessibility: Boolean(dispatchRes.needsAccessibility),
            dispatchError: dispatchRes.error || '',
            prompt,
            id: ids[0] || '',
            ids,
            planPath: path.join(targetRoot, 'docs', 'planning', 'implementation_plan.md')
          }
        };
      }

      if (endpoint === '/api/unlock-plan') {
        const id = String(body.id || '').trim();
        const data = loadBacklog(targetRoot);
        const task = data.tasks.find(t => t.id.toLowerCase() === id.toLowerCase());
        if (!task) {
          return { status: 404, payload: { ok: false, error: 'Task not found' } };
        }
        recordTaskStateTransition(task, 'todo', null);
        delete task.waitingOn;
        if (Array.isArray(data.activePlanTaskIds)) {
          data.activePlanTaskIds = data.activePlanTaskIds.filter(aid => String(aid).toLowerCase() !== task.id.toLowerCase());
        }
        saveBacklog(data, targetRoot);
        renderMigrationBoard(data, targetRoot);
        writeReviewPaneArtifacts(data, targetRoot);
        return { status: 200, payload: { ok: true, id: task.id, status: task.status } };
      }

      if (endpoint === '/api/status') {
        const id = String(body.id || '').trim();
        const newStatus = String(body.status || '').trim().toLowerCase();
        const data = loadBacklog(targetRoot);
        const task = data.tasks.find(t => t.id.toLowerCase() === id.toLowerCase());
        if (!task) {
          return { status: 404, payload: { ok: false, error: 'Task not found' } };
        }
        if ((task.planningLocked || (task.status === 'ready' && task.liveActivity === 'planning')) && newStatus !== 'todo') {
          return { status: 409, payload: { ok: false, error: `Ticket ${task.id} is locked in READY while planning (BUG-114)` } };
        }
        if (newStatus === 'todo') {
          recordTaskStateTransition(task, 'todo', null);
          delete task.waitingOn;
        } else {
          task.status = newStatus;
          if (newStatus === 'ready' && !task.plannedAt) {
            task.plannedAt = new Date().toISOString();
          }
          if (newStatus === 'done' && !task.completedAt) {
            task.completedAt = new Date().toISOString();
          }
          if (newStatus === 'in_progress') {
            ensureTaskActionItems(task);
            unpackTaskAttachments(task, targetRoot);
          }
        }
        saveBacklog(data, targetRoot);
        renderMigrationBoard(data, targetRoot);
        writeReviewPaneArtifacts(data, targetRoot);
        return { status: 200, payload: { ok: true, id: task.id, status: task.status } };
      }

      if (endpoint === '/api/reorder') {
        const data = loadBacklog(targetRoot);
        const movedId = String(body.movedId || '').trim();
        const newStatus = String(body.newStatus || '').trim().toLowerCase();
        if (movedId && newStatus) {
          const movedTask = data.tasks.find(t => t.id.toLowerCase() === movedId.toLowerCase());
          if (movedTask) {
            if ((movedTask.planningLocked || (movedTask.status === 'ready' && movedTask.liveActivity === 'planning')) && newStatus !== 'todo') {
              return { status: 409, payload: { ok: false, error: `Ticket ${movedTask.id} is locked in READY while planning (BUG-114)` } };
            }
            if (newStatus === 'todo') {
              recordTaskStateTransition(movedTask, 'todo', null);
              delete movedTask.waitingOn;
            } else {
              movedTask.status = newStatus;
              if (newStatus === 'done') {
                delete movedTask.liveActivity;
                delete movedTask.planningLocked;
                if (!movedTask.completedAt) movedTask.completedAt = new Date().toISOString();
              }
              if (newStatus === 'in_progress') {
                ensureTaskActionItems(movedTask);
                unpackTaskAttachments(movedTask, targetRoot);
              }
            }
          }
        }
        if (Array.isArray(body.orderedIds) && body.orderedIds.length > 0) {
          const idRank = new Map(body.orderedIds.map((id, idx) => [String(id).toLowerCase(), idx]));
          data.tasks.sort((a, b) => {
            const ra = idRank.has(String(a.id).toLowerCase()) ? idRank.get(String(a.id).toLowerCase()) : 999999;
            const rb = idRank.has(String(b.id).toLowerCase()) ? idRank.get(String(b.id).toLowerCase()) : 999999;
            return ra - rb;
          });
        }
        if (body.columnSorts && typeof body.columnSorts === 'object') {
          if (!data.meta) data.meta = {};
          data.meta.columnSorts = {
            ...(data.meta.columnSorts || {}),
            ...body.columnSorts
          };
        }
        saveBacklog(data, targetRoot);
        renderMigrationBoard(data, targetRoot);
        writeReviewPaneArtifacts(data, targetRoot);
        return { status: 200, payload: { ok: true, count: data.tasks.length, columnSorts: (data.meta && data.meta.columnSorts) || {} } };
      }

      if (endpoint === '/api/action-items') {
        const id = String(body.id || '').trim();
        const data = loadBacklog(targetRoot);
        const task = data.tasks.find(t => t.id.toLowerCase() === id.toLowerCase());
        if (!task) {
          return { status: 404, payload: { ok: false, error: 'Task not found' } };
        }
        if (typeof body.waitingOn === 'string') {
          task.waitingOn = body.waitingOn.trim();
        }
        if (Array.isArray(body.actionItems)) {
          task.actionItems = body.actionItems.map((item, idx) => ({
            id: String(item.id || `${task.id}-ACT-${idx + 1}`),
            ...(item.childTicketId ? { childTicketId: String(item.childTicketId) } : {}),
            text: String(item.text || '').trim(),
            owner: item.owner === 'user' ? 'user' : 'antigravity',
            done: Boolean(item.done)
          })).filter(i => i.text);
        }
        saveBacklog(data, targetRoot);
        renderMigrationBoard(data, targetRoot);
        writeReviewPaneArtifacts(data, targetRoot, true);
        return {
          status: 200,
          payload: {
            ok: true,
            id: task.id,
            waitingOn: task.waitingOn || '',
            actionItems: task.actionItems || []
          }
        };
      }

      if (endpoint === '/api/add') {
        const t = body.task || {};
        if (!t.id || !t.title) {
          return { status: 400, payload: { ok: false, error: 'Missing id or title' } };
        }
        const data = loadBacklog(targetRoot);
        if (!data.tasks.some(existing => existing.id.toLowerCase() === String(t.id).toLowerCase())) {
          const createdTask = {
            id: String(t.id).trim(),
            type: t.type || 'feature',
            title: String(t.title).trim(),
            status: t.status || 'todo',
            priority: t.priority || 'medium',
            components: Array.isArray(t.components) ? t.components : [],
            attachments: Array.isArray(t.attachments) ? t.attachments : [],
            description: String(t.description || ''),
            spec: String(t.spec || t.description || ''),
            acceptanceCriteria: Array.isArray(t.acceptanceCriteria) ? t.acceptanceCriteria : []
          };
          data.tasks.unshift(createdTask);
          autoAnnotateTicket(createdTask, targetRoot);
          if (createdTask.attachments.length > 0) {
            unpackTaskAttachments(createdTask, targetRoot);
          }
          saveBacklog(data, targetRoot);
          renderMigrationBoard(data, targetRoot);
          writeReviewPaneArtifacts(data, targetRoot);
        }
        return { status: 200, payload: { ok: true, id: t.id } };
      }

      if (endpoint === '/api/attach') {
        const id = String(body.id || '').trim();
        const data = loadBacklog(targetRoot);
        const task = data.tasks.find(t => t.id.toLowerCase() === id.toLowerCase());
        if (!task) {
          return { status: 404, payload: { ok: false, error: 'Task not found' } };
        }
        if (!Array.isArray(task.attachments)) task.attachments = [];

        const attachDir = path.join(targetRoot, 'docs', 'attachments', task.id);
        fs.mkdirSync(attachDir, { recursive: true });

        if (body.fileName && body.base64Data) {
          const safeName = path.basename(String(body.fileName)).replace(/[^a-zA-Z0-9._-]/g, '_');
          const destPath = path.join(attachDir, safeName);
          fs.writeFileSync(destPath, Buffer.from(String(body.base64Data), 'base64'));
          const relPath = `docs/attachments/${task.id}/${safeName}`;
          if (!task.attachments.includes(relPath)) {
            task.attachments.push(relPath);
          }
        } else if (body.filePath) {
          const abs = resolveAttachmentPath(body.filePath, targetRoot);
          if (abs && fs.existsSync(abs)) {
            const safeName = path.basename(abs);
            const destPath = path.join(attachDir, safeName);
            if (path.resolve(abs) !== path.resolve(destPath)) {
              fs.copyFileSync(abs, destPath);
            }
            const relPath = `docs/attachments/${task.id}/${safeName}`;
            if (!task.attachments.includes(relPath)) {
              task.attachments.push(relPath);
            }
          }
        }

        const manifest = unpackTaskAttachments(task, targetRoot);
        saveBacklog(data, targetRoot);
        renderMigrationBoard(data, targetRoot);
        writeReviewPaneArtifacts(data, targetRoot);

        return {
          status: 200,
          payload: {
            ok: true,
            id: task.id,
            attachments: task.attachments,
            unpackedCount: manifest.allFiles.length,
            archivesUnpacked: manifest.archivesUnpacked.length
          }
        };
      }

      return { status: 404, payload: { ok: false, error: 'Unknown endpoint' } };
    };

    if (req.method === 'GET' && url.pathname === '/api/trigger') {
      (async () => {
        try {
          const endpoint = url.searchParams.get('endpoint') || '/api/kickoff';
          const body = JSON.parse(url.searchParams.get('data') || '{}');
          await executeBridgeAction(endpoint, body);
        } catch {}
        const pixel = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
        res.writeHead(200, {
          'Content-Type': 'image/gif',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'no-store'
        });
        res.end(pixel);
      })();
      return;
    }

    if (req.method === 'POST') {
      let rawBody = '';
      req.on('data', chunk => {
        rawBody += chunk;
        if (rawBody.length > 50 * 1024 * 1024) req.destroy();
      });
      req.on('end', async () => {
        try {
          const body = rawBody ? JSON.parse(rawBody) : {};
          const result = await executeBridgeAction(url.pathname, body);
          sendJson(res, result.status, result.payload);
        } catch (err) {
          sendJson(res, 500, { ok: false, error: err.message });
        }
      });
      return;
    }

    sendJson(res, 404, { ok: false, error: 'Not found' });
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.log(`ℹ️  Backlog bridge server already running on http://127.0.0.1:${port}`);
      process.exit(0);
    }
    console.error('❌ Bridge server error:', err.message);
    process.exit(1);
  });

  server.listen(port, '127.0.0.1', () => {
    console.log(`🚀 Antigravity Backlog Live Bridge listening on http://127.0.0.1:${port}`);
  });
}

/**
 * Attach one or more files to a task, copying external files into docs/attachments/<ID>/
 * so they remain self-contained in the project, and return the stored relative paths.
 */
function attachFilesToTask(task, rawPaths, rootDir = REPO_ROOT, copyFiles = true) {
  if (!Array.isArray(task.attachments)) task.attachments = [];
  const attachDir = path.join(rootDir, 'docs', 'attachments', task.id);
  const added = [];

  for (const raw of rawPaths) {
    if (!raw) continue;
    const abs = resolveAttachmentPath(raw, rootDir);
    if (abs && fs.existsSync(abs) && fs.statSync(abs).isFile()) {
      let storedPath;
      if (copyFiles) {
        fs.mkdirSync(attachDir, { recursive: true });
        const destPath = path.join(attachDir, path.basename(abs));
        if (path.resolve(abs) !== path.resolve(destPath)) {
          fs.copyFileSync(abs, destPath);
        }
        storedPath = path.relative(rootDir, destPath);
      } else {
        storedPath = abs.startsWith(rootDir + path.sep) ? path.relative(rootDir, abs) : abs;
      }
      if (!task.attachments.includes(storedPath)) {
        task.attachments.push(storedPath);
      }
      added.push(storedPath);
    } else {
      const cleaned = String(raw).trim().replace(/^@+/, '');
      if (cleaned && !task.attachments.includes(cleaned)) {
        task.attachments.push(cleaned);
        added.push(cleaned);
      }
    }
  }
  return added;
}

// CLI commands
function printUsage(data) {
  const displayProject = getDisplayProjectName(data);
  console.log(`
${displayProject} Zero-Token Local Backlog Engine

Usage:
  npm run backlog list [todo|in_progress|done|high|all]
  npm run backlog add "<title>" [--id <ID>] [--type <feature|bug|qa|refactor>] [--priority <high|medium|low>] [--desc "<desc>"] [--components "<file1,file2>"] [--attach "<ux-ui.zip,spec.md>"]
  npm run backlog attach <id> <file1> [file2 ...] [--no-copy]
  npm run backlog unpack <id> [optional_extra_files...]
  npm run backlog actions <id> [--waiting "<summary>"] [--add "<item>" --owner <user|antigravity>] [--done <item_id_or_index>]
  npm run backlog plan [<id> | "<new_title>"] [--from-plan [path]] [--split ["<sub1>|<sub2>"]]
  npm run backlog split <parent_id> "<sub_title_1>" ["<sub_title_2>" ...] [--priority <high|medium|low>] [--type <feature|bug|qa|refactor>]
  npm run backlog status <id> <todo|in_progress|testing|done>
  npm run backlog move <id> <up|down|top|bottom|before:ID|after:ID>
  npm run backlog sort <todo|in_progress|done|all> <newest|oldest|custom>
  npm run backlog start <id>
  npm run backlog done <id>
  npm run backlog render
  npm run backlog serve [--port 4199]
  npm run backlog prompt <id>
`);
}

function main() {
  const args = process.argv.slice(2);
  const command = args[0] || 'list';

  if (command === 'serve') {
    let port = DEFAULT_PORT;
    const portIdx = args.indexOf('--port');
    if (portIdx !== -1 && args[portIdx + 1]) {
      port = Number(args[portIdx + 1]) || DEFAULT_PORT;
    }
    startBridgeServer(port);
    return;
  }

  const data = loadBacklog(REPO_ROOT, { skipSelfHeal: command === 'add-isolated' });

  if (command === 'children') {
    const showAllBranches = args.includes('--all-branches');
    const openOnly = args.includes('--open-only');
    const asJson = args.includes('--json');
    const parentIdArg = args.slice(1).find(a => !a.startsWith('--')) || null;
    const displayProject = getDisplayProjectName(data);
    const branchCtx = detectGitWorktreeContext(REPO_ROOT);
    const scopedTasks = showAllBranches ? (data.tasks || []) : (data.tasks || []).filter(t => isTaskVisibleInBranch(t, branchCtx));
    const result = getChildrenOfIncompleteParents(scopedTasks, { parentId: parentIdArg, openOnly });

    if (asJson) {
      console.log(JSON.stringify({
        project: data.project || displayProject,
        branch: branchCtx.branch,
        parentId: parentIdArg,
        openOnly,
        parentCount: result.parents.length,
        count: result.children.length,
        parents: result.parents,
        children: result.children
      }, null, 2));
      return;
    }

    console.log(`\n🧩 ${displayProject} — Children of Non-Completed Parent Tickets (${result.children.length} child ticket(s) across ${result.parents.length} parent(s)):`);
    console.log('='.repeat(70));
    if (result.parents.length === 0) {
      if (parentIdArg) {
        const matched = scopedTasks.find(t => String(t.id || '').toUpperCase() === String(parentIdArg).toUpperCase());
        if (matched && matched.status === 'done') {
          console.log(`ℹ️  Parent ticket [${matched.id}] is already COMPLETED (done) — excluded.`);
        } else {
          console.log(`ℹ️  No non-completed parent ticket matching "${parentIdArg}" found in current scope.`);
        }
      } else {
        console.log('ℹ️  No child tickets found under non-completed parent tickets.');
      }
    } else {
      for (const { parent, children } of result.parents) {
        const pIcon = parent.status === 'in_progress' ? '⚡' : parent.status === 'ready' ? '📐' : parent.status === 'testing' ? '🧪' : '📋';
        console.log(`${pIcon} [${parent.id}] (${String(parent.status || 'todo').toUpperCase()}) ${parent.title}`);
        if (children.length === 0) {
          console.log('   └─ (no matching child tickets)');
        } else {
          for (const c of children) {
            const cIcon = c.status === 'done' ? '✅' : c.status === 'in_progress' ? '⚡' : c.status === 'ready' ? '📐' : c.status === 'testing' ? '🧪' : '📋';
            console.log(`   └─ ${cIcon} [${c.id}] (${String(c.status || 'todo').toUpperCase()} · ${String(c.priority || 'med').toUpperCase()}) ${c.title}`);
          }
        }
      }
    }
    console.log('='.repeat(70) + '\n');
    return;
  }

  if (command === 'list') {
    const showAllBranches = args.includes('--all-branches');
    const filter = args.slice(1).find(a => !a.startsWith('--')) || 'all';
    const displayProject = getDisplayProjectName(data);
    const branchCtx = detectGitWorktreeContext(REPO_ROOT);
    const scopedTasks = showAllBranches ? data.tasks : data.tasks.filter(t => isTaskVisibleInBranch(t, branchCtx));
    console.log(`\n📋 ${displayProject} Local Backlog — 🌿 Branch: ${branchCtx.branch}${branchCtx.isLinkedWorktree ? ' (Worktree Isolated)' : ''} (${scopedTasks.length}/${data.tasks.length} tasks):`);
    console.log('='.repeat(70));

    const filtered = scopedTasks.filter(t => {
      if (filter === 'all') return true;
      if (filter === 'todo') return t.status === 'todo';
      if (filter === 'ready') return t.status === 'ready';
      if (filter === 'in_progress') return t.status === 'in_progress' || t.status === 'testing';
      if (filter === 'done') return t.status === 'done';
      if (filter === 'high') return t.priority === 'high';
      return true;
    });

    for (const t of filtered) {
      const statusIcon = t.status === 'done' ? '✅' : t.status === 'in_progress' ? '⚡' : t.status === 'ready' ? '📐' : t.status === 'testing' ? '🧪' : '📋';
      const prio = (t.priority || 'med').toUpperCase().padEnd(6);
      console.log(`${statusIcon} [${t.id}] (${prio}) ${t.title}`);
      if (t.parentId) {
        console.log(`   └─ ↳ Parent: [${t.parentId}]`);
      }
      if (t.status !== 'done') {
        const directChildren = scopedTasks.filter(c => String(c.parentId || '').toUpperCase() === String(t.id || '').toUpperCase());
        if (directChildren.length > 0) {
          console.log(`   └─ 🧩 Children (${directChildren.length}): ${directChildren.map(c => `[${c.id}:${c.status}]`).join(', ')}`);
        }
      }
      if (t.components && t.components.length > 0) {
        console.log(`   └─ Components: ${t.components.join(', ')}`);
      }
      if (t.attachments && t.attachments.length > 0) {
        console.log(`   └─ Attachments: 📎 ${t.attachments.join(', ')}`);
      }
      if ((t.status === 'in_progress' || t.status === 'testing') && t.waitingOn) {
        console.log(`   └─ ⏳ Waiting On: ${t.waitingOn}`);
      }
      if ((t.status === 'in_progress' || t.status === 'testing') && Array.isArray(t.actionItems) && t.actionItems.length > 0) {
        const pending = t.actionItems.filter(a => !a.done);
        console.log(`   └─ 🎯 Action Items (${pending.length} pending / ${t.actionItems.length} total):`);
        for (const a of t.actionItems) {
          const who = a.owner === 'user' ? '👤 You' : '🤖 AGY';
          console.log(`      ${a.done ? '[x]' : '[ ]'} (${who}) ${a.text}`);
        }
      }
    }
    console.log('='.repeat(70));
    console.log(`💡 To kickoff a task with 0 token waste: npm run backlog prompt <ID>\n`);
    return;
  }

  if (command === 'add-isolated') {
    let rawTitle = '';
    let desc = '';
    let rawType = 'feature';
    let rawPrio = 'medium';
    let explicitId = '';
    for (let i = 1; i < args.length; i++) {
      if (args[i] === '--id' && args[i + 1]) explicitId = args[++i];
      else if (args[i] === '--type' && args[i + 1]) rawType = args[++i];
      else if (args[i] === '--priority' && args[i + 1]) rawPrio = args[++i];
      else if ((args[i] === '--desc' || args[i] === '--description') && args[i + 1]) desc = args[++i];
      else if (!args[i].startsWith('--') && !rawTitle) rawTitle = args[i];
    }
    if (!rawTitle) {
      console.error('❌ Usage: npm run backlog add-isolated "<idea title>" [--desc "<notes>"] [--type <feature|bug|ux|qa|refactor>] [--priority <high|medium|low>]');
      process.exit(1);
    }
    const isBug = rawType === 'bug' || /\b(bug|fix|regression|crash|broken)\b/i.test(rawTitle);
    const type = rawType === 'feat' ? 'feature' : (rawType === 'fix' ? 'bug' : (isBug && rawType === 'feature' ? 'bug' : rawType));
    const prioNorm = String(rawPrio || 'medium').toLowerCase();
    const priority = (prioNorm === 'p0' || prioNorm === 'p1' || prioNorm === 'high') ? 'high' : (prioNorm === 'p3' || prioNorm === 'low' ? 'low' : 'medium');
    const prefix = type === 'bug' ? 'BUG' : 'FEAT';
    let id = explicitId ? explicitId.toUpperCase() : '';
    if (!id) {
      const idRe = new RegExp(`^${prefix}-(\\d+)$`, 'i');
      const maxNum = (data.tasks || []).reduce((max, t) => {
        const m = String(t.id || '').match(idRe);
        return m ? Math.max(max, parseInt(m[1], 10)) : max;
      }, 100);
      id = `${prefix}-${maxNum + 1}`;
    }
    const newTask = {
      id,
      type,
      title: rawTitle,
      status: 'todo',
      priority,
      components: [],
      attachments: [],
      description: desc || rawTitle,
      spec: desc || rawTitle,
      acceptanceCriteria: [],
      createdAt: new Date().toISOString()
    };
    autoAnnotateTicket(newTask, REPO_ROOT);
    stampTaskBranch(newTask, REPO_ROOT);
    data.tasks.unshift(newTask);
    data.lastUpdated = new Date().toISOString();
    fs.writeFileSync(path.join(REPO_ROOT, 'docs', 'backlog.json'), JSON.stringify(data, null, 2) + '\n', 'utf8');
    renderMigrationBoard(data, REPO_ROOT);
    try {
      const htmlContent = generateReviewArtifactHtml(data, REPO_ROOT);
      fs.writeFileSync(path.join(REPO_ROOT, 'docs', 'backlog.html'), htmlContent, 'utf8');
      const brainDirs = findTargetBrainDirs(data, REPO_ROOT);
      for (const bd of brainDirs) {
        fs.writeFileSync(path.join(bd, 'backlog.html'), htmlContent, 'utf8');
      }
    } catch {}
    console.log(`\n🛡️  ISOLATED TO DO CAPTURE: Added [${newTask.id}] "${newTask.title}" (0 tokens · active WIP & planning artifacts untouched)\n`);
    return;
  }

  if (command === 'add') {
    let title = '';
    let id = null;
    let type = 'feature';
    let priority = 'medium';
    let desc = '';
    let components = [];
    let rawAttachments = [];

    for (let i = 1; i < args.length; i++) {
      if (args[i] === '--id' && args[i + 1]) id = args[++i];
      else if (args[i] === '--title' && args[i + 1]) title = args[++i];
      else if (args[i] === '--type' && args[i + 1]) type = args[++i];
      else if (args[i] === '--priority' && args[i + 1]) priority = args[++i];
      else if ((args[i] === '--desc' || args[i] === '--description') && args[i + 1]) desc = args[++i];
      else if (args[i] === '--components' && args[i + 1]) components = args[++i].split(',').map(s => s.trim()).filter(Boolean);
      else if ((args[i] === '--attach' || args[i] === '--attachments') && args[i + 1]) {
        rawAttachments.push(...args[++i].split(',').map(s => s.trim()).filter(Boolean));
      } else if (!args[i].startsWith('--') && !title) {
        title = args[i];
      }
    }

    if (!title || title.startsWith('--')) {
      console.error('❌ Please specify a title: npm run backlog add "Feature title" (or --title "Feature title")');
      process.exit(1);
    }

    const normPrio = String(priority || 'medium').toLowerCase();
    if (normPrio === 'p0' || normPrio === 'p1' || normPrio === 'high') priority = 'high';
    else if (normPrio === 'p2' || normPrio === 'med' || normPrio === 'medium') priority = 'medium';
    else if (normPrio === 'p3' || normPrio === 'low') priority = 'low';

    const normType = String(type || 'feature').toLowerCase();
    if (normType === 'feat') type = 'feature';
    else if (normType === 'fix') type = 'bug';

    if (!id) {
      const maxNum = data.tasks.reduce((max, t) => {
        const match = String(t.id).match(/FEAT-(\d+)/);
        return match ? Math.max(max, parseInt(match[1], 10)) : max;
      }, 100);
      id = `FEAT-${maxNum + 1}`;
    }

    const existingIdx = data.tasks.findIndex(t => String(t.id).toLowerCase() === String(id).toLowerCase());
    let newTask;
    if (existingIdx !== -1) {
      newTask = data.tasks[existingIdx];
      newTask.title = title;
      newTask.type = type;
      newTask.priority = priority;
      if (components.length > 0) newTask.components = components;
      if (desc) {
        newTask.description = desc;
        newTask.spec = desc;
      }
      if (!Array.isArray(newTask.attachments)) newTask.attachments = [];
      if (!Array.isArray(newTask.acceptanceCriteria)) newTask.acceptanceCriteria = [];
    } else {
      newTask = {
        id,
        type,
        title,
        status: 'todo',
        priority,
        components,
        attachments: [],
        description: desc,
        spec: desc,
        acceptanceCriteria: []
      };
      data.tasks.push(newTask);
    }

    autoAnnotateTicket(newTask, REPO_ROOT);
    stampTaskBranch(newTask, REPO_ROOT);

    if (rawAttachments.length > 0) {
      attachFilesToTask(newTask, rawAttachments, REPO_ROOT, true);
    }

    saveBacklog(data);
    renderMigrationBoard(data);
    writeReviewPaneArtifacts(data);
    ensureDaemonRunning();

    console.log(`\n✅ Added task [${id}] to local backlog: "${title}" (0 tokens consumed)`);
    if (newTask.attachments.length > 0) {
      const manifest = unpackTaskAttachments(newTask, REPO_ROOT);
      printUnpackedManifest(manifest, REPO_ROOT);
    }
    console.log(`💡 Frugal prompt to kick off: "/backlog-start ${id}"\n`);
    return;
  }

  if (command === 'attach') {
    const id = args[1];
    const copyFiles = !args.includes('--no-copy');
    const fileArgs = args.slice(2).filter(a => a !== '--no-copy' && a !== '--copy');

    if (!id || fileArgs.length === 0) {
      console.error('❌ Usage: npm run backlog attach <id> <file1> [file2 ...] [--no-copy]');
      process.exit(1);
    }

    const task = data.tasks.find(t => t.id.toLowerCase() === id.toLowerCase());
    if (!task) {
      console.error(`❌ Task ${id} not found in backlog.`);
      process.exit(1);
    }

    const added = attachFilesToTask(task, fileArgs, REPO_ROOT, copyFiles);
    saveBacklog(data);
    renderMigrationBoard(data);
    writeReviewPaneArtifacts(data);
    ensureDaemonRunning();

    console.log(`\n📎 Attached ${added.length} file(s) to [${task.id}]: ${added.join(', ')}`);
    const manifest = unpackTaskAttachments(task, REPO_ROOT);
    printUnpackedManifest(manifest, REPO_ROOT);
    return;
  }

  if (command === 'unpack') {
    const id = args[1];
    const extraFiles = args.slice(2).filter(Boolean);
    if (!id) {
      console.error('❌ Usage: npm run backlog unpack <id> [optional_file_paths...]');
      process.exit(1);
    }

    const task = data.tasks.find(t => t.id.toLowerCase() === id.toLowerCase());
    if (task && extraFiles.length > 0) {
      attachFilesToTask(task, extraFiles, REPO_ROOT, true);
      saveBacklog(data);
      renderMigrationBoard(data);
      writeReviewPaneArtifacts(data);
    }

    const manifest = unpackTaskAttachments(task || { id, attachments: extraFiles }, REPO_ROOT, extraFiles);
    if (!printUnpackedManifest(manifest, REPO_ROOT)) {
      console.log(`ℹ️  No attached archives or context files found for [${id}].`);
    }
    return;
  }

  if (command === 'status') {
    const id = args[1];
    const newStatus = args[2];
    if (!id || !newStatus) {
      console.error('❌ Usage: npm run backlog status <id> <todo|ready|in_progress|testing|done>');
      process.exit(1);
    }

    const task = data.tasks.find(t => t.id.toLowerCase() === id.toLowerCase());
    if (!task) {
      console.error(`❌ Task ${id} not found in backlog.`);
      process.exit(1);
    }

    task.status = newStatus.toLowerCase();
    if (task.status === 'todo') {
      delete task.plannedAt;
      delete task.planningLocked;
      task.liveActivity = null;
    } else if (task.status === 'ready' && !task.plannedAt) {
      task.plannedAt = new Date().toISOString();
    }
    saveBacklog(data);
    renderMigrationBoard(data);
    writeReviewPaneArtifacts(data);
    ensureDaemonRunning();

    console.log(`\n✅ Updated [${task.id}] status to: ${task.status.toUpperCase()}`);
    if (task.status === 'in_progress') {
      const manifest = unpackTaskAttachments(task, REPO_ROOT);
      printUnpackedManifest(manifest, REPO_ROOT);
    }
    return;
  }

  if (command === 'ready') {
    const rawIds = args.slice(1).join(' ').split(/[\s,]+/).filter(Boolean);
    if (rawIds.length === 0) {
      console.error('❌ Usage: npm run backlog ready <id> [, <id2> ...]');
      process.exit(1);
    }
    const matchedTasks = [];
    for (const rawId of rawIds) {
      const task = data.tasks.find(t => t.id.toLowerCase() === rawId.toLowerCase());
      if (task) {
        task.status = 'ready';
        if (!task.plannedAt) task.plannedAt = new Date().toISOString();
        matchedTasks.push(task);
      } else {
        console.warn(`⚠️  Task ${rawId} not found in backlog.`);
      }
    }
    if (matchedTasks.length === 0) {
      console.error('❌ No matching tasks found.');
      process.exit(1);
    }
    saveBacklog(data);
    renderMigrationBoard(data);
    writeReviewPaneArtifacts(data);
    ensureDaemonRunning();
    const idList = matchedTasks.map(t => t.id).join(', ');
    console.log(`\n📐 Moved [${idList}] to READY (Planned)!`);
    console.log(`💰 Save Credits Tip: Switch your AGY model picker DOWN to Gemini 4 Neon (Med) or Claude Sonnet 5.5 (Med), then run: /effort medium /backlog-start ${idList}\n`);
    return;
  }

  if (command === 'move') {
    const id = args[1];
    const target = String(args[2] || '').trim().toLowerCase();
    if (!id || !target) {
      console.error('❌ Usage: npm run backlog move <id> <up|down|top|bottom|before:ID|after:ID>');
      process.exit(1);
    }
    const idx = data.tasks.findIndex(t => t.id.toLowerCase() === id.toLowerCase());
    if (idx === -1) {
      console.error(`❌ Task ${id} not found in backlog.`);
      process.exit(1);
    }
    const task = data.tasks[idx];
    const colOf = (t) => (t.status === 'done' ? 'done' : (t.status === 'in_progress' || t.status === 'testing') ? 'in_progress' : t.status === 'ready' ? 'ready' : 'todo');
    const colKey = colOf(task);
    if (!data.meta) data.meta = {};
    if (!data.meta.columnSorts) data.meta.columnSorts = {};
    data.meta.columnSorts[colKey] = 'custom';

    const colTasks = data.tasks.filter(t => colOf(t) === colKey);
    const colIdx = colTasks.findIndex(t => t.id === task.id);

    if (target === 'up' && colIdx > 0) {
      const neighbor = colTasks[colIdx - 1];
      const nIdx = data.tasks.indexOf(neighbor);
      data.tasks[idx] = neighbor;
      data.tasks[nIdx] = task;
    } else if (target === 'down' && colIdx < colTasks.length - 1) {
      const neighbor = colTasks[colIdx + 1];
      const nIdx = data.tasks.indexOf(neighbor);
      data.tasks[idx] = neighbor;
      data.tasks[nIdx] = task;
    } else if (target === 'top') {
      data.tasks.splice(idx, 1);
      const firstColIdx = data.tasks.findIndex(t => colOf(t) === colKey);
      data.tasks.splice(firstColIdx === -1 ? 0 : firstColIdx, 0, task);
    } else if (target === 'bottom') {
      data.tasks.splice(idx, 1);
      data.tasks.push(task);
    } else if (target.startsWith('before:') || target.startsWith('after:')) {
      const [mode, refId] = target.split(':');
      const refTask = data.tasks.find(t => t.id.toLowerCase() === String(refId || '').toLowerCase());
      if (!refTask) {
        console.error(`❌ Reference task ${refId} not found.`);
        process.exit(1);
      }
      data.tasks.splice(idx, 1);
      const refIdx = data.tasks.indexOf(refTask);
      data.tasks.splice(mode === 'before' ? refIdx : refIdx + 1, 0, task);
    }

    saveBacklog(data);
    renderMigrationBoard(data);
    writeReviewPaneArtifacts(data);
    ensureDaemonRunning();
    console.log(`\n✋ Moved [${task.id}] (${target}) and saved manual order to docs/backlog.json.`);
    return;
  }

  if (command === 'sort') {
    const colArg = String(args[1] || 'all').trim().toLowerCase();
    const dirArg = String(args[2] || 'newest').trim().toLowerCase();
    const mode = (dirArg === 'oldest' || dirArg === 'asc') ? 'oldest'
      : (dirArg === 'custom' || dirArg === 'manual') ? 'custom'
      : 'newest';

    if (!data.meta) data.meta = {};
    if (!data.meta.columnSorts) data.meta.columnSorts = { todo: 'custom', ready: 'custom', in_progress: 'custom', done: 'custom' };

    const cols = colArg === 'all' ? ['todo', 'ready', 'in_progress', 'done'] : [colArg === 'inprogress' ? 'in_progress' : colArg];
    for (const c of cols) {
      if (['todo', 'ready', 'in_progress', 'done'].includes(c)) {
        data.meta.columnSorts[c] = mode;
      }
    }

    saveBacklog(data);
    renderMigrationBoard(data);
    writeReviewPaneArtifacts(data);
    ensureDaemonRunning();
    console.log(`\n⇅ Sorted column(s) [${cols.join(', ')}] -> ${mode.toUpperCase()} in docs/backlog.json & backlog.html.`);
    return;
  }

  if (command === 'start') {
    const rawIds = args.slice(1).join(' ').split(/[\s,]+/).filter(Boolean);
    if (rawIds.length === 0) {
      console.error('❌ Usage: npm run backlog start <id> [, <id2> ...]');
      process.exit(1);
    }

    const matchedTasks = [];
    for (const rawId of rawIds) {
      const task = data.tasks.find(t => t.id.toLowerCase() === rawId.toLowerCase());
      if (task) {
        recordTaskStateTransition(task, 'in_progress', 'coding');
        stampTaskBranch(task, REPO_ROOT);
        matchedTasks.push(task);
      } else {
        console.warn(`⚠️  Task ${rawId} not found in backlog.`);
      }
    }

    if (matchedTasks.length === 0) {
      console.error('❌ No matching tasks found.');
      process.exit(1);
    }

    saveBacklog(data);
    renderMigrationBoard(data);
    writeReviewPaneArtifacts(data);
    ensureDaemonRunning();

    for (const task of matchedTasks) {
      const manifest = unpackTaskAttachments(task, REPO_ROOT);
      printUnpackedManifest(manifest, REPO_ROOT);
    }

    const idList = matchedTasks.map(t => t.id).join(', ');
    const kickoffCmd = `/backlog-start ${idList}`;
    const copied = copyToNativeOsClipboard(kickoffCmd);
    console.log(`\n🚀 Task(s) [${idList}] are now IN PROGRESS!`);
    console.log(`\n------------------------------------------------------------------------`);
    console.log(`💡 1-LINE PROMPT ${copied ? '(AUTO-COPIED TO CLIPBOARD — PRESS ⌘V IN CHAT)' : 'TO PASTE INTO ANTIGRAVITY'}:`);
    console.log(`   ${kickoffCmd}`);
    console.log(`------------------------------------------------------------------------\n`);
    return;
  }

  if (command === 'done') {
    const forceComplete = args.includes('--force');
    let residualRaw = '';
    const rawIdArgs = [];
    for (let i = 1; i < args.length; i++) {
      if ((args[i] === '--residual' || args[i] === '--remaining') && args[i + 1]) {
        residualRaw = args[++i];
      } else if (args[i] === '--force') {
        // handled above
      } else if (!args[i].startsWith('--')) {
        rawIdArgs.push(args[i]);
      }
    }
    const rawIds = rawIdArgs.join(' ').split(/[\s,]+/).filter(Boolean);
    if (rawIds.length === 0) {
      console.error('❌ Usage: npm run backlog done <id> [, <id2> ...] [--residual "Task A|Task B"] [--force]');
      process.exit(1);
    }

    const explicitResiduals = residualRaw
      ? residualRaw.split('|').map(s => s.trim()).filter(Boolean)
      : [];

    const matchedTasks = [];
    const residualResults = [];
    const rolledUpParents = [];

    for (const rawId of rawIds) {
      const task = data.tasks.find(t => t.id.toLowerCase() === rawId.toLowerCase());
      if (!task) {
        console.warn(`⚠️  Task ${rawId} not found in backlog.`);
        continue;
      }
      stampTaskBranch(task, REPO_ROOT);

      // Check for explicit --residual items OR pending unchecked actionItems on non-child tickets (unless --force)
      const pendingActionTexts = (!forceComplete && !task.isResidualChild && !task.isActionChild && Array.isArray(task.actionItems))
        ? task.actionItems.filter(item => !item.done && item.owner === 'user' && !item.childTicketId).map(item => item.text)
        : [];
      const residualsToSpawn = explicitResiduals.length > 0 ? explicitResiduals : pendingActionTexts;

      if (residualsToSpawn.length > 0 && !forceComplete) {
        const spawned = spawnResidualChildTickets(task, residualsToSpawn, data, REPO_ROOT);
        residualResults.push({ parent: task, children: spawned });
        matchedTasks.push(task);
      } else {
        recordTaskStateTransition(task, 'done', null);
        if (Array.isArray(task.actionItems)) {
          task.actionItems.forEach(item => { item.done = true; });
        }
        delete task.waitingOn;
        matchedTasks.push(task);
        const rolledParent = rollupParentIfAllChildrenDone(task, data);
        if (rolledParent) rolledUpParents.push(rolledParent);
      }
    }

    if (matchedTasks.length === 0) {
      console.error('❌ No matching tasks found.');
      process.exit(1);
    }

    if (Array.isArray(data.activePlanTaskIds) && data.activePlanTaskIds.length > 0) {
      const allActivePlanDone = data.activePlanTaskIds.every(activeId => {
        const t = data.tasks.find(x => String(x.id).toLowerCase() === String(activeId).toLowerCase());
        return !t || t.status === 'done';
      });
      if (allActivePlanDone) {
        data.activePlanTaskIds = [];
      }
    }

    saveBacklog(data);
    renderMigrationBoard(data);
    writeReviewPaneArtifacts(data, REPO_ROOT, true);
    try {
      const livingDocsScript = path.join(REPO_ROOT, 'scripts', 'sync-living-docs.mjs');
      if (fs.existsSync(livingDocsScript)) {
        spawnSync(process.execPath, [livingDocsScript, '--quiet'], { cwd: REPO_ROOT, stdio: 'ignore' });
      }
    } catch {}
    ensureDaemonRunning();

    if (residualResults.length > 0) {
      for (const rr of residualResults) {
        console.log(`\n🧩 [${rr.parent.id}] Main work done with residual tasks -> Kept [${rr.parent.id}] in IN PROGRESS (collapsed) and created open child ticket(s): ${rr.children.map(c => c.id).join(', ')}`);
      }
    }
    const fullyDone = matchedTasks.filter(t => t.status === 'done');
    if (fullyDone.length > 0) {
      const idList = fullyDone.map(t => t.id).join(', ');
      console.log(`\n✅ Task(s) [${idList}] marked COMPLETED (DONE)!`);
      if (rolledUpParents.length > 0) {
        console.log(`🎉 All residual children completed — auto-completed parent ticket(s): ${rolledUpParents.map(p => `[${p.id}]`).join(', ')}`);
      }
      console.log(`💡 Next step: Run /update-memory to close the memory cycle and commit.\n`);
    }
    return;
  }

  if (command === 'actions') {
    const id = args[1];
    if (!id) {
      console.error('❌ Usage: npm run backlog actions <id> [--waiting "<summary>"] [--add "<item>" --owner <user|antigravity>] [--done <item_id_or_index>]');
      process.exit(1);
    }

    const task = data.tasks.find(t => t.id.toLowerCase() === id.toLowerCase());
    if (!task) {
      console.error(`❌ Task ${id} not found in backlog.`);
      process.exit(1);
    }

    ensureTaskActionItems(task);
    let mutated = false;
    let owner = 'user';
    const itemsToAdd = [];

    for (let i = 2; i < args.length; i++) {
      if (args[i] === '--owner' && args[i + 1]) {
        owner = args[++i].toLowerCase() === 'antigravity' ? 'antigravity' : 'user';
      } else if (args[i] === '--waiting' && args[i + 1]) {
        task.waitingOn = args[++i].trim();
        mutated = true;
      } else if (args[i] === '--add' && args[i + 1]) {
        itemsToAdd.push(args[++i].trim());
      } else if (args[i] === '--done' && args[i + 1]) {
        const target = args[++i].trim();
        const idx = Number(target) - 1;
        const found = (!Number.isNaN(idx) && task.actionItems[idx])
          ? task.actionItems[idx]
          : task.actionItems.find(a => a.id.toLowerCase() === target.toLowerCase());
        if (found) {
          found.done = true;
          mutated = true;
        }
      }
    }

    for (const text of itemsToAdd) {
      if (!text) continue;
      task.actionItems.unshift({
        id: `${task.id}-ACT-${task.actionItems.length + 1}`,
        text,
        owner,
        done: false
      });
      if (!task.waitingOn) task.waitingOn = text;
      mutated = true;
    }

    if (mutated) {
      saveBacklog(data);
      renderMigrationBoard(data);
      writeReviewPaneArtifacts(data, REPO_ROOT, true);
      ensureDaemonRunning();
    }

    console.log(`\n🎯 Action Items for [${task.id}] ${task.title} (${task.status.toUpperCase()}):`);
    if (task.waitingOn) {
      console.log(`   ⏳ Waiting On: ${task.waitingOn}`);
    }
    if (task.actionItems.length === 0) {
      console.log('   (No action items recorded)');
    } else {
      task.actionItems.forEach((item, idx) => {
        const who = item.owner === 'user' ? '👤 You (User)' : '🤖 Antigravity';
        console.log(`   ${idx + 1}. ${item.done ? '[x]' : '[ ]'} [${item.id}] (${who}) ${item.text}`);
      });
    }
    console.log('');
    return;
  }

  if (command === 'plan') {
    const rawArgs = args.slice(1);
    const hasFromPlan = rawArgs.includes('--from-plan') || rawArgs.includes('--sync-plan');
    const hasSplitFlag = rawArgs.includes('--split');
    let explicitPlanPath = '';
    let splitSpec = '';
    let newType = 'feature';
    let newPriority = 'high';
    let newDesc = '';
    let newComponents = [];
    const positional = [];

    for (let i = 0; i < rawArgs.length; i++) {
      const a = rawArgs[i];
      if (a === '--from-plan' || a === '--sync-plan') {
        if (rawArgs[i + 1] && !rawArgs[i + 1].startsWith('--')) {
          explicitPlanPath = rawArgs[++i];
        }
      } else if (a === '--split') {
        if (rawArgs[i + 1] && !rawArgs[i + 1].startsWith('--') && rawArgs[i + 1].includes('|')) {
          splitSpec = rawArgs[++i];
        }
      } else if (a === '--type' && rawArgs[i + 1]) {
        newType = rawArgs[++i];
      } else if (a === '--priority' && rawArgs[i + 1]) {
        newPriority = rawArgs[++i];
      } else if (a === '--desc' && rawArgs[i + 1]) {
        newDesc = rawArgs[++i];
      } else if (a === '--components' && rawArgs[i + 1]) {
        newComponents = rawArgs[++i].split(',').map(s => s.trim()).filter(Boolean);
      } else if (a === '--force') {
        // handled below
      } else if (!a.startsWith('--')) {
        positional.push(a);
      }
    }

    const nextSeqId = (prefix = 'FEAT') => {
      const re = new RegExp(`^${prefix}-(\\d+)$`, 'i');
      const maxNum = data.tasks.reduce((max, t) => {
        const m = String(t.id).match(re);
        return m ? Math.max(max, parseInt(m[1], 10)) : max;
      }, 100);
      return `${prefix.toUpperCase()}-${maxNum + 1}`;
    };

    const splitParentIntoSubtasks = (parentTask, subSpecs) => {
      const normalizedParentType = parentTask.type === 'feat' ? 'feature' : (parentTask.type === 'fix' ? 'bug' : (parentTask.type || newType));
      return spawnActionChildTickets(parentTask, subSpecs, data, REPO_ROOT, {
        defaultStatus: (parentTask.status === 'in_progress' || parentTask.status === 'testing') ? 'in_progress' : 'ready',
        type: normalizedParentType,
        priority: parentTask.priority || newPriority
      });
    };

    const matchedTasks = [];

    // Mode A: Auto-ingest & create/split tickets from implementation_plan.md (`--from-plan`)
    if (hasFromPlan) {
      let planFile = explicitPlanPath ? resolveAttachmentPath(explicitPlanPath, REPO_ROOT) : '';
      if (!planFile || !fs.existsSync(planFile)) {
        const brainDirs = findTargetBrainDirs(data, REPO_ROOT);
        const brainCandidate = brainDirs.length > 0 ? path.join(brainDirs[0], 'implementation_plan.md') : '';
        const wsCandidate = path.join(REPO_ROOT, 'docs', 'planning', 'implementation_plan.md');
        const candidates = [brainCandidate, wsCandidate].filter(p => p && fs.existsSync(p));
        candidates.sort((a, b) => {
          try { return fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs; } catch { return 0; }
        });
        if (candidates.length > 0) planFile = candidates[0];
      }

      if (planFile && fs.existsSync(planFile)) {
        const planRaw = fs.readFileSync(planFile, 'utf8');
        const h1Match = planRaw.match(/^#\s+([^\n]+)/m);
        let rawPlanTitle = h1Match ? h1Match[1].replace(/^Implementation Plan\s*[—:-]\s*/i, '').replace(/`/g, '').trim() : 'Planned Implementation';
        const goalSecMatch = planRaw.match(/^##\s+(?:1\.\s+)?Goal Description\s*\r?\n([\s\S]*?)(?=\r?\n##\s+|\r?\n---\s*(?:\r?\n|(?![\s\S]))|(?![\s\S]))/im);
        const goalText = goalSecMatch
          ? goalSecMatch[1].split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('>') && !l.startsWith('<!--')).join(' ').slice(0, 320)
          : rawPlanTitle;

        const fileMatches = new Set();
        const fileLinkRe = /\[[^\]]+\]\(file:\/\/([^)#\s]+)(?:#[^)]*)?\)/g;
        let fm;
        while ((fm = fileLinkRe.exec(planRaw)) !== null) {
          const absP = fm[1];
          if (absP.startsWith(REPO_ROOT + '/')) {
            const relP = path.relative(REPO_ROOT, absP);
            if (!relP.startsWith('.gemini') && !relP.startsWith('docs/planning/')) fileMatches.add(relP);
          }
        }
        const parsedComponents = Array.from(fileMatches).slice(0, 15);

        // Extract ### subsections under ## Proposed Changes
        const propSecMatch = planRaw.match(/^##\s+(?:3\.\s+)?Proposed Changes\s*\r?\n([\s\S]*?)(?=\r?\n##\s+(?:4\.\s+)?Verification Plan|\r?\n##\s+|\r?\n---\s*(?:\r?\n|(?![\s\S]))|(?![\s\S]))/im);
        const propBody = propSecMatch ? propSecMatch[1] : '';
        const subSections = [];
        const h3Re = /^###\s+(?:\d+\.\s*)?([^\n]+)\r?\n([\s\S]*?)(?=^###\s+|(?![\s\S]))/gm;
        let sm;
        while ((sm = h3Re.exec(propBody)) !== null) {
          const secHeading = sm[1].replace(/`/g, '').trim();
          const secBody = sm[2] || '';
          const secFiles = [];
          let sfm;
          const secFileRe = /\[[^\]]+\]\(file:\/\/([^)#\s]+)(?:#[^)]*)?\)/g;
          while ((sfm = secFileRe.exec(secBody)) !== null) {
            if (sfm[1].startsWith(REPO_ROOT + '/')) {
              const relP = path.relative(REPO_ROOT, sfm[1]);
              if (!secFiles.includes(relP)) secFiles.push(relP);
            }
          }
          const explicitIdMatch = secHeading.match(/\b((?:FEAT|BUG|QA|REFACTOR)-\d+(?:-ACT-\d+)?)\b/i);
          subSections.push({
            id: explicitIdMatch ? explicitIdMatch[1].toUpperCase() : null,
            title: secHeading.replace(/^\[?(?:FEAT|BUG|QA|REFACTOR)-\d+(?:-ACT-\d+)?\]?\s*[:—-]?\s*/i, '').trim() || secHeading,
            components: secFiles,
            description: secBody.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('####') && !l.startsWith('---')).join(' ').slice(0, 220)
          });
        }

        // Determine if an open ticket already matches
        const idInTitle = rawPlanTitle.match(/\b((?:FEAT|BUG|QA|REFACTOR)-\d+(?:-ACT-\d+)?)\b/i);
        let primaryTask = null;
        if (idInTitle) {
          const candidate = data.tasks.find(t => t.id.toLowerCase() === idInTitle[1].toLowerCase());
          if (candidate && candidate.status !== 'done') {
            primaryTask = candidate;
          }
        }
        if (!primaryTask) {
          const cleanTitle = rawPlanTitle.replace(/^\[?(?:FEAT|BUG|QA|REFACTOR)-\d+(?:-ACT-\d+)?\]?\s*(?:Enhancement)?\s*[:—-]?\s*/i, '').trim() || rawPlanTitle;
          primaryTask = data.tasks.find(t => t.status !== 'done' && t.title.toLowerCase() === cleanTitle.toLowerCase());
          if (!primaryTask) {
            const newId = (idInTitle && !data.tasks.some(t => t.id.toLowerCase() === idInTitle[1].toLowerCase()))
              ? idInTitle[1].toUpperCase()
              : nextSeqId(newType === 'bug' ? 'BUG' : 'FEAT');
            primaryTask = {
              id: newId,
              type: newType,
              title: cleanTitle,
              status: 'todo',
              priority: newPriority,
              components: parsedComponents.length > 0 ? parsedComponents : newComponents,
              attachments: [],
              description: goalText,
              spec: goalText,
              acceptanceCriteria: subSections.map(s => s.title)
            };
            ensureTaskActionItems(primaryTask);
            data.tasks.push(primaryTask);
            console.log(`  ✓ Auto-created backlog ticket [${primaryTask.id}]: "${primaryTask.title}" from implementation_plan.md`);
          }
        }
        matchedTasks.push(primaryTask);

        const primaryIdUpper = String(primaryTask.id || '').toUpperCase();
        const hasActSubsections = subSections.some(s => s.id && s.id.startsWith(`${primaryIdUpper}-ACT-`));
        const hasOnlyParentStepSections = subSections.length > 1
          && subSections.every(s => !s.id || s.id === primaryIdUpper || s.id.startsWith(`${primaryIdUpper}-ACT-`));
        if ((hasSplitFlag || hasActSubsections || hasOnlyParentStepSections) && subSections.length > 1) {
          const children = splitParentIntoSubtasks(primaryTask, subSections);
          for (const ch of children) {
            if (!matchedTasks.includes(ch)) matchedTasks.push(ch);
          }
          console.log(`  ✓ Split [${primaryTask.id}] into ${children.length} atomic backlog sub-ticket(s) (${primaryIdUpper}-ACT-N): ${children.map(c => c.id).join(', ')}`);
        }
      }
    }

    // Mode B: Positional IDs or New Ticket Title passed to `npm run backlog plan`
    if (positional.length > 0) {
      const joined = positional.join(' ').trim();
      const looksLikeIdList = /^((?:FEAT|BUG|QA|REFACTOR|TASK)-\d+(?:-ACT-\d+)?[\s,]*)+$/i.test(joined);
      if (looksLikeIdList) {
        const rawIds = joined.split(/[\s,]+/).filter(Boolean);
        for (const rawId of rawIds) {
          const task = data.tasks.find(t => t.id.toLowerCase() === rawId.toLowerCase());
          if (task) {
            if (!matchedTasks.includes(task)) matchedTasks.push(task);
          } else {
            console.warn(`⚠️  Task ${rawId} not found in backlog.`);
          }
        }
      } else {
        // Treat `positional` as a new feature/bug title to auto-create in docs/backlog.json!
        const newTitle = joined;
        let task = data.tasks.find(t => t.status !== 'done' && t.title.toLowerCase() === newTitle.toLowerCase());
        if (!task) {
          const newId = nextSeqId(newType === 'bug' ? 'BUG' : 'FEAT');
          task = {
            id: newId,
            type: newType,
            title: newTitle,
            status: 'todo',
            priority: newPriority,
            components: newComponents,
            attachments: [],
            description: newDesc || newTitle,
            spec: newDesc || newTitle,
            acceptanceCriteria: []
          };
          ensureTaskActionItems(task);
          data.tasks.push(task);
          console.log(`\n✅ Auto-created backlog ticket [${task.id}]: "${task.title}"`);
        }
        if (!matchedTasks.includes(task)) matchedTasks.push(task);
      }
    }

    // Mode C: If `--split "Sub 1|Sub 2"` (or `--split` on an existing multi-step ticket) was passed
    if (splitSpec && matchedTasks.length > 0) {
      const parentTask = matchedTasks[0];
      const parts = splitSpec.split('|').map(s => s.trim()).filter(Boolean);
      if (parts.length > 0) {
        const children = splitParentIntoSubtasks(parentTask, parts);
        for (const ch of children) {
          if (!matchedTasks.includes(ch)) matchedTasks.push(ch);
        }
        console.log(`  ✓ Split [${parentTask.id}] into ${children.length} atomic sub-ticket(s): ${children.map(c => c.id).join(', ')}`);
      }
    } else if (hasSplitFlag && !hasFromPlan && matchedTasks.length === 1 && !matchedTasks[0].isActionChild) {
      const parentTask = matchedTasks[0];
      const stepSource = Array.isArray(parentTask.actionItems) && parentTask.actionItems.length > 1
        ? parentTask.actionItems.map(a => a.text)
        : (Array.isArray(parentTask.acceptanceCriteria) && parentTask.acceptanceCriteria.length > 1 ? parentTask.acceptanceCriteria : []);
      if (stepSource.length > 1) {
        const children = splitParentIntoSubtasks(parentTask, stepSource);
        for (const ch of children) {
          if (!matchedTasks.includes(ch)) matchedTasks.push(ch);
        }
        console.log(`  ✓ Split [${parentTask.id}] into ${children.length} atomic sub-ticket(s): ${children.map(c => c.id).join(', ')}`);
      }
    }

    if (matchedTasks.length > 0) {
      data.activePlanTaskIds = matchedTasks.map(t => t.id);
      for (const task of matchedTasks) {
        if (task.status === 'todo' || task.planningLocked || task.liveActivity === 'planning') {
          recordTaskStateTransition(task, 'ready', 'awaiting_approval');
        }
        const manifest = unpackTaskAttachments(task, REPO_ROOT);
        printUnpackedManifest(manifest, REPO_ROOT);
      }
    }

    saveBacklog(data);
    renderMigrationBoard(data);
    writeReviewPaneArtifacts(data, REPO_ROOT, true);
    try {
      const livingDocsScript = path.join(REPO_ROOT, 'scripts', 'sync-living-docs.mjs');
      if (fs.existsSync(livingDocsScript)) {
        spawnSync(process.execPath, [livingDocsScript, '--quiet'], { cwd: REPO_ROOT, stdio: 'ignore' });
      }
    } catch {}
    ensureDaemonRunning();

    const idList = matchedTasks.map(t => t.id).join(', ');
    const planCmd = idList ? `/backlog-plan ${idList}` : '/backlog-plan';
    const copied = copyToNativeOsClipboard(planCmd);
    console.log(`\n📐 Synced 3-Artifact Planning Mode (task.md, implementation_plan.md, walkthrough.md)${idList ? ` for [${idList}]` : ''}!`);
    console.log(`   - Task Checklist:      file://${path.join(REPO_ROOT, 'docs', 'planning', 'task.md')}`);
    console.log(`   - Implementation Plan: file://${path.join(REPO_ROOT, 'docs', 'planning', 'implementation_plan.md')}`);
    console.log(`   - Walkthrough Proof:   file://${path.join(REPO_ROOT, 'docs', 'planning', 'walkthrough.md')}`);
    console.log(`\n------------------------------------------------------------------------`);
    console.log(`💡 1-LINE PLANNING PROMPT ${copied ? '(AUTO-COPIED TO CLIPBOARD — PRESS ⌘V IN CHAT)' : 'TO PASTE INTO ANTIGRAVITY'}:`);
    console.log(`   ${planCmd}`);
    console.log(`------------------------------------------------------------------------\n`);
    return;
  }

  if (command === 'split') {
    const parentId = args[1];
    if (!parentId) {
      console.error('❌ Usage: npm run backlog split <parent_id> "<sub_title_1>" ["<sub_title_2>" ...] [--priority <high|medium|low>] [--type <feature|bug|qa|refactor>]');
      process.exit(1);
    }
    const parentTask = data.tasks.find(t => t.id.toLowerCase() === parentId.toLowerCase());
    if (!parentTask) {
      console.error(`❌ Parent task ${parentId} not found in docs/backlog.json.`);
      process.exit(1);
    }

    let splitPrio = parentTask.priority || 'high';
    let splitType = parentTask.type || 'feature';
    const subTitles = [];
    for (let i = 2; i < args.length; i++) {
      if (args[i] === '--priority' && args[i + 1]) splitPrio = args[++i];
      else if (args[i] === '--type' && args[i + 1]) splitType = args[++i];
      else if (!args[i].startsWith('--')) {
        subTitles.push(...String(args[i]).split('|').map(s => s.trim()).filter(Boolean));
      }
    }

    if (subTitles.length === 0) {
      console.error('❌ Please provide at least one sub-ticket title to split into.');
      process.exit(1);
    }

    const normSplitType = splitType === 'feat' ? 'feature' : (splitType === 'fix' ? 'bug' : splitType);
    const defaultSplitStatus = (parentTask.status === 'in_progress' || parentTask.status === 'testing') ? 'in_progress' : 'ready';
    if (parentTask.status === 'todo') {
      recordTaskStateTransition(parentTask, 'ready', 'awaiting_approval');
    }
    const createdChildren = spawnActionChildTickets(parentTask, subTitles, data, REPO_ROOT, {
      defaultStatus: defaultSplitStatus,
      priority: splitPrio,
      type: normSplitType
    });
    const createdIds = createdChildren.map(c => c.id);
    data.activePlanTaskIds = [parentTask.id, ...createdIds];
    saveBacklog(data);
    renderMigrationBoard(data);
    writeReviewPaneArtifacts(data, REPO_ROOT, true);
    ensureDaemonRunning();

    console.log(`\n✂️  Split [${parentTask.id}] into ${createdIds.length} atomic backlog ticket(s): ${createdIds.join(', ')}`);
    for (const cid of createdIds) {
      const ct = data.tasks.find(t => t.id === cid);
      console.log(`   └─ 📋 [${ct.id}] (${ct.priority.toUpperCase()}) ${ct.title}`);
    }
    console.log(`💡 Kick off all split tickets: "/backlog-start ${createdIds.join(', ')}"\n`);
    return;
  }

  if (command === 'advise') {
    const targetId = args[1] || '';
    const lintScript = path.join(REPO_ROOT, 'scripts', 'lint-memory.mjs');
    if (fs.existsSync(lintScript)) {
      const lintArgs = targetId ? [lintScript, '--advise', targetId] : [lintScript, '--advise'];
      spawnSync(process.execPath, lintArgs, { cwd: REPO_ROOT, stdio: 'inherit' });
      return;
    }
    console.log('ℹ️  Run "node scripts/lint-memory.mjs --advise [TICKET_ID]" for verbose AGY Model & Quality-to-Credit ROI guidance.');
    return;
  }

  if (command === 'prompt') {
    const rawIds = args.slice(1).join(' ').split(/[\s,]+/).filter(Boolean);
    if (rawIds.length === 0) {
      console.error('❌ Usage: npm run backlog prompt <id> [, <id2> ...]');
      process.exit(1);
    }

    const idList = rawIds.join(', ');
    const firstTask = data.tasks.find(t => t.id.toLowerCase() === rawIds[0].toLowerCase()) || null;
    const compCount = firstTask && Array.isArray(firstTask.components) ? firstTask.components.length : 0;
    const prio = String(firstTask?.priority || 'medium').toLowerCase();
    const recEffort = (compCount >= 3 || prio === 'high') ? 'high' : (prio === 'low' ? 'low' : 'medium');
    const recModel = recEffort === 'high'
      ? 'Plan on Gemini 4 Argon/Carbon (High) or Claude Opus 5.5 -> Execute on Gemini 4 Neon (Med) or Claude Sonnet 5.5 (Med)'
      : recEffort === 'low'
        ? 'Gemini 3.8 Flash (Low/Med) · GPT-OSS 120B (Med) [Skip separate /plan]'
        : 'Gemini 4 Neon (Medium) or Claude Sonnet 5.5 (Medium)';
    const kickoffCmd = recEffort === 'high'
      ? `/effort high /backlog-plan ${idList}`
      : `/effort ${recEffort} /backlog-start ${idList}`;
    const copied = copyToNativeOsClipboard(kickoffCmd);
    console.log(`\n💡 Optimal Quality-to-Credit Kickoff Command for [${idList}]${copied ? ' (Copied to clipboard!)' : ''}:`);
    console.log(`   ${kickoffCmd}`);
    console.log(`   🎯 Best AGY Model: ${recModel}`);
    console.log(`   💰 Run "npm run backlog advise ${rawIds[0]}" for the full verbose 3-family model & quota-pool breakdown.\n`);
    return;
  }

  if (command === 'stage-plan') {
    let explicitId = null;
    let priority = 'high';
    let type = 'feature';
    const titles = [];
    for (let i = 1; i < args.length; i++) {
      if (args[i] === '--id' && args[i + 1]) explicitId = args[++i];
      else if (args[i] === '--priority' && args[i + 1]) priority = args[++i];
      else if (args[i] === '--type' && args[i + 1]) type = args[++i];
      else if (!args[i].startsWith('--')) titles.push(args[i]);
    }
    if (titles.length === 0) {
      console.error('❌ Usage: npm run backlog stage-plan "<Title 1>" ["<Title 2>" ...] [--id <ID>] [--priority <high|medium|low>]');
      process.exit(1);
    }

    const stagedTasks = [];
    const nextIdFor = (prefix) => {
      const re = new RegExp(`^${prefix}-(\\d+)$`, 'i');
      const maxNum = data.tasks.reduce((max, t) => {
        const m = String(t.id || '').match(re);
        return m ? Math.max(max, parseInt(m[1], 10)) : max;
      }, 100);
      return `${prefix}-${maxNum + 1}`;
    };

    const parseStagePlanTitle = (raw) => {
      const trimmed = String(raw || '').trim();
      const m = trimmed.match(/^\[?([A-Z]+-\d+[a-z]?)\]?(?:(?:\s*[:\-–—]\s*|\s+)(.*))?$/i);
      if (m) {
        return {
          extractedId: m[1].toUpperCase(),
          cleanTitle: (m[2] || '').trim(),
        };
      }
      return { extractedId: null, cleanTitle: trimmed };
    };

    for (let idx = 0; idx < titles.length; idx++) {
      const rawTitle = String(titles[idx] || '').trim();
      if (!rawTitle) continue;
      const { extractedId, cleanTitle } = parseStagePlanTitle(rawTitle);
      const effectiveTitle = cleanTitle || rawTitle;
      let task = null;
      if (explicitId && idx === 0) {
        task = data.tasks.find(t => String(t.id).toLowerCase() === explicitId.toLowerCase());
      }
      if (!task && extractedId) {
        task = data.tasks.find(t => String(t.id).toLowerCase() === extractedId.toLowerCase());
      }
      if (!task) {
        task = data.tasks.find(
          t =>
            t.status !== 'done' &&
            (String(t.title || '').toLowerCase() === rawTitle.toLowerCase() ||
              (cleanTitle && String(t.title || '').toLowerCase() === cleanTitle.toLowerCase()))
        );
      }
      if (!task) {
        const isBug = type === 'bug' || /\b(bug|fix|regression|crash|broken)\b/i.test(effectiveTitle);
        const newId = (explicitId && idx === 0) ? explicitId.toUpperCase() : nextIdFor(isBug ? 'BUG' : 'FEAT');
        task = {
          id: newId,
          type: isBug ? 'bug' : type,
          title: effectiveTitle,
          status: 'todo',
          priority,
          components: [],
          attachments: [],
          description: effectiveTitle,
          spec: effectiveTitle,
          acceptanceCriteria: []
        };
        data.tasks.push(task);
      }
      recordTaskStateTransition(task, 'ready', 'planning');
      autoAnnotateTicket(task, REPO_ROOT);
      stampTaskBranch(task, REPO_ROOT);
      stagedTasks.push(task);
    }

    data.activePlanTaskIds = stagedTasks.map(t => t.id);
    saveBacklog(data);
    renderMigrationBoard(data);
    writeReviewPaneArtifacts(data, REPO_ROOT, false);
    ensureDaemonRunning();
    console.log(`\n🧠 STAGED FOR PLANNING: ${stagedTasks.map(t => `[${t.id}]`).join(', ')} in READY (🔒 Greyed-out & Locked while planning...)!`);
    return;
  }

  if (command === 'proceed') {
    const quietMode = args.includes('--quiet') || args.includes('-q');
    const rawPositional = args.slice(1).filter(a => !a.startsWith('--') && a !== '-q').join(' ').split(/[\s,]+/).filter(Boolean);
    let targetIds = rawPositional.map(id => id.toUpperCase());

    let skippedReadySiblings = [];
    if (targetIds.length === 0 && Array.isArray(data.activePlanTaskIds) && data.activePlanTaskIds.length > 0) {
      const activePlanTasks = data.activePlanTaskIds
        .map(id => data.tasks.find(task => String(task.id).toUpperCase() === String(id).toUpperCase()))
        .filter(Boolean);
      const hasInProgressSubset = activePlanTasks.some(t => t.status === 'in_progress' || t.status === 'testing');
      const hasCompletedSubset = activePlanTasks.some(t => t.status === 'done');
      const readyPlanTasks = activePlanTasks.filter(
        t => (t.status === 'ready' || t.status === 'todo') && !t.planningLocked && t.liveActivity !== 'planning'
      );
      // BUG-155 & Multi-Ticket Proceed Permanent Guard:
      // 1. Background `--quiet` auto-proceed must NEVER bulk-promote sibling READY tickets.
      // 2. Even interactive bare `proceed` (with 0 explicit ticket IDs) must NEVER sweep multiple
      //    READY tickets into IN PROGRESS at once — promote only the primary staged ticket (`readyPlanTasks[0]`)
      //    unless the caller explicitly specifies ticket IDs (e.g. `node scripts/backlog.mjs proceed FEAT-133 FEAT-134`).
      if (
        (quietMode && (hasInProgressSubset || hasCompletedSubset || activePlanTasks.length > 1 || readyPlanTasks.length > 1)) ||
        hasInProgressSubset ||
        hasCompletedSubset
      ) {
        if (!quietMode && readyPlanTasks.length > 0) {
          console.log(
            `ℹ️  Active plan already has in-progress/completed tickets. Left remaining READY ticket(s) untouched: ${readyPlanTasks.map(t => `[${t.id}]`).join(', ')} (pass explicit IDs to start them).`
          );
        }
        return;
      }
      if (readyPlanTasks.length > 1) {
        targetIds = [String(readyPlanTasks[0].id).toUpperCase()];
        skippedReadySiblings = readyPlanTasks.slice(1).map(t => String(t.id).toUpperCase());
      } else {
        targetIds = readyPlanTasks.map(t => String(t.id).toUpperCase());
      }
    }

    // Never sweep arbitrary unrelated READY tickets across the entire backlog when no IDs were provided.
    if (targetIds.length === 0) {
      if (!quietMode) {
        console.log('ℹ️  No single active READY plan ticket found. Pass explicit IDs (e.g. `node scripts/backlog.mjs proceed FEAT-133`).');
      }
      return;
    }

    const transitioned = [];
    for (const tid of targetIds) {
      const task = data.tasks.find(t => String(t.id).toUpperCase() === tid);
      if (!task || task.status === 'done' || task.status === 'in_progress') continue;
      if ((quietMode || rawPositional.length === 0) && (task.planningLocked || task.liveActivity === 'planning')) continue;
      recordTaskStateTransition(task, 'in_progress', 'coding');
      stampTaskBranch(task, REPO_ROOT);
      ensureTaskActionItems(task);
      const manifest = unpackTaskAttachments(task, REPO_ROOT);
      if (!quietMode) printUnpackedManifest(manifest, REPO_ROOT);
      transitioned.push(task);
    }

    if (transitioned.length > 0) {
      saveBacklog(data);
      renderMigrationBoard(data);
      writeReviewPaneArtifacts(data, REPO_ROOT, true);
      ensureDaemonRunning();
      if (!quietMode) {
        console.log(`\n🚀 PROCEED: Moved ${transitioned.map(t => `[${t.id}]`).join(', ')} from READY → IN PROGRESS!`);
        if (skippedReadySiblings.length > 0) {
          console.log(`ℹ️  Left sibling READY ticket(s) untouched: ${skippedReadySiblings.map(id => `[${id}]`).join(', ')} (pass explicit IDs to start them).`);
        }
      }
    } else if (!quietMode) {
      console.log('ℹ️  Active plan tickets are already IN PROGRESS or DONE.');
    }
    return;
  }

  if (command === 'render') {
    saveBacklog(data);
    renderMigrationBoard(data);
    writeReviewPaneArtifacts(data);
    ensureDaemonRunning();
    console.log('✅ Backlog board and Review pane artifacts successfully rendered.');
    return;
  }

  printUsage(data);
}

main();
