#!/usr/bin/env node

/**
 * Antigravity Memory Bank — 16:9 Broadcast Video Showcase Studio & invideo Assembler Generator
 *
 * Generates:
 * 1. docs/video/memory-bank-showcase-studio.html (Interactive 6-Act 16:9 Broadcast Studio with
 *    live 4-column Kanban drag-and-drop, Document Hierarchy, Testing Imperatives, walkthrough.md
 *    test results proof, Digital Twin PiP/Hero Split-Screen overlay, Web Speech TTS, & MediaRecorder export)
 * 2. docs/video/invideo-assemble.sh (invideo CLI multitrack timeline assembly script for
 *    hyperframes-to-invideo + ElevenLabs TTS/Music/SFX + Seedance 2.5 Digital Twin)
 * 3. Optional mirror to <brainDir>/memory-bank-showcase-studio.html when AGY_BRAIN_DIR is set.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const VIDEO_DIR = path.join(ROOT, 'docs', 'video');

function readLiveStats() {
  let totalTasks = 42;
  let doneTasks = 39;
  let readyTasks = 3;
  try {
    const bj = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'backlog.json'), 'utf8'));
    if (Array.isArray(bj.tasks)) {
      totalTasks = bj.tasks.length;
      doneTasks = bj.tasks.filter((t) => t.status === 'done').length;
      readyTasks = bj.tasks.filter((t) => t.status === 'ready').length;
    }
  } catch {}

  let memoryFiles = [];
  const mbDir = path.join(ROOT, 'memory-bank');
  if (fs.existsSync(mbDir)) {
    memoryFiles = fs
      .readdirSync(mbDir)
      .filter((f) => f.endsWith('.md'))
      .sort()
      .map((f) => {
        const lines = fs.readFileSync(path.join(mbDir, f), 'utf8').split('\n').length;
        return { name: f, lines };
      });
  }

  return { totalTasks, doneTasks, readyTasks, memoryFiles };
}

function buildStudioHtml(stats) {
  const mbRows = stats.memoryFiles
    .map(
      (f) =>
        `<div class="file-row"><span>📄 memory-bank/${f.name}</span><span class="badge ok">${f.lines}/150 lines</span></div>`
    )
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Antigravity Memory Bank — 16:9 Broadcast Video Showcase Studio</title>
<style>
  :root {
    --bg: #070b14;
    --panel: #0f172a;
    --panel-2: #162038;
    --border: rgba(148, 163, 184, 0.22);
    --text: #f1f5f9;
    --muted: #94a3b8;
    --accent: #38bdf8;
    --purple: #a78bfa;
    --green: #34d399;
    --amber: #fbbf24;
    --rose: #fb7185;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: #03060c;
    color: var(--text);
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 16px;
    gap: 14px;
  }
  .toolbar {
    width: 100%;
    max-width: 1280px;
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 14px;
    padding: 10px 14px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  .toolbar-group { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  button, .file-btn {
    background: var(--panel-2);
    color: var(--text);
    border: 1px solid var(--border);
    border-radius: 9px;
    padding: 7px 12px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.18s ease;
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  button:hover, .file-btn:hover { border-color: var(--accent); transform: translateY(-1px); }
  button.primary { background: linear-gradient(135deg, #0284c7, #6366f1); border-color: transparent; }
  button.record { background: linear-gradient(135deg, #e11d48, #be123c); border-color: transparent; }
  button.active-tab { background: rgba(56, 189, 248, 0.18); border-color: var(--accent); color: #bae6fd; }
  input[type="file"] { display: none; }

  /* 16:9 Broadcast Stage */
  .stage-wrap {
    width: 100%;
    max-width: 1280px;
    aspect-ratio: 16 / 9;
    background: radial-gradient(circle at 18% 12%, rgba(56,189,248,0.14), transparent 45%),
                radial-gradient(circle at 86% 85%, rgba(167,139,250,0.15), transparent 45%),
                var(--bg);
    border: 1px solid rgba(56, 189, 248, 0.35);
    border-radius: 18px;
    position: relative;
    overflow: hidden;
    box-shadow: 0 28px 80px rgba(0, 0, 0, 0.65);
    display: flex;
    flex-direction: column;
  }
  .stage-header {
    padding: 14px 22px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1px solid var(--border);
    background: rgba(15, 23, 42, 0.72);
    backdrop-filter: blur(10px);
    z-index: 4;
  }
  .brand-pill {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-weight: 700;
    font-size: 14px;
    letter-spacing: 0.01em;
  }
  .act-pill {
    font-size: 12px;
    font-weight: 700;
    color: #7dd3fc;
    background: rgba(56, 189, 248, 0.14);
    border: 1px solid rgba(56, 189, 248, 0.35);
    padding: 4px 10px;
    border-radius: 999px;
  }
  .stage-body {
    flex: 1;
    padding: 20px 24px 74px 24px;
    position: relative;
    display: grid;
    grid-template-columns: 1fr;
    gap: 16px;
    overflow: hidden;
  }
  .stage-body.hero-split {
    grid-template-columns: 1.35fr 0.65fr;
  }
  .scene { display: none; height: 100%; flex-direction: column; gap: 14px; animation: fadeIn 0.35s ease; }
  .scene.active { display: flex; }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }

  .scene-kicker { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.12em; color: var(--accent); }
  .scene-title { font-size: 26px; font-weight: 800; line-height: 1.15; }
  .card {
    background: rgba(15, 23, 42, 0.88);
    border: 1px solid var(--border);
    border-radius: 14px;
    padding: 16px;
  }
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; flex: 1; }
  .grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; flex: 1; }

  /* Terminal */
  .terminal {
    background: #020617;
    border: 1px solid rgba(56, 189, 248, 0.3);
    border-radius: 12px;
    padding: 14px 16px;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 12.5px;
    line-height: 1.55;
    color: #e2e8f0;
    overflow: hidden;
  }
  .term-cmd { color: #38bdf8; font-weight: 700; }
  .term-ok { color: #34d399; }
  .term-warn { color: #fbbf24; }
  .term-dim { color: #64748b; }

  /* File rows & Badges */
  .file-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 6px 10px;
    border-radius: 8px;
    background: rgba(30, 41, 59, 0.55);
    font-size: 12px;
    margin-bottom: 6px;
  }
  .badge {
    font-size: 10.5px;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 999px;
    border: 1px solid transparent;
  }
  .badge.ok { color: #6ee7b7; background: rgba(16, 185, 129, 0.16); border-color: rgba(16, 185, 129, 0.35); }
  .badge.info { color: #7dd3fc; background: rgba(56, 189, 248, 0.16); border-color: rgba(56, 189, 248, 0.35); }
  .badge.purple { color: #ddd6fe; background: rgba(139, 92, 246, 0.2); border-color: rgba(139, 92, 246, 0.4); }
  .badge.amber { color: #fde68a; background: rgba(245, 158, 11, 0.18); border-color: rgba(245, 158, 11, 0.4); }

  /* Kanban 4-Column Board */
  .kanban-col {
    background: rgba(15, 23, 42, 0.82);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 10px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    transition: border-color 0.2s ease, background 0.2s ease;
  }
  .kanban-col.drag-over {
    border-color: var(--accent);
    background: rgba(56, 189, 248, 0.12);
    box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.28);
  }
  .col-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 12px;
    font-weight: 800;
    padding-bottom: 6px;
    border-bottom: 1px solid var(--border);
  }
  .k-card {
    background: #1e293b;
    border: 1px solid rgba(148, 163, 184, 0.28);
    border-radius: 10px;
    padding: 10px;
    font-size: 11.5px;
    cursor: grab;
    transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
  }
  .k-card.spotlight {
    border-color: var(--accent);
    box-shadow: 0 0 22px rgba(56, 189, 248, 0.32);
  }
  .k-card-title { font-weight: 700; margin: 5px 0; color: #f8fafc; line-height: 1.3; }
  .k-card-meta { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 6px; }

  /* Animated Demo Cursor */
  #demo-cursor {
    position: absolute;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: rgba(56, 189, 248, 0.92);
    border: 2px solid #ffffff;
    box-shadow: 0 0 18px rgba(56, 189, 248, 0.85);
    pointer-events: none;
    z-index: 40;
    opacity: 0;
    transition: left 0.75s cubic-bezier(0.22, 1, 0.36, 1), top 0.75s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s ease;
  }

  /* Digital Twin Presenter Dock */
  #twin-dock {
    position: absolute;
    right: 20px;
    bottom: 74px;
    width: 210px;
    height: 210px;
    border-radius: 22px;
    overflow: hidden;
    border: 2px solid rgba(56, 189, 248, 0.7);
    background: linear-gradient(145deg, #1e293b, #0f172a);
    box-shadow: 0 18px 42px rgba(0, 0, 0, 0.65);
    z-index: 30;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    transition: all 0.35s cubic-bezier(0.22, 1, 0.36, 1);
  }
  #twin-dock.circle { border-radius: 50%; width: 185px; height: 185px; }
  #twin-dock.hero {
    position: relative;
    right: auto;
    bottom: auto;
    width: 100%;
    height: 100%;
    border-radius: 16px;
  }
  #twin-dock.hidden { opacity: 0; pointer-events: none; transform: scale(0.85); }
  #twin-video { width: 100%; height: 100%; object-fit: cover; display: none; }
  .twin-placeholder {
    text-align: center;
    padding: 14px;
    color: var(--muted);
    font-size: 11.5px;
    line-height: 1.45;
  }
  .twin-placeholder strong { display: block; color: var(--text); font-size: 13px; margin-bottom: 4px; }
  .twin-badge {
    position: absolute;
    bottom: 8px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(2, 6, 23, 0.82);
    border: 1px solid rgba(56, 189, 248, 0.45);
    color: #e0f2fe;
    font-size: 10px;
    font-weight: 700;
    padding: 2px 9px;
    border-radius: 999px;
    white-space: nowrap;
  }

  /* Teleprompter Caption Bar */
  .caption-bar {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 60px;
    background: rgba(2, 6, 23, 0.9);
    border-top: 1px solid var(--border);
    padding: 10px 24px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    z-index: 20;
  }
  .caption-text { font-size: 13.5px; color: #f8fafc; line-height: 1.35; max-width: 82%; }
  .progress-track {
    position: absolute;
    top: 0;
    left: 0;
    height: 3px;
    background: linear-gradient(90deg, var(--accent), var(--purple), var(--green));
    width: 16.6%;
    transition: width 0.4s ease;
  }
</style>
</head>
<body>

<div class="toolbar">
  <div class="toolbar-group">
    <button class="primary" id="btn-play" onclick="toggleAutoplay()">▶ Play Full 6-Act Showcase</button>
    <button id="btn-tts" onclick="toggleTTS()">🔊 Voiceover: OFF</button>
    <button class="record" id="btn-rec" onclick="toggleRecording()">⏺ Record &amp; Export (.webm)</button>
  </div>
  <div class="toolbar-group">
    <label class="file-btn">🎥 Load Digital Twin (.mp4/.webm)<input type="file" accept="video/*" onchange="loadTwinFile(event)" /></label>
    <button onclick="toggleCamera()">📷 Live Camera</button>
    <button id="btn-dock-mode" onclick="cycleDockMode()">🪟 Dock: Auto PiP</button>
  </div>
  <div class="toolbar-group" id="act-tabs">
    <button class="active-tab" onclick="goAct(0)">1. Install</button>
    <button onclick="goAct(1)">2. Hierarchy</button>
    <button onclick="goAct(2)">3. Kanban D&amp;D</button>
    <button onclick="goAct(3)">4. Plan &amp; Tests</button>
    <button onclick="goAct(4)">5. Code &amp; ROI</button>
    <button onclick="goAct(5)">6. Walkthrough</button>
  </div>
</div>

<div class="stage-wrap" id="stage">
  <div id="demo-cursor"></div>

  <div class="stage-header">
    <div class="brand-pill">🧠 Antigravity Memory Bank <span class="badge info">v1.5 · Substack &amp; YouTube Studio</span></div>
    <div style="display:flex;align-items:center;gap:10px;">
      <span class="badge ok">${stats.doneTasks}/${stats.totalTasks} Tickets Verified</span>
      <span class="act-pill" id="act-badge">ACT 1 / 6 · INSTALLATION</span>
    </div>
  </div>

  <div class="stage-body" id="stage-body">
    <!-- ACT 1: INSTALLATION & 10-POINT CHECKLIST -->
    <div class="scene active" id="act-0">
      <div>
        <div class="scene-kicker">Act 1 · Zero-Restart Setup &amp; Git Worktree Activation</div>
        <div class="scene-title">One Command. 10-Point Baseline. Zero Context Drift.</div>
      </div>
      <div class="grid-2">
        <div class="terminal">
          <div><span class="term-dim">$</span> <span class="term-cmd">npx github:johnny-saigon/antigravity-memory-bank init -y --commit</span></div>
          <div style="margin-top:8px;">🧠 Antigravity Memory Bank — On-the-Fly Initializer</div>
          <div class="term-ok">✓ Git repository &amp; worktree detected (.git pointer resolved)</div>
          <div class="term-ok">✓ Created AGENTS.md (48/50 lines · 0 inline bloat)</div>
          <div class="term-ok">✓ Installed 9 skills (/start, /backlog-plan, /backlog-start, /credits...)</div>
          <div class="term-ok">✓ Configured .agents/hooks.json (SessionStart, PostToolUse, Stop)</div>
          <div class="term-ok">✓ Indexed 17/17 Pre-Authenticated MCP Servers (0 raw secrets leaked)</div>
          <div class="term-ok">✓ Rendered 4-Column Kanban (backlog.html) + 3 Planning Artifacts</div>
          <div style="margin-top:8px;" class="term-warn">⚡ Immediate In-Window Activation — Zero IDE Restart Required!</div>
        </div>
        <div class="card">
          <div style="font-weight:800;font-size:13px;margin-bottom:10px;color:#7dd3fc;">📋 Mandatory Baseline Ingestion Checklist (10/10 Passed)</div>
          <div class="file-row"><span>[✓] 1/10 Repo Topology &amp; Root Hygiene</span><span class="badge ok">0 loose docs</span></div>
          <div class="file-row"><span>[✓] 4/10 API Keys &amp; .env Contracts</span><span class="badge ok">Secrets Masked</span></div>
          <div class="file-row"><span>[✓] 5/10 Active MCP Servers &amp; Plugins</span><span class="badge ok">17/17 + invideo</span></div>
          <div class="file-row"><span>[✓] 6/10 Native model_decision Rules</span><span class="badge ok">7 Rules Valid</span></div>
          <div class="file-row"><span>[✓] 8/10 4-Column Kanban &amp; 3-Artifact Plan</span><span class="badge ok">Synced</span></div>
          <div class="file-row"><span>[✓] 9/10 Lifecycle &amp; Worktree Git Hooks</span><span class="badge ok">Active</span></div>
          <div class="file-row"><span>[✓] 10/10 Token Budget (&lt;150 lines/file)</span><span class="badge ok">0 Violations</span></div>
        </div>
      </div>
    </div>

    <!-- ACT 2: DOCUMENT HIERARCHY -->
    <div class="scene" id="act-1">
      <div>
        <div class="scene-kicker">Act 2 · Progressive Disclosure &amp; Living Specs</div>
        <div class="scene-title">Three-Tier Memory Bank + 4-Pillar Document Hierarchy</div>
      </div>
      <div class="grid-2">
        <div class="card">
          <div style="font-weight:800;font-size:13px;margin-bottom:8px;color:#a78bfa;">🏛️ Three-Tier Memory Hierarchy (~8k vs 150k tokens/turn)</div>
          <div class="file-row"><span>Tier 1 · ~/.gemini/GEMINI.md (Global Policies)</span><span class="badge info">&lt; 50 lines</span></div>
          <div class="file-row"><span>Tier 2 · .agents/rules/*.md (trigger: model_decision)</span><span class="badge purple">On-Demand</span></div>
          <div class="file-row"><span>Tier 3 · AGENTS.md (Lean Root Entrypoint)</span><span class="badge info">48/50 lines</span></div>
          <div style="margin-top:8px;font-size:11px;color:var(--muted);margin-bottom:6px;">PASSIVE OBSERVER MEMORY BANK (&lt; 150 LINES EACH):</div>
          ${mbRows}
        </div>
        <div class="card">
          <div style="font-weight:800;font-size:13px;margin-bottom:8px;color:#34d399;">📚 Canonical Living Documentation (docs/INDEX.md · 4 Pillars)</div>
          <div class="file-row"><span>1. Architecture · LOGICAL / TECHNICAL / SECURITY</span><span class="badge ok">Auto-Harvested</span></div>
          <div class="file-row"><span>2. Design &amp; UX · DESIGN.md / UX_BRIEF / BRAND_BOOK</span><span class="badge ok">Token Synced</span></div>
          <div class="file-row"><span>3. Quality &amp; QA · TEST_PLAN_AND_SUITES / BUG_FIX_RECORDS</span><span class="badge ok">Dual-Test Gate</span></div>
          <div class="file-row"><span>4. Operations · MIGRATION_AND_RELEASE_LOG.md</span><span class="badge ok">Bricks &amp; Releases</span></div>
          <div class="terminal" style="margin-top:10px;">
            <div><span class="term-dim">$</span> <span class="term-cmd">npm run docs:sync &amp;&amp; npm run lint:memory</span></div>
            <div class="term-ok">✅ 10/10 canonical docs synthesized · 0 memory line violations</div>
            <div class="term-dim">Defeats Silent Discard, Broken Frontmatter &amp; Token Bloat Traps</div>
          </div>
        </div>
      </div>
    </div>

    <!-- ACT 3: 0-TOKEN IDEA CAPTURE & 4-COLUMN KANBAN DRAG-AND-DROP -->
    <div class="scene" id="act-2">
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <div>
          <div class="scene-kicker">Act 3 · Zero-Token Capture &amp; Interactive Kanban</div>
          <div class="scene-title">Add Ideas (0 AI Tokens) &amp; Drag-and-Drop Across 4 Columns</div>
        </div>
        <div style="display:flex;gap:8px;">
          <button class="primary" onclick="runKanbanDemoAnimation()">✨ Replay Drag-and-Drop Flow</button>
          <span class="badge ok" id="kanban-status-pill">0 AI TOKENS CAPTURE</span>
        </div>
      </div>
      <div class="grid-4" id="kanban-board">
        <div class="kanban-col" data-col="todo" ondragover="allowDrop(event)" ondrop="dropCard(event, 'todo')">
          <div class="col-head"><span>📥 To-Do / Backlog</span><span class="badge info" id="cnt-todo">1</span></div>
          <div class="k-card spotlight" id="demo-card" draggable="true" ondragstart="dragStart(event)">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span class="badge purple">FEAT-135</span>
              <span class="badge amber">HIGH</span>
            </div>
            <div class="k-card-title">Interactive 16:9 Video Studio &amp; Digital Twin Compositor</div>
            <div class="k-card-meta">
              <span class="badge info" id="card-roi-pill">📐 Stage A: Argon (High)</span>
            </div>
          </div>
        </div>
        <div class="kanban-col" data-col="ready" ondragover="allowDrop(event)" ondrop="dropCard(event, 'ready')">
          <div class="col-head"><span>📐 Ready (Planned)</span><span class="badge purple" id="cnt-ready">1</span></div>
          <div class="k-card">
            <span class="badge purple">FEAT-134</span>
            <div class="k-card-title">Substack &amp; YouTube 6-Act Video Script &amp; Model Guide</div>
            <div class="k-card-meta"><span class="badge ok">⚡ Switch to Neon (-70%)</span></div>
          </div>
        </div>
        <div class="kanban-col" data-col="in_progress" ondragover="allowDrop(event)" ondrop="dropCard(event, 'in_progress')">
          <div class="col-head"><span>🚀 In Progress / QA</span><span class="badge amber" id="cnt-in_progress">1</span></div>
          <div class="k-card">
            <span class="badge purple">FEAT-133</span>
            <div class="k-card-title">Git Worktree Support &amp; Worktree Memory Activation</div>
            <div class="k-card-meta"><span class="badge info">⏳ Running Tests</span></div>
          </div>
        </div>
        <div class="kanban-col" data-col="done" ondragover="allowDrop(event)" ondrop="dropCard(event, 'done')">
          <div class="col-head"><span>✅ Completed (Done)</span><span class="badge ok" id="cnt-done">39</span></div>
          <div class="k-card">
            <span class="badge ok">FEAT-130..132</span>
            <div class="k-card-title">4-Column Kanban &amp; Two-Stage Credit Savings Engine</div>
            <div class="k-card-meta"><span class="badge ok">✓ Verified</span></div>
          </div>
        </div>
      </div>
    </div>

    <!-- ACT 4: IMPLEMENTATION PLAN & 4 PROJECT TESTING IMPERATIVES -->
    <div class="scene" id="act-3">
      <div>
        <div class="scene-kicker">Act 4 · /backlog-plan &amp; Quality Gates</div>
        <div class="scene-title">Implementation Plan &amp; The 4 Project Testing Imperatives</div>
      </div>
      <div class="grid-2">
        <div class="card">
          <div style="font-weight:800;font-size:13px;margin-bottom:8px;color:#7dd3fc;">📐 4-Section implementation_plan.md (Paused for Review)</div>
          <div class="file-row"><span>1. Goal Description</span><span class="badge info">North Star &amp; Scope</span></div>
          <div class="file-row"><span>2. User Review Required</span><span class="badge amber">Trade-offs &amp; Invariants</span></div>
          <div class="file-row"><span>3. Proposed Changes</span><span class="badge purple">[NEW] [MODIFY] Diffs</span></div>
          <div class="file-row" style="border:1px solid var(--green);background:rgba(16,185,129,0.12);"><span><strong>4. Verification Plan (Exact Commands)</strong></span><span class="badge ok">Mandatory Gate</span></div>
          <div class="terminal" style="margin-top:8px;">
            <div><span class="term-cmd">npm run lint:memory</span> <span class="term-dim"># &lt;150 lines &amp; frontmatter</span></div>
            <div><span class="term-cmd">npm run docs:lint</span>   <span class="term-dim"># 10/10 living specs</span></div>
            <div><span class="term-cmd">npm test</span>            <span class="term-dim"># E2E + Contract suites</span></div>
          </div>
        </div>
        <div class="card">
          <div style="font-weight:800;font-size:13px;margin-bottom:8px;color:#34d399;">🧪 4 Non-Negotiable Testing Imperatives Per Project</div>
          <div class="file-row"><span><strong>1. Deterministic Verification Gate</strong><br><small style="color:var(--muted);">Typechecks, linters &amp; unit suites must pass 0 errors</small></span><span class="badge ok">Always</span></div>
          <div class="file-row"><span><strong>2. Mandatory Dual-Test Invariant (BUG-*)</strong><br><small style="color:var(--muted);">Every bug fix requires Unit Non-Regression + E2E Test</small></span><span class="badge amber">BUG_FIX_RECORDS</span></div>
          <div class="file-row"><span><strong>3. Strict Live E2E Closure (Mandate #6)</strong><br><small style="color:var(--muted);">OAuth/API tickets stay in_progress until live HTTP passes</small></span><span class="badge purple">No Mock Closure</span></div>
          <div class="file-row"><span><strong>4. Template Byte-Parity &amp; Brick Contracts</strong><br><small style="color:var(--muted);">scripts/ === templates/scripts/ &amp; contract.spec.ts</small></span><span class="badge info">Zero Drift</span></div>
        </div>
      </div>
    </div>

    <!-- ACT 5: TWO-STAGE MODEL SWITCH & CODING (/backlog-start) -->
    <div class="scene" id="act-4">
      <div>
        <div class="scene-kicker">Act 5 · Two-Stage Split Model Routing &amp; Autonomous Coding</div>
        <div class="scene-title">Switch Model Down on READY → Code in ≤ 8 Tool Turns</div>
      </div>
      <div class="grid-2">
        <div class="card">
          <div style="font-weight:800;font-size:13px;margin-bottom:10px;color:#fbbf24;">💰 Save 55%–80% Credits via Two-Stage Split Routing</div>
          <div class="file-row"><span>Stage A · /backlog-plan (Architecture &amp; Split)</span><span class="badge purple">Gemini 4 Argon (High) · 5x</span></div>
          <div style="text-align:center;font-size:18px;margin:4px 0;color:var(--accent);">⬇ Ticket Promoted to READY (Planned) ⬇</div>
          <div class="file-row" style="border:1px solid var(--green);background:rgba(16,185,129,0.14);"><span><strong>Stage B · /backlog-start (Execute Blueprint)</strong></span><span class="badge ok">Gemini 4 Neon (Med) · 2x</span></div>
          <div class="file-row"><span>External Pool Alternative (Separate Reset Clock)</span><span class="badge info">Claude Sonnet 5.5 (Med)</span></div>
          <div style="margin-top:10px;font-size:12px;color:#6ee7b7;font-weight:700;">✓ Same 100% blueprint fidelity · -55% to -80% lower credit burn</div>
        </div>
        <div class="card">
          <div style="font-weight:800;font-size:13px;margin-bottom:8px;color:#7dd3fc;">✅ Live task.md Execution Checklist (/backlog-start)</div>
          <div class="file-row"><span>[x] Batch read target components (Turn 1)</span><span class="badge ok">Done</span></div>
          <div class="file-row"><span>[x] Implement resolveGitPaths() worktree support (Turn 2)</span><span class="badge ok">Done</span></div>
          <div class="file-row"><span>[x] Author 6-act Substack/YouTube script (Turn 3)</span><span class="badge ok">Done</span></div>
          <div class="file-row"><span>[x] Build 16:9 Studio + invideo-assemble.sh (Turn 4)</span><span class="badge ok">Done</span></div>
          <div class="file-row"><span>[x] Run lint:memory + docs:lint + npm test (Turn 5)</span><span class="badge ok">Done</span></div>
        </div>
      </div>
    </div>

    <!-- ACT 6: WALKTHROUGH & LIVE TEST RESULTS PROOF -->
    <div class="scene" id="act-5">
      <div>
        <div class="scene-kicker">Act 6 · Post-Coding Walkthrough &amp; Verification Proof</div>
        <div class="scene-title">walkthrough.md — Verified Test Results Before Closure</div>
      </div>
      <div class="grid-2">
        <div class="terminal">
          <div><span class="term-dim">$</span> <span class="term-cmd">npm test &amp;&amp; npm run docs:lint</span></div>
          <div style="margin-top:6px;" class="term-ok">✓ Memory Bank Linter: 7/7 files &lt;150 lines · AGENTS.md 48/50 lines</div>
          <div class="term-ok">✓ Template Byte-Parity: scripts/backlog.mjs === templates/scripts/backlog.mjs</div>
          <div class="term-ok">✓ tests/cli-e2e.test.mjs: 17/17 E2E tests PASSED (Worktree + Studio)</div>
          <div class="term-ok">✓ bricks/user-profile/testing/contract.spec.ts: 5/5 PASSED</div>
          <div class="term-ok">✓ docs:lint: 10/10 Canonical Living Docs PASSED</div>
          <div style="margin-top:8px;"><span class="term-dim">$</span> <span class="term-cmd">/start</span> <span class="term-dim"># Auto-runs /clear &amp; /compact pre-flight</span></div>
          <div class="term-warn">🟢 Context reset to ~8k tokens · Ready for next ticket!</div>
        </div>
        <div class="card">
          <div style="font-weight:800;font-size:13px;margin-bottom:10px;color:#34d399;">🚀 Ready to Ship on Substack &amp; YouTube</div>
          <div class="file-row"><span>📦 GitHub Repository</span><span class="badge info">johnny-saigon/antigravity-memory-bank</span></div>
          <div class="file-row"><span>🎬 invideo Multitrack Timeline</span><span class="badge purple">docs/video/invideo-assemble.sh</span></div>
          <div class="file-row"><span>🗣️ Digital Twin Track</span><span class="badge ok">Self-Recorded MP4 or Seedance 2.5</span></div>
          <div class="file-row"><span>⚡ Next Session Command</span><span class="badge amber">/start (0.0 KB Stale History)</span></div>
        </div>
      </div>
    </div>
  </div>

  <!-- Digital Twin Presenter Dock -->
  <div id="twin-dock">
    <video id="twin-video" playsinline muted loop></video>
    <div class="twin-placeholder" id="twin-placeholder">
      <strong>🎥 Digital Twin Dock</strong>
      Drop your self-recorded <code>.mp4</code> or <code>seedance_2_5.r2v</code> clip, or click <b>Live Camera</b> above.
    </div>
    <div class="twin-badge">PRESENTER · DIGITAL TWIN</div>
  </div>

  <!-- Teleprompter Caption Bar -->
  <div class="caption-bar">
    <div class="progress-track" id="progress-bar"></div>
    <div class="caption-text" id="caption-text"></div>
    <div style="font-size:11px;color:var(--muted);font-weight:700;" id="timecode-label">0:00 / 6:30</div>
  </div>
</div>

<script>
const ACTS = [
  {
    badge: 'ACT 1 / 6 · INSTALLATION',
    time: '0:00 / 6:30',
    heroSplit: true,
    caption: 'Run one command — npx github:johnny-saigon/antigravity-memory-bank init — to bootstrap your Three-Tier Memory Bank, worktree git hooks, and 10/10 baseline checklist with zero IDE restart.'
  },
  {
    badge: 'ACT 2 / 6 · DOCUMENT HIERARCHY',
    time: '0:55 / 6:30',
    heroSplit: false,
    caption: 'Tier 1 (<50 lines) + Tier 2 model_decision rules + Tier 3 passive memory-bank (<150 lines) + docs/INDEX.md 4 Living Pillars cut per-turn context from 150k down to ~8k tokens.'
  },
  {
    badge: 'ACT 3 / 6 · 0-TOKEN CAPTURE & KANBAN DRAG-AND-DROP',
    time: '2:00 / 6:30',
    heroSplit: false,
    caption: 'Add ideas offline for 0 AI tokens, then drag-and-drop cards smoothly from To-Do -> Ready (Planned) -> In Progress / QA -> Completed (Done) with live Credit ROI pills.'
  },
  {
    badge: 'ACT 4 / 6 · IMPLEMENTATION PLAN & 4 TESTING IMPERATIVES',
    time: '3:15 / 6:30',
    heroSplit: false,
    caption: '/backlog-plan locks a 4-section implementation_plan.md enforcing 4 project testing imperatives: deterministic lint/test, Dual-Test BUG-* invariant, Mandate #6 live E2E, and byte-parity contracts.'
  },
  {
    badge: 'ACT 5 / 6 · TWO-STAGE MODEL SWITCH & CODING',
    time: '4:30 / 6:30',
    heroSplit: false,
    caption: 'Once promoted to READY, switch your model picker down from Gemini 4 Argon (High) to Gemini 4 Neon (Med) or Claude Sonnet 5.5 to save 55%–80% execution credits during /backlog-start.'
  },
  {
    badge: 'ACT 6 / 6 · WALKTHROUGH & VERIFIED TEST RESULTS',
    time: '5:30 / 6:30',
    heroSplit: true,
    caption: 'After coding, walkthrough.md proves every E2E test, hexagonal contract test, and <150-line budget passed before closure — then /start compacts and resets context for the next ticket.'
  }
];

let currentAct = 0;
let autoplayTimer = null;
let ttsEnabled = false;
let dockMode = 'auto'; // auto | pip | circle | hidden
let mediaRecorder = null;
let recordedChunks = [];

function applyDockLayout() {
  const dock = document.getElementById('twin-dock');
  const stageBody = document.getElementById('stage-body');
  const stage = document.getElementById('stage');
  dock.classList.remove('circle', 'hero', 'hidden');
  stageBody.classList.remove('hero-split');

  if (dockMode === 'hidden') {
    dock.classList.add('hidden');
    if (dock.parentElement !== stage) stage.appendChild(dock);
    return;
  }

  const useHero = dockMode === 'auto' && ACTS[currentAct].heroSplit;
  if (useHero) {
    stageBody.classList.add('hero-split');
    dock.classList.add('hero');
    stageBody.appendChild(dock);
  } else {
    if (dock.parentElement !== stage) stage.appendChild(dock);
    if (dockMode === 'circle') dock.classList.add('circle');
  }
}

function goAct(idx) {
  currentAct = Math.max(0, Math.min(ACTS.length - 1, idx));
  document.querySelectorAll('.scene').forEach((el, i) => el.classList.toggle('active', i === currentAct));
  document.querySelectorAll('#act-tabs button').forEach((btn, i) => btn.classList.toggle('active-tab', i === currentAct));

  const act = ACTS[currentAct];
  document.getElementById('act-badge').textContent = act.badge;
  document.getElementById('caption-text').textContent = act.caption;
  document.getElementById('timecode-label').textContent = act.time;
  document.getElementById('progress-bar').style.width = ((currentAct + 1) / ACTS.length * 100) + '%';

  applyDockLayout();
  if (currentAct === 2) setTimeout(runKanbanDemoAnimation, 350);

  if (ttsEnabled && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(act.caption);
    u.rate = 1.03;
    window.speechSynthesis.speak(u);
  }
}

function toggleAutoplay() {
  const btn = document.getElementById('btn-play');
  if (autoplayTimer) {
    clearInterval(autoplayTimer);
    autoplayTimer = null;
    btn.textContent = '▶ Play Full 6-Act Showcase';
    return;
  }
  btn.textContent = '⏸ Pause Showcase';
  goAct(0);
  autoplayTimer = setInterval(() => {
    if (currentAct < ACTS.length - 1) {
      goAct(currentAct + 1);
    } else {
      clearInterval(autoplayTimer);
      autoplayTimer = null;
      btn.textContent = '▶ Play Full 6-Act Showcase';
    }
  }, 8500);
}

function toggleTTS() {
  ttsEnabled = !ttsEnabled;
  document.getElementById('btn-tts').textContent = ttsEnabled ? '🔊 Voiceover: ON' : '🔊 Voiceover: OFF';
  if (!ttsEnabled && 'speechSynthesis' in window) window.speechSynthesis.cancel();
}

function cycleDockMode() {
  const modes = ['auto', 'pip', 'circle', 'hidden'];
  const labels = { auto: '🪟 Dock: Auto PiP', pip: '🪟 Dock: Rounded PiP', circle: '🪟 Dock: Circle PiP', hidden: '🪟 Dock: Hidden' };
  dockMode = modes[(modes.indexOf(dockMode) + 1) % modes.length];
  document.getElementById('btn-dock-mode').textContent = labels[dockMode];
  applyDockLayout();
}

function loadTwinFile(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const video = document.getElementById('twin-video');
  video.srcObject = null;
  video.src = URL.createObjectURL(file);
  video.style.display = 'block';
  video.muted = false;
  video.play();
  document.getElementById('twin-placeholder').style.display = 'none';
}

async function toggleCamera() {
  const video = document.getElementById('twin-video');
  if (video.srcObject) {
    video.srcObject.getTracks().forEach((t) => t.stop());
    video.srcObject = null;
    video.style.display = 'none';
    document.getElementById('twin-placeholder').style.display = 'block';
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    video.srcObject = stream;
    video.style.display = 'block';
    video.play();
    document.getElementById('twin-placeholder').style.display = 'none';
  } catch (err) {
    alert('Camera access unavailable in this context: ' + err.message);
  }
}

async function toggleRecording() {
  const btn = document.getElementById('btn-rec');
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    mediaRecorder.stop();
    btn.textContent = '⏺ Record & Export (.webm)';
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: true });
    recordedChunks = [];
    mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });
    mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) recordedChunks.push(e.data); };
    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: 'video/webm' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'antigravity-memory-bank-demo.webm';
      a.click();
      stream.getTracks().forEach((t) => t.stop());
    };
    mediaRecorder.start();
    btn.textContent = '⏹ Stop & Save .webm';
  } catch (err) {
    alert('Screen recording cancelled or unsupported: ' + err.message);
  }
}

/* Interactive & Automated Kanban Drag-and-Drop */
function dragStart(ev) {
  ev.dataTransfer.setData('text/plain', ev.target.id);
}
function allowDrop(ev) {
  ev.preventDefault();
  ev.currentTarget.classList.add('drag-over');
}
function dropCard(ev, targetCol) {
  ev.preventDefault();
  document.querySelectorAll('.kanban-col').forEach((c) => c.classList.remove('drag-over'));
  const cardId = ev.dataTransfer ? ev.dataTransfer.getData('text/plain') : 'demo-card';
  moveDemoCard(targetCol, cardId);
}

function moveDemoCard(targetCol, cardId = 'demo-card') {
  const card = document.getElementById(cardId);
  const col = document.querySelector('.kanban-col[data-col="' + targetCol + '"]');
  if (!card || !col) return;
  col.appendChild(card);

  const roi = document.getElementById('card-roi-pill');
  const pill = document.getElementById('kanban-status-pill');
  if (targetCol === 'todo') {
    roi.className = 'badge info';
    roi.textContent = '📐 Stage A: Argon (High)';
    pill.textContent = '📥 TO DO (0 AI TOKENS)';
  } else if (targetCol === 'ready') {
    roi.className = 'badge ok';
    roi.textContent = '⚡ Switch to Neon (-70%)';
    pill.textContent = '📐 READY (PLANNED) — SWITCH MODEL DOWN';
  } else if (targetCol === 'in_progress') {
    roi.className = 'badge amber';
    roi.textContent = '🚀 Coding (/backlog-start)';
    pill.textContent = '🚀 IN PROGRESS / QA';
  } else if (targetCol === 'done') {
    roi.className = 'badge ok';
    roi.textContent = '✓ Verified & Closed';
    pill.textContent = '✅ COMPLETED (DONE)';
  }

  ['todo', 'ready', 'in_progress', 'done'].forEach((c) => {
    const el = document.querySelector('.kanban-col[data-col="' + c + '"]');
    const count = el.querySelectorAll('.k-card').length;
    document.getElementById('cnt-' + c).textContent = c === 'done' ? String(38 + count) : String(count);
  });
}

function runKanbanDemoAnimation() {
  const cursor = document.getElementById('demo-cursor');
  const stageRect = document.getElementById('stage').getBoundingClientRect();
  moveDemoCard('todo');

  const moveCursorTo = (selector) => {
    const target = document.querySelector(selector);
    if (!target) return;
    const r = target.getBoundingClientRect();
    cursor.style.opacity = '1';
    cursor.style.left = (r.left - stageRect.left + r.width * 0.5 - 12) + 'px';
    cursor.style.top = (r.top - stageRect.top + 85) + 'px';
  };

  setTimeout(() => moveCursorTo('.kanban-col[data-col="todo"]'), 200);
  setTimeout(() => {
    document.querySelector('.kanban-col[data-col="ready"]').classList.add('drag-over');
    moveCursorTo('.kanban-col[data-col="ready"]');
  }, 1400);
  setTimeout(() => {
    document.querySelector('.kanban-col[data-col="ready"]').classList.remove('drag-over');
    moveDemoCard('ready');
  }, 2200);
  setTimeout(() => {
    document.querySelector('.kanban-col[data-col="in_progress"]').classList.add('drag-over');
    moveCursorTo('.kanban-col[data-col="in_progress"]');
  }, 3600);
  setTimeout(() => {
    document.querySelector('.kanban-col[data-col="in_progress"]').classList.remove('drag-over');
    moveDemoCard('in_progress');
  }, 4400);
  setTimeout(() => {
    cursor.style.opacity = '0';
  }, 5400);
}

goAct(0);
</script>
</body>
</html>
`;
}

function buildInvideoAssembleScript() {
  return `#!/usr/bin/env bash
# Antigravity Memory Bank — invideo Multitrack Timeline Assembly Helper
# Implements /hyperframes-to-invideo + /invideo-generate (Seedance 2.5 Digital Twin + ElevenLabs TTS/Music/SFX)

set -euo pipefail

echo "🎬 Antigravity Memory Bank — invideo Multitrack Assembly"
echo "1. Verify invideo CLI authentication:"
if ! command -v invideo >/dev/null 2>&1; then
  echo "ℹ️  invideo CLI not installed globally. Install with: npm install -g invideo (or brew install invideoio/tap/invideo)"
  echo "   Fallback: npx -y invideo@latest auth status"
  exit 0
fi

invideo auth status

cat <<'EOF'

Next Steps (Interactive invideo Timeline Workflow):
1. Record or export your 6-Act screen choreography from docs/video/memory-bank-showcase-studio.html (.webm / .mp4).
2. Upload your screen recording & self-recorded Digital Twin video to invideo:
   invideo media upload ./antigravity-memory-bank-demo.webm
   invideo media upload ./my-digital-twin.mp4
3. (Optional) Generate a lip-synced Digital Twin intro with Seedance 2.5 (.r2v) — price first with --dry-run:
   invideo gen models --query "seedance"
   invideo gen run seedance_2_5.r2v --dry-run --prompt "Presenter @Image1 speaks to camera: \\"One command gives Antigravity permanent memory.\\" Natural desk lighting. Preserve: presenter identity, background, and framing."
4. Generate ElevenLabs voice-over, tactile UI SFX (elevenlabs_sfx), and ducked instrumental music:
   invideo gen models --query "elevenlabs"
5. Lay out Track V1 (Screen Choreography), Track V2 (Digital Twin Hero/PiP), Track V3 (2-3 word callouts), and Audio Buses, then export for Substack & YouTube!
EOF
`;
}

function main() {
  fs.mkdirSync(VIDEO_DIR, { recursive: true });
  const stats = readLiveStats();

  const studioPath = path.join(VIDEO_DIR, 'memory-bank-showcase-studio.html');
  const html = buildStudioHtml(stats);
  fs.writeFileSync(studioPath, html, 'utf8');

  const scriptPath = path.join(VIDEO_DIR, 'invideo-assemble.sh');
  fs.writeFileSync(scriptPath, buildInvideoAssembleScript(), 'utf8');
  fs.chmodSync(scriptPath, 0o755);

  if (process.env.AGY_BRAIN_DIR && fs.existsSync(process.env.AGY_BRAIN_DIR)) {
    const brainStudioPath = path.join(process.env.AGY_BRAIN_DIR, 'memory-bank-showcase-studio.html');
    fs.writeFileSync(brainStudioPath, html, 'utf8');
    console.log(`🎬 Mirrored Studio to Brain Review Pane: file://${brainStudioPath}`);
  }

  console.log(`✅ Generated 16:9 Broadcast Studio: file://${studioPath}`);
  console.log(`✅ Generated invideo Timeline Helper: file://${scriptPath}`);
}

main();
