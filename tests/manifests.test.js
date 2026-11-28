#!/usr/bin/env node
// Validate plugin manifests, skill frontmatter, and required prototype files.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

function readJson(rel) {
  const full = path.join(root, rel);
  const raw = fs.readFileSync(full, 'utf8');
  return JSON.parse(raw);
}

function exists(rel) {
  return fs.existsSync(path.join(root, rel));
}

const REQUIRED = [
  'skills/scope-harisen/SKILL.md',
  'skills/scope-harisen/agents/openai.yaml',
  'skills/scope-harisen/references/pattern-catalog.md',
  '.codex-plugin/plugin.json',
  '.claude-plugin/plugin.json',
  '.claude-plugin/marketplace.json',
  'hooks/claude-codex-hooks.json',
  'hooks/harisen-activate.js',
  'hooks/harisen-mode-tracker.js',
  'hooks/harisen-config.js',
  'hooks/harisen-runtime.js',
  'hooks/harisen-instructions.js',
  'hooks/harisen-detector.js',
  'hooks/harisen-observe.js',
  'hooks/harisen-subagent.js',
  'AGENTS.md',
  'README.md',
  'README.ko.md',
  'LICENSE',
  '.gitignore',
  'package.json',
  'assets/hero.png',
  'assets/icon.png',
  'benchmarks/behavior.js',
  'benchmarks/fixtures/samples.json',
  'benchmarks/behavior.yaml',
  'benchmarks/arms/baseline.js',
  'benchmarks/arms/scope-harisen.js',
  '.github/workflows/test.yml',
];

const DETECTED_PATTERNS = [
  'Scope Monster',
  'Refactor Hitchhiker',
  'Cleanup Cascade',
  'Feature Smuggling',
  'Abstraction Fever',
  'Framework First',
  'Future-Proofing Fantasy',
  'Dependency Shopping',
  'Rabbit Hole',
  'Archaeology Expedition',
  'Source Safari',
  'Context Avalanche',
  'Tool Swamp',
  'Plan-for-the-Plan',
  'Documentation Theater',
  'Workflow Cathedral',
  'Agent Fan-out',
  'Delegation Ping-Pong',
  'Consensus Swamp',
  'Orchestration Tax',
  'Option Explosion',
  'Clarification Carousel',
  'Permission Pinball',
  'Owner-Override Laundering',
  'Verification Vortex',
  'Benchmark Theater',
  'Read-back Ritual',
  'Green-Test Mirage',
  'Completion Avoidance',
  'Last-Mile Aversion',
  'Local-is-Production',
  'Premature Victory Lap',
];

test('all required prototype files exist', () => {
  for (const rel of REQUIRED) {
    assert.ok(exists(rel), `missing: ${rel}`);
  }
});

test('Codex plugin manifest is valid', () => {
  const m = readJson('.codex-plugin/plugin.json');
  assert.equal(m.name, 'scope-harisen');
  assert.equal(m.version, '0.1.0');
  assert.equal(m.skills, './skills/');
  assert.equal(m.hooks, './hooks/claude-codex-hooks.json');
  assert.ok(m.interface && m.interface.displayName);
  assert.equal(m.interface.composerIcon, './assets/icon.png');
  assert.equal(m.interface.logo, './assets/icon.png');
  assert.ok(exists(m.interface.logo), `missing plugin logo: ${m.interface.logo}`);
  assert.doesNotMatch(JSON.stringify(m), /github\.com\/example/);
});

test('Claude plugin + marketplace manifests are valid', () => {
  const p = readJson('.claude-plugin/plugin.json');
  assert.equal(p.name, 'scope-harisen');
  assert.equal(p.version, '0.1.0');
  assert.equal(p.hooks, './hooks/claude-codex-hooks.json');

  const market = readJson('.claude-plugin/marketplace.json');
  assert.equal(market.name, 'scope-harisen');
  assert.ok(Array.isArray(market.plugins));
  assert.equal(market.plugins[0].name, 'scope-harisen');
  assert.equal(market.plugins[0].source, './');
});

test('hooks json points at real scripts', () => {
  const hooks = readJson('hooks/claude-codex-hooks.json');
  assert.ok(hooks.hooks.SessionStart);
  assert.ok(hooks.hooks.SubagentStart);
  assert.ok(hooks.hooks.UserPromptSubmit);
  assert.ok(hooks.hooks.PreToolUse);
  assert.ok(hooks.hooks.PostToolUse);
  assert.ok(hooks.hooks.Stop);
  assert.ok(hooks.hooks.SessionEnd);
  const sessionCmd = hooks.hooks.SessionStart[0].hooks[0].command;
  const promptCmd = hooks.hooks.UserPromptSubmit[0].hooks[0].command;
  assert.match(sessionCmd, /harisen-activate\.js/);
  assert.match(promptCmd, /harisen-mode-tracker\.js/);
  assert.match(JSON.stringify(hooks), /harisen-observe\.js/);
  assert.match(JSON.stringify(hooks), /harisen-subagent\.js/);
});

