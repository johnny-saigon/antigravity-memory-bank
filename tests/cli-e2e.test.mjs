/**
 * Antigravity Memory Bank — Zero-Dependency E2E CLI & Template Parity Test Suite
 *
 * Exercises:
 *  - FEAT-112: Byte-identity parity between scripts/backlog.mjs and templates/scripts/backlog.mjs
 *              (plus negative test verifying lint-memory.mjs fails on divergence)
 *  - FEAT-111: Full CLI lifecycle (init, upgrade, sync, export, uninstall) in an isolated
 *              temporary repository and hermetic HOME directory, asserting 100% preservation
 *              of custom memory-bank/*.md domain files across upgrades.
 */

import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync, execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const CLI_PATH = path.join(REPO_ROOT, 'bin', 'cli.mjs');
const LINTER_PATH = path.join(REPO_ROOT, 'scripts', 'lint-memory.mjs');

describe('FEAT-112: Upstream Template Byte-Parity Verification', () => {
  test('scripts/backlog.mjs and templates/scripts/backlog.mjs are byte-identical', () => {
    const srcBuf = fs.readFileSync(path.join(REPO_ROOT, 'scripts', 'backlog.mjs'));
    const tplBuf = fs.readFileSync(path.join(REPO_ROOT, 'templates', 'scripts', 'backlog.mjs'));
    assert.equal(
      Buffer.compare(srcBuf, tplBuf),
      0,
      'scripts/backlog.mjs and templates/scripts/backlog.mjs must be 100% byte-identical'
    );
  });

  test('skills/msprint/SKILL.md and .agents/skills/msprint/SKILL.md are byte-identical', () => {
    const srcBuf = fs.readFileSync(path.join(REPO_ROOT, 'skills', 'msprint', 'SKILL.md'));
    const agentBuf = fs.readFileSync(path.join(REPO_ROOT, '.agents', 'skills', 'msprint', 'SKILL.md'));
    assert.equal(
      Buffer.compare(srcBuf, agentBuf),
      0,
      'skills/msprint/SKILL.md and .agents/skills/msprint/SKILL.md must be byte-identical'
    );
  });

  test('scripts/lint-memory.mjs fails with non-zero exit code when backlog.mjs and template diverge', () => {
    const tmpAuditDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-parity-test-'));
    try {
      fs.mkdirSync(path.join(tmpAuditDir, 'memory-bank'), { recursive: true });
      fs.mkdirSync(path.join(tmpAuditDir, 'scripts'), { recursive: true });
      fs.mkdirSync(path.join(tmpAuditDir, 'templates', 'scripts'), { recursive: true });

      fs.writeFileSync(path.join(tmpAuditDir, 'memory-bank', 'activeContext.md'), '# Active Context\n- Clean\n');
      fs.writeFileSync(path.join(tmpAuditDir, 'scripts', 'backlog.mjs'), '// version A\nconsole.log("A");\n');
      fs.writeFileSync(path.join(tmpAuditDir, 'templates', 'scripts', 'backlog.mjs'), '// version B\nconsole.log("B");\n');

      let failed = false;
      let stderrOutput = '';
      try {
        execFileSync(process.execPath, [LINTER_PATH], {
          cwd: tmpAuditDir,
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'pipe']
        });
      } catch (err) {
        failed = true;
        stderrOutput = String(err.stderr || '') + String(err.stdout || '');
      }

      assert.equal(failed, true, 'lint-memory.mjs must fail when scripts/backlog.mjs and templates/scripts/backlog.mjs diverge');
      assert.match(stderrOutput, /Template parity violation/);
    } finally {
      fs.rmSync(tmpAuditDir, { recursive: true, force: true });
    }
  });

  test('scripts/lint-memory.mjs fails on Broken Frontmatter Trap (camelCase modelDecision or missing frontmatter) and Token Bloat Trap (>50 line AGENTS.md)', () => {
    const tmpTrapDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-trap-test-'));
    try {
      fs.mkdirSync(path.join(tmpTrapDir, 'memory-bank'), { recursive: true });
      fs.mkdirSync(path.join(tmpTrapDir, '.agents', 'rules'), { recursive: true });

      fs.writeFileSync(path.join(tmpTrapDir, 'memory-bank', 'activeContext.md'), '# Active Context\n- Clean\n');
      fs.writeFileSync(
        path.join(tmpTrapDir, '.agents', 'rules', 'broken-rule.md'),
        '---\ntrigger: modelDecision\ndescription: "CamelCase trigger trap"\n---\n# Broken Rule\n'
      );
      fs.writeFileSync(
        path.join(tmpTrapDir, 'AGENTS.md'),
        '# Root AGENTS\n- Inline bloat: @[Brief](memory-bank/activeContext.md)\n'
      );

      let failed = false;
      let combinedOut = '';
      try {
        execFileSync(process.execPath, [LINTER_PATH], {
          cwd: tmpTrapDir,
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'pipe']
        });
      } catch (err) {
        failed = true;
        combinedOut = String(err.stderr || '') + String(err.stdout || '');
      }

      assert.equal(failed, true, 'lint-memory.mjs must fail on Broken Frontmatter Trap and Token Bloat Trap');
      assert.match(combinedOut, /Broken Frontmatter Trap/);
      assert.match(combinedOut, /Token Bloat Trap/);
    } finally {
      fs.rmSync(tmpTrapDir, { recursive: true, force: true });
    }
  });
});

