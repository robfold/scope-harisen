#!/usr/bin/env node
// Offline tests for lifecycle hooks: activation + mode tracking.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..');

function run(script, env, input = '') {
  return spawnSync(process.execPath, [path.join(root, 'hooks', script)], {
    env: { ...process.env, ...env },
    input,
    encoding: 'utf8',
  });
}

function runAsync(script, env, input = '') {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(root, 'hooks', script)], {
      env: { ...process.env, ...env },
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('close', (status) => resolve({ status, stdout, stderr }));
    child.stdin.end(input);
  });
}

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'scope-harisen-hooks-'));
process.on('exit', () => fs.rmSync(temp, { recursive: true, force: true }));

const home = path.join(temp, 'home');
const pluginData = path.join(temp, 'plugin-data');
fs.mkdirSync(home, { recursive: true });
fs.mkdirSync(pluginData, { recursive: true });

// Clean ambient env that would skew host detection.
const baseEnv = {
  HOME: home,
  USERPROFILE: home,
  PLUGIN_DATA: pluginData,
  SCOPE_HARISEN_DEFAULT_MODE: 'full',
};
delete baseEnv.COPILOT_PLUGIN_DATA;
// Ensure parent process COPILOT_PLUGIN_DATA doesn't leak — spawn merges process.env first.
const clean = {
  ...process.env,
  HOME: home,
  USERPROFILE: home,
  PLUGIN_DATA: pluginData,
  SCOPE_HARISEN_DEFAULT_MODE: 'full',
};
delete clean.COPILOT_PLUGIN_DATA;
delete clean.CLAUDE_CONFIG_DIR;

const statePath = path.join(pluginData, '.scope-harisen-active');

function sessionModePath(sessionId, directory = pluginData) {
  const key = String(sessionId).replace(/[^a-zA-Z0-9_.-]/g, '_').slice(0, 96) || 'session';
  return path.join(directory, '.scope-harisen-state', `${key}.mode`);
}

function writeSessionMode(sessionId, mode = 'full', directory = pluginData) {
  const file = sessionModePath(sessionId, directory);
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  fs.writeFileSync(file, mode, { mode: 0o600 });
}