test('SKILL.md has required frontmatter and decision ladder', () => {
  const skill = fs.readFileSync(path.join(root, 'skills/scope-harisen/SKILL.md'), 'utf8');
  assert.match(skill, /^---\nname:\s*scope-harisen/m);
  assert.match(skill, /description:/);
  assert.match(skill, /Decision ladder/i);
  assert.match(skill, /Verdict:\s*continue\s*\|\s*defer\s*\|\s*discard\s*\|\s*owner-approval/);
  assert.match(skill, /\*\*lite\*\*/);
  assert.match(skill, /\*\*full\*\*/);
  assert.match(skill, /\*\*ultra\*\*/);
  assert.match(skill, /never discard/i);
  assert.match(skill, /runtime candidate/i);
  assert.match(skill, /candidate, not a verdict/i);
  assert.match(skill, /never deny a tool call/i);
});

test('runtime coverage and privacy limits are documented', () => {
  for (const rel of ['README.md', 'README.ko.md']) {
    const content = fs.readFileSync(path.join(root, rel), 'utf8');
    for (const pattern of [
      'Rabbit Hole',
      'Read-back Ritual',
      'Agent Fan-out',
      'Permission Pinball',
      'Verification Vortex',
      'Local-is-Production',
      'Premature Victory Lap',
    ]) {
      assert.match(content, new RegExp(pattern), `${rel}: missing runtime pattern ${pattern}`);
    }
    assert.match(content, /raw prompt/i);
    assert.match(content, /candidate/i);
  }
});

test('the 32-pattern catalog stays visible across every instruction surface', () => {
  const surfaces = [
    'skills/scope-harisen/SKILL.md',
    'skills/scope-harisen/references/pattern-catalog.md',
    'AGENTS.md',
    'README.md',
  ];

  for (const rel of surfaces) {
    const content = fs.readFileSync(path.join(root, rel), 'utf8');
    for (const pattern of DETECTED_PATTERNS) {
      assert.match(content, new RegExp(pattern), `${rel}: missing pattern ${pattern}`);
    }
  }
});

test('pattern cards include evidence, exception, recovery, and fan-cue fields', () => {
  const catalog = fs.readFileSync(
    path.join(root, 'skills/scope-harisen/references/pattern-catalog.md'),
    'utf8',
  );
  for (const field of [
    'Detect when',
    'Why it tempts the agent',
    'Legitimate exception',
    'Default and recovery',
    'Fan cue',
  ]) {
    assert.match(catalog, new RegExp(field), `catalog field missing: ${field}`);
  }
  assert.match(catalog, /## 9\. Guard patterns/);
});

test('openai.yaml interface exists', () => {
  const yaml = fs.readFileSync(
    path.join(root, 'skills/scope-harisen/agents/openai.yaml'),
    'utf8',
  );
  assert.match(yaml, /display_name:\s*"Scope Harisen"/);
  assert.match(yaml, /short_description:/);
  assert.match(yaml, /default_prompt:/);
});

test('README is above-the-fold: concept before hero image', () => {
  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
  const nameIdx = readme.search(/Scope Harisen/);
  const taglineIdx = readme.search(/tsukkomi/i);
  const exampleIdx = readme.search(/Verdict:/);
  const heroIdx = readme.search(/assets\/hero\.png/);
  assert.ok(nameIdx >= 0, 'name missing');
  assert.ok(taglineIdx >= 0, 'tagline missing');
  assert.ok(exampleIdx >= 0, 'example missing');
  assert.ok(heroIdx >= 0, 'hero image missing');
  assert.ok(nameIdx < heroIdx, 'name must appear before hero image');
  assert.ok(exampleIdx < heroIdx, 'interaction example must appear before hero image');
  for (const pattern of DETECTED_PATTERNS) {
    assert.match(readme, new RegExp(pattern), `pattern missing from README: ${pattern}`);
  }
  assert.match(readme, /codex plugin marketplace add robfold\/scope-harisen/);
  assert.match(readme, /claude plugin marketplace add robfold\/scope-harisen/);
});

test('package.json test script is offline-only', () => {
  const pkg = readJson('package.json');
  assert.equal(pkg.name, 'scope-harisen');
  assert.equal(pkg.version, '0.1.0');
  assert.match(pkg.engines.node, /^>=18/);
  assert.match(pkg.scripts.test, /node --test/);
  assert.ok(!/promptfoo/.test(pkg.scripts.test), 'CI test must not require promptfoo');
});