describe('FEAT-111: Zero-Dependency E2E CLI Lifecycle (init, upgrade, sync, export, uninstall)', () => {
  let tmpRoot;
  let tmpHome;
  let tmpRepo;
  let mockBrainDir;
  let testEnv;

  before(() => {
    tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-mb-e2e-'));
    tmpHome = path.join(tmpRoot, 'home');
    tmpRepo = path.join(tmpRoot, 'acme-saas');
    mockBrainDir = path.join(tmpHome, '.gemini', 'antigravity', 'brain', 'e2e-test-cid-0001');

    // 1. Setup hermetic HOME with Tier 1 GEMINI.md, MCP config, and brain transcript
    fs.mkdirSync(path.join(tmpHome, '.gemini', 'config'), { recursive: true });
    fs.mkdirSync(path.join(mockBrainDir, '.system_generated', 'logs'), { recursive: true });

    fs.writeFileSync(
      path.join(tmpHome, '.gemini', 'GEMINI.md'),
      '# Tier 1 Global Config\n- Strict TypeScript and Conventional Commits.\n'
    );
    fs.writeFileSync(
      path.join(tmpHome, '.gemini', 'config', 'mcp_config.json'),
      JSON.stringify(
        {
          mcpServers: {
            github: {
              command: 'npx',
              args: ['@modelcontextprotocol/server-github'],
              env: { GITHUB_TOKEN_PATH: '~/.github_token' }
            }
          }
        },
        null,
        2
      )
    );
    fs.writeFileSync(path.join(tmpHome, '.github_token'), 'ghp_mock_token_do_not_expose_123456\n');

    // 2. Setup temporary Git repository with package.json, .env.example, and existing BACKLOG.md
    fs.mkdirSync(path.join(tmpRepo, 'src'), { recursive: true });
    fs.mkdirSync(path.join(tmpRepo, 'docs'), { recursive: true });

    fs.writeFileSync(
      path.join(tmpRepo, 'package.json'),
      JSON.stringify(
        {
          name: 'acme-saas',
          version: '0.1.0',
          description: 'Multi-tenant AI workflow platform',
          dependencies: {
            next: '^14.2.0',
            react: '^18.3.0',
            fastify: '^4.28.0'
          },
          scripts: {
            test: 'node -e "process.exit(0)"'
          }
        },
        null,
        2
      ) + '\n'
    );

    fs.writeFileSync(
      path.join(tmpRepo, '.env.example'),
      'PORT=4100\nDATABASE_URL=postgresql://localhost:5432/acme\nPUBLIC_API_URL=http://localhost:4100\n'
    );

    fs.writeFileSync(
      path.join(tmpRepo, 'docs', 'BACKLOG.md'),
      '# Acme SaaS Backlog\n\n- [ ] **[FEAT-201]** Implement OAuth2 PKCE Login Flow\n- [x] **[FEAT-200]** Initial Fastify API Skeleton\n'
    );

    // Reference tmpRepo inside mock brain transcript so findTargetBrainDirs matches mockBrainDir
    fs.writeFileSync(
      path.join(mockBrainDir, '.system_generated', 'logs', 'transcript.jsonl'),
      JSON.stringify({
        type: 'USER_INPUT',
        content: `Working on ${tmpRepo}/src/index.ts to implement multi-tenant Fastify API on port 4100.`
      }) + '\n'
    );

    testEnv = {
      ...process.env,
      HOME: tmpHome,
      USERPROFILE: tmpHome,
      GIT_AUTHOR_NAME: 'Antigravity E2E',
      GIT_AUTHOR_EMAIL: 'e2e@antigravity.local',
      GIT_COMMITTER_NAME: 'Antigravity E2E',
      GIT_COMMITTER_EMAIL: 'e2e@antigravity.local'
    };

    execSync('git init -b main && git add -A && git commit -m "feat(init): bootstrap acme-saas repo"', {
      cwd: tmpRepo,
      env: testEnv,
      stdio: 'ignore'
    });
  });

  after(() => {
    if (tmpRoot && fs.existsSync(tmpRoot)) {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  test('1. init: bootstraps Three-Tier Memory Bank, hooks, backlog, and passes 10/10 checklist', () => {
    const output = execFileSync(process.execPath, [CLI_PATH, 'init', tmpRepo, '-y', '--commit'], {
      cwd: tmpRepo,
      env: testEnv,
      encoding: 'utf8'
    });

    assert.match(output, /Mandatory Baseline Ingestion & Verification Checklist \(10\/10 Passed\)/);

    const expectedMemoryFiles = [
      'projectbrief.md',
      'productContext.md',
      'systemPatterns.md',
      'infrastructureInvariants.md',
      'integrationsAndCustomizations.md',
      'activeContext.md',
      'progress.md'
    ];
    for (const file of expectedMemoryFiles) {
      const fullPath = path.join(tmpRepo, 'memory-bank', file);
      assert.equal(fs.existsSync(fullPath), true, `Missing memory-bank/${file} after init`);
      const lines = fs.readFileSync(fullPath, 'utf8').split('\n').length;
      assert.ok(lines < 150, `memory-bank/${file} exceeded 150 lines (${lines})`);
    }

    // Verify AGENTS.md includes Strict End-to-End Verification Before Closure, is <= 50 lines, and has 0 inline @[...](memory-bank/...) bloat
    const agentsMd = fs.readFileSync(path.join(tmpRepo, 'AGENTS.md'), 'utf8');
    assert.match(agentsMd, /Strict End-to-End Verification Before Closure/);
    assert.ok(agentsMd.trimEnd().split('\n').length <= 50, 'Root AGENTS.md must be strictly <= 50 lines');
    assert.equal(/@\[[^\]]+\]\(memory-bank\/[^)]+\)/.test(agentsMd), false, 'Root AGENTS.md must not inline @[...](memory-bank/...)');

    // Verify progressive-disclosure .agents/rules/*.md files exist with valid snake_case trigger: model_decision frontmatter
    for (const ruleFile of ['infra.md', 'negative-constraints.md', 'brick-governance.md', 'docs-living-specs.md', 'memory-architecture.md', 'memory-integrations.md', 'memory-sprint-context.md']) {
      const rulePath = path.join(tmpRepo, '.agents', 'rules', ruleFile);
      assert.equal(fs.existsSync(rulePath), true, `Expected .agents/rules/${ruleFile} to exist`);
      const ruleContent = fs.readFileSync(rulePath, 'utf8');
      assert.match(ruleContent, /^---\n[\s\S]*?trigger:\s*model_decision[\s\S]*?description:\s*".+"[\s\S]*?\n---/, `.agents/rules/${ruleFile} must have valid model_decision frontmatter`);
    }

    // Verify all 10 Canonical Living Documentation Hierarchy files are created on init (`FEAT-121`)
    for (const livingRel of [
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
    ]) {
      assert.equal(fs.existsSync(path.join(tmpRepo, livingRel)), true, `Expected ${livingRel} to exist after init`);
    }

    // Verify progressive greenfield auto-fill when a BUG-* or FEAT-* ticket is completed via scripts/backlog.mjs
    execFileSync(
      process.execPath,
      [path.join(tmpRepo, 'scripts', 'backlog.mjs'), 'add', 'Fix OAuth Callback Nonce Race', '--id', 'BUG-205', '--type', 'bug', '--desc', 'Resolved nonce race condition in callback verifier'],
      { cwd: tmpRepo, env: testEnv, encoding: 'utf8' }
    );
    execFileSync(
      process.execPath,
      [path.join(tmpRepo, 'scripts', 'backlog.mjs'), 'done', 'BUG-205'],
      { cwd: tmpRepo, env: testEnv, encoding: 'utf8' }
    );
    const bugDocContent = fs.readFileSync(path.join(tmpRepo, 'docs', 'quality', 'BUG_FIX_RECORDS.md'), 'utf8');
    assert.match(bugDocContent, /BUG-205/, 'Expected BUG-205 to progressively populate docs/quality/BUG_FIX_RECORDS.md');
    assert.match(bugDocContent, /Fix OAuth Callback Nonce Race/);

    // Verify docs/BRICK_ARCHITECTURE_GUIDE.md is installed on init and documents the 3-Tier Pluggable UX/UI Architecture
    const brickGuidePath = path.join(tmpRepo, 'docs', 'BRICK_ARCHITECTURE_GUIDE.md');
    assert.equal(fs.existsSync(brickGuidePath), true, 'Expected docs/BRICK_ARCHITECTURE_GUIDE.md to be installed on init');
    const brickGuideContent = fs.readFileSync(brickGuidePath, 'utf8');
    assert.match(brickGuideContent, /Tier A — Headless State & Behavior Hooks/);
    assert.match(brickGuideContent, /Tier B — Token-Driven Default Shell/);
    assert.match(brickGuideContent, /Tier C — Host Brand Adapter/);
    assert.match(brickGuideContent, /Bonus: How to Plug in a Brand New UX\/UI Redesign Later/);

    // Verify all 11 standalone m* skills & lifecycle hooks installed
    assert.equal(fs.existsSync(path.join(tmpRepo, '.agents', 'hooks.json')), true);
    for (const sk of ['minit', 'mstart', 'msync', 'mclear', 'mcontext', 'mbacklog', 'mplan', 'msprint', 'mdocs', 'morganize', 'mbrick']) {
      assert.equal(fs.existsSync(path.join(tmpRepo, '.agents', 'skills', sk, 'SKILL.md')), true, `Expected .agents/skills/${sk}/SKILL.md to exist`);
    }

    // Verify CLI flags for --context, --credits, --usage, --effort, --clear work deterministically
    const ctxOut = execFileSync(process.execPath, [path.join(tmpRepo, 'scripts', 'lint-memory.mjs'), '--context'], { cwd: tmpRepo, env: testEnv, encoding: 'utf8' });
    assert.match(ctxOut, /Memory Bank Active Context & Rule Discovery Inspector/);
    const credOut = execFileSync(process.execPath, [path.join(tmpRepo, 'scripts', 'lint-memory.mjs'), '--credits'], { cwd: tmpRepo, env: testEnv, encoding: 'utf8' });
    assert.match(credOut, /Memory Bank Credit Drain & Token Protection Audit/);
    const effOut = execFileSync(process.execPath, [path.join(tmpRepo, 'scripts', 'lint-memory.mjs'), '--effort', 'low'], { cwd: tmpRepo, env: testEnv, encoding: 'utf8' });
    assert.match(effOut, /Reasoning Effort Profile Set: LOW/);

    // Verify backlog adapted from docs/BACKLOG.md and Review pane HTML + 3 Planning Mode artifacts rendered
    const backlogData = JSON.parse(fs.readFileSync(path.join(tmpRepo, 'docs', 'backlog.json'), 'utf8'));
    assert.ok(backlogData.tasks.some((t) => t.id === 'FEAT-201'), 'Expected FEAT-201 to be adapted into docs/backlog.json');
    assert.equal(fs.existsSync(path.join(tmpRepo, 'docs', 'backlog.html')), true);
    assert.equal(fs.existsSync(path.join(tmpRepo, 'docs', 'planning', 'task.md')), true);
    assert.equal(fs.existsSync(path.join(tmpRepo, 'docs', 'planning', 'implementation_plan.md')), true);
    assert.equal(fs.existsSync(path.join(tmpRepo, 'docs', 'planning', 'walkthrough.md')), true);
    assert.equal(fs.existsSync(path.join(mockBrainDir, 'backlog.html')), true);
    assert.equal(fs.existsSync(path.join(mockBrainDir, 'task.md')), true);
    assert.equal(fs.existsSync(path.join(mockBrainDir, 'implementation_plan.md')), true);
    assert.equal(fs.existsSync(path.join(mockBrainDir, 'walkthrough.md')), true);

    const implPlan = fs.readFileSync(path.join(tmpRepo, 'docs', 'planning', 'implementation_plan.md'), 'utf8');
    assert.match(implPlan, /## 1\. Goal Description/);
    assert.match(implPlan, /## 2\. User Review Required/);
    assert.match(implPlan, /## 3\. Proposed Changes/);
    assert.match(implPlan, /## 4\. Verification Plan/);

    // Verify Mandatory Plan-to-Backlog Ticket Creation & Atomic Splitting (`plan "<title>" --split` & `split <ID>`)
    const planCreateOut = execFileSync(
      process.execPath,
      [
        path.join(tmpRepo, 'scripts', 'backlog.mjs'),
        'plan',
        'Multi-Phase Billing & Webhook Overhaul',
        '--split',
        'Phase 1: Stripe Webhook Verifier|Phase 2: Invoice Ledger UI'
      ],
      { cwd: tmpRepo, env: testEnv, encoding: 'utf8' }
    );
    assert.match(planCreateOut, /Auto-created backlog ticket \[FEAT-\d+\]/);
    assert.match(planCreateOut, /Split \[FEAT-\d+\] into 2 atomic sub-ticket\(s\)/);
    const afterSplitBacklog = JSON.parse(fs.readFileSync(path.join(tmpRepo, 'docs', 'backlog.json'), 'utf8'));
    const parentTicket = afterSplitBacklog.tasks.find((t) => t.title === 'Multi-Phase Billing & Webhook Overhaul');
    assert.ok(parentTicket, 'Expected parent ticket to be created in docs/backlog.json during /plan');
    const splitChildren = afterSplitBacklog.tasks.filter((t) => t.parentId === parentTicket.id);
    assert.equal(splitChildren.length, 2, 'Expected 2 atomic child tickets linked via parentId in docs/backlog.json');
  });

  test('2. upgrade: 100% preserves custom memory-bank/*.md domain files while upgrading AGENTS.md and skills', () => {
    const customBrief = '# Acme SaaS — Custom Domain Brief\n\n## Core Invariant\n- Custom tenant isolation rule #42.\n';
    const customPatterns = '# Acme SaaS — Custom System Patterns\n\n## Event Bus\n- Uses custom NATS JetStream topology.\n';
    const customExtraFile = '# Acme SaaS — Custom Billing Domain\n\n- Usage-based metered billing schema.\n';

    fs.writeFileSync(path.join(tmpRepo, 'memory-bank', 'projectbrief.md'), customBrief, 'utf8');
    fs.writeFileSync(path.join(tmpRepo, 'memory-bank', 'systemPatterns.md'), customPatterns, 'utf8');
    fs.writeFileSync(path.join(tmpRepo, 'memory-bank', 'customBilling.md'), customExtraFile, 'utf8');

    // Simulate legacy AGENTS.md missing the Strict End-to-End Verification Before Closure mandate
    const legacyAgents = fs
      .readFileSync(path.join(tmpRepo, 'AGENTS.md'), 'utf8')
      .replace(/^.*Strict End-to-End Verification Before Closure.*\n?/m, '');
    fs.writeFileSync(path.join(tmpRepo, 'AGENTS.md'), legacyAgents, 'utf8');

    const output = execFileSync(process.execPath, [CLI_PATH, 'upgrade', tmpRepo, '-y'], {
      cwd: tmpRepo,
      env: testEnv,
      encoding: 'utf8'
    });

    assert.match(output, /Mandatory Baseline Ingestion & Verification Checklist \(10\/10 Passed\)/);

    // Assert 100% byte-for-byte preservation of custom domain memory files
    assert.equal(
      fs.readFileSync(path.join(tmpRepo, 'memory-bank', 'projectbrief.md'), 'utf8'),
      customBrief,
      'memory-bank/projectbrief.md must be 100% preserved during upgrade'
    );
    assert.equal(
      fs.readFileSync(path.join(tmpRepo, 'memory-bank', 'systemPatterns.md'), 'utf8'),
      customPatterns,
      'memory-bank/systemPatterns.md must be 100% preserved during upgrade'
    );
    assert.equal(
      fs.readFileSync(path.join(tmpRepo, 'memory-bank', 'customBilling.md'), 'utf8'),
      customExtraFile,
      'Custom memory-bank/customBilling.md must be 100% preserved during upgrade'
    );

    // Assert AGENTS.md had Strict End-to-End Verification Before Closure restored
    const upgradedAgents = fs.readFileSync(path.join(tmpRepo, 'AGENTS.md'), 'utf8');
    assert.match(upgradedAgents, /Strict End-to-End Verification Before Closure/);
  });

  test('3. sync: indexes new .env keys with secret redaction and syncs recent git commits', () => {
    fs.writeFileSync(
      path.join(tmpRepo, '.env'),
      'STRIPE_SECRET_KEY=sk_live_ultra_secret_value_999999\nNEXT_PUBLIC_APP_URL=https://acme.example.com\n',
      'utf8'
    );
    fs.writeFileSync(path.join(tmpRepo, '.gitignore'), '.env\ndocs/backlog.html\nmemory-backups/\n', 'utf8');

    execSync('git add .gitignore && git commit -m "feat(billing): add Stripe webhook handler"', {
      cwd: tmpRepo,
      env: testEnv,
      stdio: 'ignore'
    });

    execFileSync(process.execPath, [CLI_PATH, 'sync', tmpRepo], {
      cwd: tmpRepo,
      env: testEnv,
      encoding: 'utf8'
    });

    const integrationsMd = fs.readFileSync(
      path.join(tmpRepo, 'memory-bank', 'integrationsAndCustomizations.md'),
      'utf8'
    );
    assert.match(integrationsMd, /STRIPE_SECRET_KEY/);
    assert.match(integrationsMd, /NEXT_PUBLIC_APP_URL/);
    assert.equal(
      integrationsMd.includes('sk_live_ultra_secret_value_999999'),
      false,
      'Raw secret literal must NEVER be written to memory-bank/integrationsAndCustomizations.md'
    );
    assert.equal(
      integrationsMd.includes('ghp_mock_token_do_not_expose_123456'),
      false,
      'Host token secret literal must NEVER be written to memory-bank/integrationsAndCustomizations.md'
    );

    const activeContextMd = fs.readFileSync(path.join(tmpRepo, 'memory-bank', 'activeContext.md'), 'utf8');
    assert.match(activeContextMd, /feat\(billing\): add Stripe webhook handler/);
  });

  test('3b. organize: relocates loose root specs to docs/, classifies custom nested docs, harvests README/memory-bank, extracts deep routes/schemas, and rewrites links', () => {
    fs.writeFileSync(path.join(tmpRepo, 'UX_BRIEF.md'), '# Acme UX Brief\n- Glassmorphic dark mode.\n', 'utf8');
    fs.writeFileSync(path.join(tmpRepo, 'DESIGN.md'), '# Acme Design System\n- Primary token #0EA5E9.\n', 'utf8');
    fs.writeFileSync(path.join(tmpRepo, 'CLAUDE.md'), '# See AGENTS.md\n\nFollow the instructions in AGENTS.md.\n', 'utf8');
    fs.writeFileSync(path.join(tmpRepo, '.DS_Store'), 'macos-clutter', 'utf8');
    fs.writeFileSync(path.join(tmpRepo, 'skills-lock.json'), '{}', 'utf8');

    // FEAT-122: Seed custom-named nested docs (`docs/specs/STRIPE_BILLING_API.md` & `docs/guides/OAUTH_SECURITY_FLOW.md`)
    fs.mkdirSync(path.join(tmpRepo, 'docs', 'specs'), { recursive: true });
    fs.mkdirSync(path.join(tmpRepo, 'docs', 'guides'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpRepo, 'docs', 'specs', 'STRIPE_BILLING_API.md'),
      '# Stripe Billing Webhook & Database Endpoint Spec\n\n## API Endpoints\n- POST /api/webhooks/stripe processes PostgreSQL billing events.\n',
      'utf8'
    );
    fs.writeFileSync(
      path.join(tmpRepo, 'docs', 'guides', 'OAUTH_SECURITY_FLOW.md'),
      '# OAuth2 PKCE & GDPR Security Guide\n\n## Authentication & Token Revocation\n- Enforces PKCE authorization_code and Apple 5.1.1(v) revocation.\n',
      'utf8'
    );

    // FEAT-122: Seed Next.js App Router API route (`app/api/billing/route.ts`) & SQL schema (`db/001_billing.sql`)
    fs.mkdirSync(path.join(tmpRepo, 'app', 'api', 'billing'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpRepo, 'app', 'api', 'billing', 'route.ts'),
      'export async function GET() { return Response.json({ ok: true }); }\nexport async function POST() { return Response.json({ created: true }); }\n',
      'utf8'
    );
    fs.mkdirSync(path.join(tmpRepo, 'db'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpRepo, 'db', '001_billing.sql'),
      'CREATE TABLE IF NOT EXISTS tenant_invoices (id UUID PRIMARY KEY, amount_cents INT NOT NULL);\n',
      'utf8'
    );

    fs.writeFileSync(
      path.join(tmpRepo, 'README.md'),
      '# Acme SaaS\n\nSee [UX Brief](UX_BRIEF.md), [Design Spec](./DESIGN.md), and [Stripe Spec](docs/specs/STRIPE_BILLING_API.md).\n\n## Domain Workflow Overview\n- Multi-tenant bounded context with automated invoice reconciliation.\n',
      'utf8'
    );

    const orgOut = execFileSync(process.execPath, [CLI_PATH, 'organize', tmpRepo], {
      cwd: tmpRepo,
      env: testEnv,
      encoding: 'utf8'
    });

    assert.match(orgOut, /0 loose root docs/);
    assert.equal(fs.existsSync(path.join(tmpRepo, 'UX_BRIEF.md')), false, 'UX_BRIEF.md must be moved out of root');
    assert.equal(fs.existsSync(path.join(tmpRepo, 'DESIGN.md')), false, 'DESIGN.md must be moved out of root');
    assert.equal(fs.existsSync(path.join(tmpRepo, 'docs', 'design', 'DESIGN.md')), true, 'docs/design/DESIGN.md must exist');
    assert.equal(fs.existsSync(path.join(tmpRepo, 'docs', 'design', 'UX_BRIEF.md')), true, 'docs/design/UX_BRIEF.md must exist');
    assert.equal(fs.existsSync(path.join(tmpRepo, 'docs', 'design', 'BRAND_BOOK.md')), true, 'docs/design/BRAND_BOOK.md must exist');
    assert.equal(fs.existsSync(path.join(tmpRepo, 'docs', 'archive', 'UX_BRIEF.md')), true, 'docs/archive/UX_BRIEF.md must preserve original legacy file');
    assert.equal(fs.existsSync(path.join(tmpRepo, 'docs', 'archive', 'DESIGN.md')), true, 'docs/archive/DESIGN.md must preserve original legacy file');
    assert.equal(fs.existsSync(path.join(tmpRepo, 'docs', 'archive', 'STRIPE_BILLING_API.md')), true, 'Custom nested STRIPE_BILLING_API.md must be archived after classification');
    assert.equal(fs.existsSync(path.join(tmpRepo, 'docs', 'archive', 'OAUTH_SECURITY_FLOW.md')), true, 'Custom nested OAUTH_SECURITY_FLOW.md must be archived after classification');
    assert.match(fs.readFileSync(path.join(tmpRepo, 'docs', 'design', 'UX_BRIEF.md'), 'utf8'), /Glassmorphic dark mode/, 'Zero content loss when consolidating UX_BRIEF.md');
    const designMdContent = fs.readFileSync(path.join(tmpRepo, 'docs', 'design', 'DESIGN.md'), 'utf8');
    assert.match(designMdContent, /Primary token #0EA5E9/, 'Zero content loss when consolidating DESIGN.md into docs/design/DESIGN.md');
    assert.match(designMdContent, /Glassmorphic dark mode/, 'docs/design/DESIGN.md must also cross-harvest UX_BRIEF.md and BRAND_BOOK.md specifications');

    // FEAT-122 assertions: custom nested docs classified into TECHNICAL_ARCHITECTURE.md and SECURITY_AND_COMPLIANCE.md
    const techArchContent = fs.readFileSync(path.join(tmpRepo, 'docs', 'architecture', 'TECHNICAL_ARCHITECTURE.md'), 'utf8');
    assert.match(techArchContent, /POST \/api\/webhooks\/stripe/, 'Expected STRIPE_BILLING_API.md to be classified into TECHNICAL_ARCHITECTURE.md');
    assert.match(techArchContent, /\/api\/billing/, 'Expected Next.js App Router app/api/billing/route.ts to be discovered in TECHNICAL_ARCHITECTURE.md');
    assert.match(techArchContent, /table tenant_invoices/, 'Expected SQL CREATE TABLE tenant_invoices to be discovered in TECHNICAL_ARCHITECTURE.md');

    const secArchContent = fs.readFileSync(path.join(tmpRepo, 'docs', 'architecture', 'SECURITY_AND_COMPLIANCE.md'), 'utf8');
    assert.match(secArchContent, /PKCE authorization_code/, 'Expected OAUTH_SECURITY_FLOW.md to be classified into SECURITY_AND_COMPLIANCE.md');

    const logicalArchContent = fs.readFileSync(path.join(tmpRepo, 'docs', 'architecture', 'LOGICAL_ARCHITECTURE.md'), 'utf8');
    assert.match(logicalArchContent, /Harvested Repository & Memory-Bank Context/, 'Expected in-place README.md and memory-bank/*.md sections to be harvested into LOGICAL_ARCHITECTURE.md');

    assert.equal(fs.existsSync(path.join(tmpRepo, 'CLAUDE.md')), false, 'Redundant CLAUDE.md pointer stub must be removed');
    assert.equal(fs.existsSync(path.join(tmpRepo, '.DS_Store')), false, '.DS_Store must be removed');
    assert.equal(fs.existsSync(path.join(tmpRepo, 'skills-lock.json')), false, 'Orphaned skills-lock.json must be removed');

    const updatedReadme = fs.readFileSync(path.join(tmpRepo, 'README.md'), 'utf8');
    assert.match(updatedReadme, /\[UX Brief\]\(docs\/design\/UX_BRIEF\.md\)/);
    assert.match(updatedReadme, /\[Design Spec\]\(docs\/design\/DESIGN\.md\)/);
    assert.match(updatedReadme, /\[Stripe Spec\]\(docs\/architecture\/TECHNICAL_ARCHITECTURE\.md\)/);

    const gitignore = fs.readFileSync(path.join(tmpRepo, '.gitignore'), 'utf8');
    assert.match(gitignore, /docs\/backlog\.html/);
    assert.match(gitignore, /memory-backups\//);
    assert.equal(fs.existsSync(path.join(tmpRepo, '.github', 'workflows', 'memory-bank-sync.yml')), true);
  });

  test('3c. brick: list, platform-conditional install (--platforms web --with-schema), non-destructive upgrade, and doctor', () => {
    const listOut = execFileSync(process.execPath, [CLI_PATH, 'brick', 'list'], {
      cwd: tmpRepo,
      env: testEnv,
      encoding: 'utf8'
    });
    assert.match(listOut, /user-profile@1\.0\.0/);
    assert.match(listOut, /google, facebook, apple, microsoft/);

    const installOut = execFileSync(
      process.execPath,
      [CLI_PATH, 'brick', 'install', 'user-profile', tmpRepo, '--platforms', 'web', '--with-schema'],
      {
        cwd: tmpRepo,
        env: testEnv,
        encoding: 'utf8'
      }
    );
    assert.match(installOut, /Selected Platforms: web/);

    // Verify web platform was installed, and ios/android were excluded for --platforms web
    assert.equal(fs.existsSync(path.join(tmpRepo, 'bricks', 'user-profile', 'platforms', 'web', 'headless', 'index.ts')), true);
    assert.equal(fs.existsSync(path.join(tmpRepo, 'bricks', 'user-profile', 'platforms', 'web', 'themed-ui', 'index.tsx')), true);
    assert.equal(fs.existsSync(path.join(tmpRepo, 'bricks', 'user-profile', 'platforms', 'ios')), false, 'ios should not be installed when --platforms web is used');
    assert.equal(fs.existsSync(path.join(tmpRepo, 'bricks', 'user-profile', 'platforms', 'android')), false, 'android should not be installed when --platforms web is used');
    assert.equal(fs.existsSync(path.join(tmpRepo, 'bricks', 'user-profile', 'schemas', '001_user_profile_oauth.sql')), true);

    // Customize host theme adapter and verify brick upgrade preserves it 100%
    const themeAdapterPath = path.join(tmpRepo, 'src', 'adapters', 'user-profile-theme.adapter.ts');
    assert.equal(fs.existsSync(themeAdapterPath), true);
    const customTheme = '// Custom Acme Brand Tokens (#FF007F)\nexport const userProfileBrandTheme = { custom: true };\n';
    fs.writeFileSync(themeAdapterPath, customTheme, 'utf8');

    const upgradeOut = execFileSync(
      process.execPath,
      [CLI_PATH, 'brick', 'upgrade', 'user-profile', tmpRepo],
      {
        cwd: tmpRepo,
        env: testEnv,
        encoding: 'utf8'
      }
    );
    assert.match(upgradeOut, /Preserved existing host adapter: src\/adapters\/user-profile-theme\.adapter\.ts/);
    assert.equal(fs.readFileSync(themeAdapterPath, 'utf8'), customTheme);

    const doctorOut = execFileSync(
      process.execPath,
      [CLI_PATH, 'brick', 'doctor', 'user-profile', tmpRepo],
      {
        cwd: tmpRepo,
        env: testEnv,
        encoding: 'utf8'
      }
    );
    assert.match(doctorOut, /Brick Doctor passed with 0 structural issues/);
  });

  test('4. export & uninstall: archives consolidated memory backup and cleanly removes Memory Bank files', () => {
    const exportOut = execFileSync(process.execPath, [CLI_PATH, 'export', tmpRepo], {
      cwd: tmpRepo,
      env: testEnv,
      encoding: 'utf8'
    });
    assert.match(exportOut, /Consolidated Markdown/);

    const backupsDir = path.join(tmpRepo, 'memory-backups');
    assert.equal(fs.existsSync(backupsDir), true);
    const backupFiles = fs.readdirSync(backupsDir);
    const mdBackup = backupFiles.find((f) => f.endsWith('.md'));
    const tarBackup = backupFiles.find((f) => f.endsWith('.tar.gz'));
    assert.ok(mdBackup, 'Expected consolidated .md backup file');
    assert.ok(tarBackup, 'Expected .tar.gz archive backup file');

    const mdBackupContent = fs.readFileSync(path.join(backupsDir, mdBackup), 'utf8');
    assert.match(mdBackupContent, /Custom tenant isolation rule #42/);

    // Now run uninstall
    const uninstallOut = execFileSync(process.execPath, [CLI_PATH, 'uninstall', tmpRepo, '-y'], {
      cwd: tmpRepo,
      env: testEnv,
      encoding: 'utf8'
    });
    assert.match(uninstallOut, /cleanly deinstalled/);

    assert.equal(fs.existsSync(path.join(tmpRepo, 'memory-bank')), false, 'memory-bank/ should be removed on uninstall');
    assert.equal(
      fs.existsSync(path.join(tmpRepo, '.agents', 'skills', 'mstart')),
      false,
      '.agents/skills/mstart should be removed on uninstall'
    );
    assert.equal(
      fs.existsSync(path.join(tmpRepo, 'scripts', 'lint-memory.mjs')),
      false,
      'scripts/lint-memory.mjs should be removed on uninstall'
    );
    assert.equal(
      fs.existsSync(backupsDir),
      true,
      'memory-backups/ archive must remain preserved after uninstall'
    );
  });
});

function copyDirRecursiveSync(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcP = path.join(src, entry.name);
    const destP = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDirRecursiveSync(srcP, destP);
    else if (entry.isFile()) fs.copyFileSync(srcP, destP);
  }
}

describe('FEAT-125: Agensi.io Standalone Cross-Agent Skills & Single-Skill Isolation', () => {
  const EXPECTED_SKILLS = ['minit', 'mstart', 'msync', 'mclear', 'mcontext', 'mbacklog', 'mplan', 'msprint', 'mdocs', 'morganize', 'mbrick'];

  test('1. All 11 skills satisfy agentskills.io YAML spec and marketplace.json / plugin.json registration', () => {
    const mp = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, '.claude-plugin', 'marketplace.json'), 'utf8'));
    const claudePlugin = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, '.claude-plugin', 'plugin.json'), 'utf8'));
    const rootPlugin = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'plugin.json'), 'utf8'));

    const mpSkills = new Set((mp.plugins || []).flatMap((p) => p.skills || []));
    for (const sk of EXPECTED_SKILLS) {
      const skMdPath = path.join(REPO_ROOT, 'skills', sk, 'SKILL.md');
      assert.equal(fs.existsSync(skMdPath), true, `Missing skills/${sk}/SKILL.md`);
      const content = fs.readFileSync(skMdPath, 'utf8');
      assert.match(content, new RegExp(`^---\\nname: ${sk}\\ndescription: .+\\nlicense: MIT\\ncompatibility: .+\\nmetadata:`, 'm'));
      assert.equal(mpSkills.has(`./skills/${sk}`), true, `marketplace.json must list ./skills/${sk}`);
      assert.equal(claudePlugin.skills.includes(`../skills/${sk}`), true, `.claude-plugin/plugin.json must list ../skills/${sk}`);
      assert.equal(rootPlugin.suggestedPrompts.includes(`/${sk}`), true, `plugin.json must suggest /${sk}`);
    }
  });

  test('2. Individual skills (minit, mstart, msync, mclear, mcontext, mbacklog, mplan, msprint, mdocs, morganize, mbrick) run 100% standalone inside Claude/Cursor/Copilot workspaces', () => {
    const isoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-agensi-iso-'));
    const isoHome = path.join(isoRoot, 'home');
    fs.mkdirSync(isoHome, { recursive: true });
    const isoEnv = {
      ...process.env,
      HOME: isoHome,
      USERPROFILE: isoHome,
      ANTIGRAVITY_NO_DAEMON: '1',
      GIT_AUTHOR_NAME: 'Agensi E2E',
      GIT_AUTHOR_EMAIL: 'agensi@local',
      GIT_COMMITTER_NAME: 'Agensi E2E',
      GIT_COMMITTER_EMAIL: 'agensi@local'
    };

    try {
      // A. Isolated repo with ONLY minit copied into .claude/skills/minit + cross-agent harnesses (.claude, .cursor, .github/skills)
      const repoInit = path.join(isoRoot, 'repo-claude-cursor');
      fs.mkdirSync(path.join(repoInit, '.claude', 'skills'), { recursive: true });
      fs.mkdirSync(path.join(repoInit, '.cursor'), { recursive: true });
      fs.mkdirSync(path.join(repoInit, '.github', 'skills'), { recursive: true });
      fs.writeFileSync(path.join(repoInit, 'package.json'), JSON.stringify({ name: 'cross-agent-app', dependencies: { next: '15.0.0' } }, null, 2));
      execSync('git init -b main && git add -A && git commit -m "feat: init cross-agent app"', { cwd: repoInit, env: isoEnv, stdio: 'ignore' });

      copyDirRecursiveSync(path.join(REPO_ROOT, 'skills', 'minit'), path.join(repoInit, '.claude', 'skills', 'minit'));
      const minitOut = execFileSync(process.execPath, [path.join(repoInit, '.claude', 'skills', 'minit', 'scripts', 'minit.mjs'), 'init', '-y'], {
        cwd: repoInit,
        env: isoEnv,
        encoding: 'utf8'
      });
      assert.match(minitOut, /10\/10 Passed/);
      assert.equal(fs.existsSync(path.join(repoInit, 'AGENTS.md')), true);
      assert.equal(fs.existsSync(path.join(repoInit, '.claude', 'rules', 'memory-bank.md')), true);
      assert.equal(fs.existsSync(path.join(repoInit, '.cursor', 'rules', 'memory-bank.mdc')), true);
      assert.equal(fs.existsSync(path.join(repoInit, '.github', 'instructions', 'memory-bank.instructions.md')), true);

      // B. Isolated repo with ONLY mbacklog, mplan, msprint, mdocs, mstart, msync, mclear, mcontext, morganize, mbrick (NO root scripts/ or templates/)
      const soloRepo = path.join(isoRoot, 'repo-solo-skills');
      fs.mkdirSync(soloRepo, { recursive: true });
      fs.writeFileSync(path.join(soloRepo, 'package.json'), JSON.stringify({ name: 'solo-skill-app' }, null, 2));
      fs.writeFileSync(path.join(soloRepo, 'skills-lock.json'), JSON.stringify({ version: 1, skills: { mbacklog: { source: 'johnny-saigon/antigravity-memory-bank' } } }, null, 2));
      fs.writeFileSync(path.join(soloRepo, 'ARCHITECTURE.md'), '# Solo App Architecture\n- Fastify API.\n');
      fs.writeFileSync(path.join(soloRepo, 'README.md'), '# Solo App\n\nSee [Arch](ARCHITECTURE.md).\n');
      execSync('git init -b main && git add -A && git commit -m "feat: seed solo repo"', { cwd: soloRepo, env: isoEnv, stdio: 'ignore' });

      const harnessPaths = {
        mbacklog: path.join(soloRepo, '.cursor', 'skills', 'mbacklog'),
        mplan: path.join(soloRepo, '.claude', 'skills', 'mplan'),
        msprint: path.join(soloRepo, '.claude', 'skills', 'msprint'),
        mdocs: path.join(soloRepo, '.github', 'skills', 'mdocs'),
        mcontext: path.join(soloRepo, '.agents', 'skills', 'mcontext'),
        mstart: path.join(soloRepo, '.claude', 'skills', 'mstart'),
        msync: path.join(soloRepo, '.cursor', 'skills', 'msync'),
        mclear: path.join(soloRepo, '.agents', 'skills', 'mclear'),
        morganize: path.join(soloRepo, '.claude', 'skills', 'morganize'),
        mbrick: path.join(soloRepo, '.claude', 'skills', 'mbrick')
      };
      for (const [sk, dest] of Object.entries(harnessPaths)) {
        copyDirRecursiveSync(path.join(REPO_ROOT, 'skills', sk), dest);
      }

      // 1. mbacklog standalone: add + list (must write to soloRepo/docs/backlog.json, NOT inside .cursor/skills/mbacklog!)
      const addOut = execFileSync(process.execPath, [path.join(harnessPaths.mbacklog, 'scripts', 'mbacklog.mjs'), 'add', 'Standalone Skill Backlog Task'], {
        cwd: soloRepo,
        env: isoEnv,
        encoding: 'utf8'
      });
      assert.match(addOut, /Added task \[FEAT-101\]/);
      assert.equal(fs.existsSync(path.join(soloRepo, 'docs', 'backlog.json')), true);
      assert.equal(fs.existsSync(path.join(harnessPaths.mbacklog, 'docs')), false, 'mbacklog must never write docs/ inside its own skill install folder');

      // 2. mplan standalone: split into atomic tickets & verify docs/planning/
      const planOut = execFileSync(process.execPath, [path.join(harnessPaths.mplan, 'scripts', 'mplan.mjs'), 'split', 'FEAT-101', 'Subtask Alpha|Subtask Beta'], {
        cwd: soloRepo,
        env: isoEnv,
        encoding: 'utf8'
      });
      assert.match(planOut, /Split \[FEAT-101\] into 2 atomic backlog ticket/);
      assert.equal(fs.existsSync(path.join(soloRepo, 'docs', 'planning', 'implementation_plan.md')), true);

      // 3. msprint standalone: close FEAT-102
      const doneOut = execFileSync(process.execPath, [path.join(harnessPaths.msprint, 'scripts', 'msprint.mjs'), 'done', 'FEAT-102'], {
        cwd: soloRepo,
        env: isoEnv,
        encoding: 'utf8'
      });
      assert.match(doneOut, /FEAT-102.*DONE/);

      // 4. mdocs standalone: scaffold & lint all 10 living docs
      execFileSync(process.execPath, [path.join(harnessPaths.mdocs, 'scripts', 'mdocs.mjs')], { cwd: soloRepo, env: isoEnv, encoding: 'utf8' });
      const docsLintOut = execFileSync(process.execPath, [path.join(harnessPaths.mdocs, 'scripts', 'mdocs.mjs'), '--lint'], {
        cwd: soloRepo,
        env: isoEnv,
        encoding: 'utf8'
      });
      assert.match(docsLintOut, /All 10 Canonical Living Docs exist/);

      // 5. morganize standalone: organize root docs & preserve valid skills-lock.json
      execFileSync(process.execPath, [path.join(harnessPaths.morganize, 'scripts', 'morganize.mjs')], {
        cwd: soloRepo,
        env: isoEnv,
        encoding: 'utf8'
      });
      assert.equal(fs.existsSync(path.join(soloRepo, 'ARCHITECTURE.md')), false);
      assert.equal(fs.existsSync(path.join(soloRepo, 'skills-lock.json')), true, 'Valid non-empty skills-lock.json must be preserved');
      assert.match(fs.readFileSync(path.join(soloRepo, 'README.md'), 'utf8'), /docs\/architecture\/TECHNICAL_ARCHITECTURE\.md/);

      // 6. mbrick standalone: list, install --platforms web, and doctor
      const brickList = execFileSync(process.execPath, [path.join(harnessPaths.mbrick, 'scripts', 'mbrick.mjs'), 'list'], {
        cwd: soloRepo,
        env: isoEnv,
        encoding: 'utf8'
      });
      assert.match(brickList, /user-profile@1\.0\.0/);
      execFileSync(process.execPath, [path.join(harnessPaths.mbrick, 'scripts', 'mbrick.mjs'), 'install', 'user-profile', '--platforms', 'web', '--with-schema'], {
        cwd: soloRepo,
        env: isoEnv,
        encoding: 'utf8'
      });
      const brickDoc = execFileSync(process.execPath, [path.join(harnessPaths.mbrick, 'scripts', 'mbrick.mjs'), 'doctor', 'user-profile'], {
        cwd: soloRepo,
        env: isoEnv,
        encoding: 'utf8'
      });
      assert.match(brickDoc, /Brick Doctor passed with 0 structural issues/);

      // 7. mstart, msync, mclear, mcontext standalone execution
      fs.mkdirSync(path.join(soloRepo, 'memory-bank'), { recursive: true });
      fs.writeFileSync(path.join(soloRepo, 'memory-bank', 'activeContext.md'), '# Active Context\n\n## 1. Current Phase & Sprint Objective\n- Active\n');
      fs.writeFileSync(path.join(soloRepo, 'memory-bank', 'progress.md'), '# Progress\n\n## 1. Milestone Tracking\n- [x] Init\n');
      fs.writeFileSync(path.join(soloRepo, 'AGENTS.md'), '# Solo App\n\n- Keep concise.\n');

      execFileSync(process.execPath, [path.join(harnessPaths.msync, 'scripts', 'msync.mjs')], { cwd: soloRepo, env: isoEnv, encoding: 'utf8' });
      assert.equal(fs.existsSync(path.join(soloRepo, 'memory-bank', 'integrationsAndCustomizations.md')), true);

      const startOut = execFileSync(process.execPath, [path.join(harnessPaths.mstart, 'scripts', 'mstart.mjs')], {
        cwd: soloRepo,
        env: isoEnv,
        encoding: 'utf8'
      });
      assert.match(startOut, /Memory Bank Session Ready/);

      const clearOut = execFileSync(process.execPath, [path.join(harnessPaths.mclear, 'scripts', 'mclear.mjs')], {
        cwd: soloRepo,
        env: isoEnv,
        encoding: 'utf8'
      });
      assert.match(clearOut, /Session State Checkpointed/);

      const ctxOut = execFileSync(process.execPath, [path.join(harnessPaths.mcontext, 'scripts', 'mcontext.mjs'), '--context'], {
        cwd: soloRepo,
        env: isoEnv,
        encoding: 'utf8'
      });
      assert.match(ctxOut, /Active Skills \(\d+\):/);
      const lintOut = execFileSync(process.execPath, [path.join(harnessPaths.mcontext, 'scripts', 'mcontext.mjs')], {
        cwd: soloRepo,
        env: isoEnv,
        encoding: 'utf8'
      });
      assert.match(lintOut, /0 violations found/);
    } finally {
      fs.rmSync(isoRoot, { recursive: true, force: true });
    }
  });

  test('3. v2.1.0 features: plan auto-archival, trickle-up patch archive, fleet status, and 4-column Kanban children', () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mb-v21-test-'));
    try {
      const mockMain = path.join(tmpRoot, 'main-mb');
      const mockDownstream = path.join(tmpRoot, 'downstream-app');
      fs.mkdirSync(path.join(mockMain, 'scripts'), { recursive: true });
      fs.mkdirSync(path.join(mockMain, 'templates', 'scripts'), { recursive: true });
      fs.mkdirSync(path.join(mockMain, 'docs', 'planning'), { recursive: true });
      fs.mkdirSync(path.join(mockMain, 'memory-bank'), { recursive: true });
      fs.writeFileSync(path.join(mockMain, 'AGENTS.md'), '# Main MB\n');
      fs.writeFileSync(path.join(mockMain, 'scripts', 'backlog.mjs'), '// upstream v1\n');
      fs.writeFileSync(path.join(mockMain, 'templates', 'scripts', 'backlog.mjs'), '// upstream v1\n');
      fs.writeFileSync(path.join(mockMain, 'docs', 'backlog.json'), JSON.stringify({ project: 'main-mb', tasks: [] }, null, 2));

      fs.mkdirSync(path.join(mockDownstream, 'scripts'), { recursive: true });
      fs.mkdirSync(path.join(mockDownstream, 'docs', 'planning'), { recursive: true });
      fs.mkdirSync(path.join(mockDownstream, 'memory-bank'), { recursive: true });
      fs.writeFileSync(path.join(mockDownstream, 'AGENTS.md'), '# Downstream App\n');
      fs.writeFileSync(path.join(mockDownstream, 'docs', 'backlog.json'), JSON.stringify({ project: 'downstream-app', tasks: [] }, null, 2));

      const mbacklogScript = path.join(REPO_ROOT, 'skills', 'mbacklog', 'scripts', 'mbacklog.mjs');
      const minitScript = path.join(REPO_ROOT, 'skills', 'minit', 'scripts', 'minit.mjs');
      const testEnv = { ...process.env, HOME: tmpRoot };

      // 1. Plan auto-archival on stage-plan (with duplicate deduplication)
      const firstPlan = '# Implementation Plan — Initial Blueprint\n\n## 1. Goal\nInitial design.\n';
      fs.writeFileSync(path.join(mockDownstream, 'docs', 'planning', 'implementation_plan.md'), firstPlan, 'utf8');
      const stageOut1 = execFileSync(process.execPath, [mbacklogScript, 'stage-plan', 'Second Feature Plan'], {
        cwd: mockDownstream,
        env: testEnv,
        encoding: 'utf8'
      });
      assert.match(stageOut1, /Archived previous plan -> docs\/planning\/archive\/.*_implementation_plan\.md/);
      const planArchiveDir = path.join(mockDownstream, 'docs', 'planning', 'archive');
      const archivedPlans1 = fs.readdirSync(planArchiveDir).filter(f => f.endsWith('.md'));
      assert.equal(archivedPlans1.length, 1);
      assert.match(fs.readFileSync(path.join(planArchiveDir, archivedPlans1[0]), 'utf8'), /Initial Blueprint/);

      // Re-staging with identical plan content should skip duplicate snapshot
      fs.writeFileSync(path.join(mockDownstream, 'docs', 'planning', 'implementation_plan.md'), firstPlan, 'utf8');
      execFileSync(process.execPath, [mbacklogScript, 'stage-plan', 'Third Feature Plan'], {
        cwd: mockDownstream,
        env: testEnv,
        encoding: 'utf8'
      });
      assert.equal(fs.readdirSync(planArchiveDir).filter(f => f.endsWith('.md')).length, 1);

      // 2. Four-column transitions (todo -> ready -> in_progress -> done) & children retrieval
      execFileSync(process.execPath, [mbacklogScript, 'status', 'FEAT-101', 'ready'], { cwd: mockDownstream, env: testEnv, encoding: 'utf8' });
      execFileSync(process.execPath, [mbacklogScript, 'split', 'FEAT-101', 'Child A', 'Child B'], { cwd: mockDownstream, env: testEnv, encoding: 'utf8' });
      const childrenOut = execFileSync(process.execPath, [mbacklogScript, 'children'], { cwd: mockDownstream, env: testEnv, encoding: 'utf8' });
      assert.match(childrenOut, /Child A/);
      assert.match(childrenOut, /Child B/);
      execFileSync(process.execPath, [mbacklogScript, 'status', 'FEAT-101', 'in_progress'], { cwd: mockDownstream, env: testEnv, encoding: 'utf8' });
      execFileSync(process.execPath, [mbacklogScript, 'done', 'FEAT-101'], { cwd: mockDownstream, env: testEnv, encoding: 'utf8' });

      // 3. Standalone minit fleet status
      const fleetOut = execFileSync(process.execPath, [minitScript, 'fleet', 'status', '--dir', mockDownstream], {
        cwd: mockDownstream,
        env: testEnv,
        encoding: 'utf8'
      });
      assert.match(fleetOut, /Fleet Installation Summary/);
      assert.match(fleetOut, /downstream-app/);

      // 4. Trickle-Up Auto-Accept + Archive (johnny-saigon)
      fs.writeFileSync(path.join(mockDownstream, 'scripts', 'backlog.mjs'), '// upstream v2 by johnny-saigon\n');
      const trickleTrusted = execFileSync(process.execPath, [
        minitScript, 'trickle-up', '--dir', mockDownstream, '--main-root', mockMain, '--author', 'johnny-saigon'
      ], { cwd: mockDownstream, env: testEnv, encoding: 'utf8' });
      assert.match(trickleTrusted, /TRICKLE-UP AUTO-ACCEPTED/);
      assert.match(fs.readFileSync(path.join(mockMain, 'scripts', 'backlog.mjs'), 'utf8'), /upstream v2 by johnny-saigon/);
      assert.match(fs.readFileSync(path.join(mockMain, 'templates', 'scripts', 'backlog.mjs'), 'utf8'), /upstream v2 by johnny-saigon/);

      // 5. Trickle-Up External Contributor Hold + Accept + Archive
      fs.writeFileSync(path.join(mockDownstream, 'scripts', 'backlog.mjs'), '// upstream v3 by external-dev\n');
      const trickleExt = execFileSync(process.execPath, [
        minitScript, 'trickle-up', '--dir', mockDownstream, '--main-root', mockMain, '--author', 'external-dev'
      ], { cwd: mockDownstream, env: testEnv, encoding: 'utf8' });
      assert.match(trickleExt, /TRICKLE-UP HELD FOR REVIEW/);
      const mainBj = JSON.parse(fs.readFileSync(path.join(mockMain, 'docs', 'backlog.json'), 'utf8'));
      const reviewTicket = mainBj.tasks.find(t => t.trickleUp && t.trickleUp.author === 'external-dev');
      assert.ok(reviewTicket, 'Expected external contributor trickle-up review ticket');

      const acceptOut = execFileSync(process.execPath, [
        minitScript, 'trickle-up', '--accept', reviewTicket.id, '--main-root', mockMain
      ], { cwd: mockDownstream, env: testEnv, encoding: 'utf8' });
      assert.match(acceptOut, /Accepted trickled-up fix/);
      assert.match(fs.readFileSync(path.join(mockMain, 'scripts', 'backlog.mjs'), 'utf8'), /upstream v3 by external-dev/);

      // 6. Trickle-Up Archive inspection (--archive-list)
      const archiveDir = path.join(mockMain, 'docs', 'trickle-up', 'archive');
      assert.equal(fs.readdirSync(archiveDir).filter(f => f.endsWith('.patch')).length >= 2, true);
      assert.equal(fs.readdirSync(archiveDir).filter(f => f.endsWith('.meta.json')).length >= 2, true);
      const listArchOut = execFileSync(process.execPath, [
        minitScript, 'trickle-up', '--archive-list', '--main-root', mockMain
      ], { cwd: mockDownstream, env: testEnv, encoding: 'utf8' });
      assert.match(listArchOut, /Trickle-Up Archive History/);
      assert.match(listArchOut, /auto-accepted/);
      assert.match(listArchOut, /approved-external/);
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});