test('activate writes full mode and emits Codex-shaped output', () => {
  const result = spawnSync(process.execPath, [path.join(root, 'hooks', 'harisen-activate.js')], {
    env: clean,
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(fs.readFileSync(statePath, 'utf8').trim(), 'full');
  const output = JSON.parse(result.stdout);
  assert.equal(output.systemMessage, 'SCOPE-HARISEN:FULL');
  assert.equal(output.additionalContext, undefined);
  assert.equal(output.hookSpecificOutput.hookEventName, 'SessionStart');
  assert.match(output.hookSpecificOutput.additionalContext, /SCOPE HARISEN MODE ACTIVE/i);
  assert.match(output.hookSpecificOutput.additionalContext, /Decision ladder/i);
  assert.match(output.hookSpecificOutput.additionalContext, /Pattern:/i);
  assert.match(output.hookSpecificOutput.additionalContext, /Recovery:/i);
  assert.match(output.hookSpecificOutput.additionalContext, /Scope Monster/);
  assert.match(output.hookSpecificOutput.additionalContext, /Premature Victory Lap/);
});

test('activate respects ultra default', () => {
  const env = { ...clean, SCOPE_HARISEN_DEFAULT_MODE: 'ultra' };
  const result = spawnSync(process.execPath, [path.join(root, 'hooks', 'harisen-activate.js')], {
    env,
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(fs.readFileSync(statePath, 'utf8').trim(), 'ultra');
  const output = JSON.parse(result.stdout);
  assert.equal(output.systemMessage, 'SCOPE-HARISEN:ULTRA');
});

test('activate off clears flag and stays quiet', () => {
  fs.writeFileSync(statePath, 'full');
  const env = { ...clean, SCOPE_HARISEN_DEFAULT_MODE: 'off' };
  const result = spawnSync(process.execPath, [path.join(root, 'hooks', 'harisen-activate.js')], {
    env,
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(fs.existsSync(statePath), false);
  const output = JSON.parse(result.stdout);
  assert.equal(output.systemMessage, 'SCOPE-HARISEN:OFF');
});

test('mode-tracker switches to lite', () => {
  fs.writeFileSync(statePath, 'full');
  const result = spawnSync(
    process.execPath,
    [path.join(root, 'hooks', 'harisen-mode-tracker.js')],
    {
      env: clean,
      input: JSON.stringify({ prompt: '/scope-harisen lite' }),
      encoding: 'utf8',
    },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.equal(fs.readFileSync(statePath, 'utf8').trim(), 'lite');
  const output = JSON.parse(result.stdout);
  assert.equal(output.systemMessage, 'SCOPE-HARISEN:LITE');
  assert.match(output.hookSpecificOutput.additionalContext, /MODE CHANGED/i);
});

test('mode-tracker reports current mode on bare command', () => {
  fs.writeFileSync(statePath, 'lite');
  const result = spawnSync(
    process.execPath,
    [path.join(root, 'hooks', 'harisen-mode-tracker.js')],
    {
      env: clean,
      input: JSON.stringify({ prompt: '@scope-harisen' }),
      encoding: 'utf8',
    },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.equal(fs.readFileSync(statePath, 'utf8').trim(), 'lite');
  const output = JSON.parse(result.stdout);
  assert.match(output.hookSpecificOutput.additionalContext, /level: lite/i);
});

test('mode-tracker deactivates with off', () => {
  fs.writeFileSync(statePath, 'full');
  const result = spawnSync(
    process.execPath,
    [path.join(root, 'hooks', 'harisen-mode-tracker.js')],
    {
      env: clean,
      input: JSON.stringify({ prompt: '/scope-harisen off' }),
      encoding: 'utf8',
    },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.equal(fs.existsSync(statePath), false);
  const output = JSON.parse(result.stdout);
  assert.equal(output.systemMessage, 'SCOPE-HARISEN:OFF');
});

test('mode-tracker deactivates with natural language', () => {
  fs.writeFileSync(statePath, 'full');
  const result = spawnSync(
    process.execPath,
    [path.join(root, 'hooks', 'harisen-mode-tracker.js')],
    {
      env: clean,
      input: JSON.stringify({ prompt: 'stop scope-harisen' }),
      encoding: 'utf8',
    },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.equal(fs.existsSync(statePath), false);
});

test('mode switches are isolated between concurrent sessions', () => {
  let result = run(
    'harisen-mode-tracker.js',
    clean,
    JSON.stringify({ session_id: 'mode-session-a', prompt: '/scope-harisen lite' }),
  );
  assert.equal(result.status, 0, result.stderr);

  result = run(
    'harisen-mode-tracker.js',
    clean,
    JSON.stringify({ session_id: 'mode-session-b', prompt: '/scope-harisen ultra' }),
  );
  assert.equal(result.status, 0, result.stderr);

  const reportA = run(
    'harisen-mode-tracker.js',
    clean,
    JSON.stringify({ session_id: 'mode-session-a', prompt: '/scope-harisen' }),
  );
  const reportB = run(
    'harisen-mode-tracker.js',
    clean,
    JSON.stringify({ session_id: 'mode-session-b', prompt: '/scope-harisen' }),
  );
  assert.match(JSON.parse(reportA.stdout).hookSpecificOutput.additionalContext, /level: lite/i);
  assert.match(JSON.parse(reportB.stdout).hookSpecificOutput.additionalContext, /level: ultra/i);

  run(
    'harisen-mode-tracker.js',
    clean,
    JSON.stringify({ session_id: 'mode-session-a', prompt: '/scope-harisen off' }),
  );
  const stillUltra = run(
    'harisen-mode-tracker.js',
    clean,
    JSON.stringify({ session_id: 'mode-session-b', prompt: '/scope-harisen' }),
  );
  assert.match(JSON.parse(stillUltra.stdout).hookSpecificOutput.additionalContext, /level: ultra/i);
});

test('normalizeMode rejects garbage', () => {
  const { normalizeMode, getDefaultMode } = require('../hooks/harisen-config');
  assert.equal(normalizeMode('nope'), null);
  assert.equal(normalizeMode('FULL'), 'full');
  // With env set in this process... we only check function purity for normalize.
  assert.equal(typeof getDefaultMode, 'function');
});

test('observer persists a sanitized ledger and injects a runtime candidate', () => {
  writeSessionMode('runtime-candidate');
  let result;
  for (let i = 0; i < 6; i += 1) {
    result = run(
      'harisen-observe.js',
      clean,
      JSON.stringify({
        hook_event_name: 'PostToolUse',
        session_id: 'runtime-candidate',
        tool_name: 'Read',
        tool_input: { file_path: `/private/repo/file-${i}.rb`, token: 'raw-secret' },
        tool_response: { ok: true },
      }),
    );
    assert.equal(result.status, 0, result.stderr);
  }

  const output = JSON.parse(result.stdout);
  assert.equal(output.hookSpecificOutput.hookEventName, 'PostToolUse');
  assert.match(output.hookSpecificOutput.additionalContext, /Pattern candidate: Rabbit Hole/);

  const ledgerDir = path.join(pluginData, '.scope-harisen-ledger');
  const ledgerFile = path.join(ledgerDir, 'runtime-candidate.jsonl');
  const ledger = fs.readFileSync(ledgerFile, 'utf8');
  assert.doesNotMatch(ledger, /private\/repo|raw-secret/);
  if (process.platform !== 'win32') {
    assert.equal(fs.statSync(ledgerDir).mode & 0o777, 0o700);
    assert.equal(fs.statSync(ledgerFile).mode & 0o777, 0o600);
  }
});

test('observer skips a malformed ledger line instead of losing valid history', () => {
  writeSessionMode('malformed-ledger');
  const ledgerDir = path.join(pluginData, '.scope-harisen-ledger');
  const ledgerFile = path.join(ledgerDir, 'malformed-ledger.jsonl');
  fs.mkdirSync(ledgerDir, { recursive: true });
  const existing = ['not-json'];
  for (let i = 0; i < 5; i += 1) {
    existing.push(JSON.stringify({ kind: 'read', targetHash: `hash-${i}` }));
  }
  fs.writeFileSync(ledgerFile, existing.join('\n') + '\n');

  const result = run(
    'harisen-observe.js',
    clean,
    JSON.stringify({
      hook_event_name: 'PostToolUse',
      session_id: 'malformed-ledger',
      tool_name: 'Read',
      tool_input: { file_path: '/sixth-file.rb' },
      tool_response: { ok: true },
    }),
  );
  assert.equal(result.status, 0, result.stderr);
  assert.match(JSON.parse(result.stdout).hookSpecificOutput.additionalContext, /Rabbit Hole/);
});

test('parallel PostToolUse hooks serialize to one runtime candidate', async () => {
  const sessionId = 'parallel-ledger';
  writeSessionMode(sessionId);
  const results = await Promise.all(
    Array.from({ length: 6 }, (_, index) =>
      runAsync(
        'harisen-observe.js',
        clean,
        JSON.stringify({
          hook_event_name: 'PostToolUse',
          session_id: sessionId,
          tool_name: 'Read',
          tool_input: { file_path: `/parallel/file-${index}.rb` },
          tool_response: { ok: true },
        }),
      ),
    ),
  );
  for (const result of results) assert.equal(result.status, 0, result.stderr);
  const candidates = results.filter((result) => /Pattern candidate: Rabbit Hole/.test(result.stdout));
  assert.equal(candidates.length, 1);

  const ledgerFile = path.join(pluginData, '.scope-harisen-ledger', `${sessionId}.jsonl`);
  assert.equal(fs.existsSync(`${ledgerFile}.lock`), false);
});

test('SessionStart prunes abandoned ledgers older than seven days', () => {
  writeSessionMode('fresh-session');
  const ledgerDir = path.join(pluginData, '.scope-harisen-ledger');
  fs.mkdirSync(ledgerDir, { recursive: true });
  const stale = path.join(ledgerDir, 'abandoned.jsonl');
  fs.writeFileSync(stale, '{"kind":"read"}\n');
  const old = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
  fs.utimesSync(stale, old, old);

  const result = run(
    'harisen-observe.js',
    clean,
    JSON.stringify({
      hook_event_name: 'SessionStart',
      source: 'startup',
      session_id: 'fresh-session',
    }),
  );
  assert.equal(result.status, 0, result.stderr);
  assert.equal(fs.existsSync(stale), false);
});

test('SessionEnd removes the session mode and ledger', () => {
  const sessionId = 'ended-session';
  writeSessionMode(sessionId);
  const ledgerFile = path.join(pluginData, '.scope-harisen-ledger', `${sessionId}.jsonl`);
  fs.mkdirSync(path.dirname(ledgerFile), { recursive: true });
  fs.writeFileSync(ledgerFile, '{"kind":"prompt"}\n');
  fs.writeFileSync(`${ledgerFile}.lock`, '');

  const result = run(
    'harisen-observe.js',
    clean,
    JSON.stringify({ hook_event_name: 'SessionEnd', session_id: sessionId, reason: 'other' }),
  );
  assert.equal(result.status, 0, result.stderr);
  assert.equal(fs.existsSync(sessionModePath(sessionId)), false);
  assert.equal(fs.existsSync(ledgerFile), false);
  assert.equal(fs.existsSync(`${ledgerFile}.lock`), false);
});

test('observer Stop gate continues once, then fails open to avoid a loop', () => {
  const sessionId = 'stop-gate';
  writeSessionMode(sessionId);
  let result = run(
    'harisen-observe.js',
    clean,
    JSON.stringify({
      hook_event_name: 'UserPromptSubmit',
      session_id: sessionId,
      prompt: '수정하고 PR CI까지 완료해',
    }),
  );
  assert.equal(result.status, 0, result.stderr);

  result = run(
    'harisen-observe.js',
    clean,
    JSON.stringify({
      hook_event_name: 'Stop',
      session_id: sessionId,
      stop_hook_active: false,
      last_assistant_message: '수정 완료했습니다.',
    }),
  );
  assert.equal(result.status, 0, result.stderr);
  const first = JSON.parse(result.stdout);
  assert.equal(first.decision, 'block');
  assert.match(first.reason, /Premature Victory Lap/);

  result = run(
    'harisen-observe.js',
    clean,
    JSON.stringify({
      hook_event_name: 'Stop',
      session_id: sessionId,
      stop_hook_active: true,
      last_assistant_message: '현재 검증된 상태만 보고합니다.',
    }),
  );
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), {});
});

test('subagent hook receives the active Scope Harisen ruleset', () => {
  writeSessionMode('subagent-session');
  const result = run(
    'harisen-subagent.js',
    clean,
    JSON.stringify({
      hook_event_name: 'SubagentStart',
      session_id: 'subagent-session',
      agent_id: 'agent-1',
      agent_type: 'general-purpose',
    }),
  );
  assert.equal(result.status, 0, result.stderr);
  const output = JSON.parse(result.stdout);
  assert.equal(output.hookSpecificOutput.hookEventName, 'SubagentStart');
  assert.match(output.hookSpecificOutput.additionalContext, /SCOPE HARISEN MODE ACTIVE/);
  assert.match(output.hookSpecificOutput.additionalContext, /Rabbit Hole/);
});

test('native Claude subagent hook emits structured additional context', () => {
  const claudeDir = path.join(temp, 'claude-config');
  fs.mkdirSync(claudeDir, { recursive: true });
  writeSessionMode('claude-subagent', 'full', claudeDir);
  const nativeClaude = { ...clean, CLAUDE_CONFIG_DIR: claudeDir };
  delete nativeClaude.PLUGIN_DATA;

  const result = run(
    'harisen-subagent.js',
    nativeClaude,
    JSON.stringify({
      hook_event_name: 'SubagentStart',
      session_id: 'claude-subagent',
      agent_id: 'agent-claude',
      agent_type: 'Explore',
    }),
  );
  assert.equal(result.status, 0, result.stderr);
  const output = JSON.parse(result.stdout);
  assert.equal(output.hookSpecificOutput.hookEventName, 'SubagentStart');
  assert.match(output.hookSpecificOutput.additionalContext, /Decision ladder/);
});
