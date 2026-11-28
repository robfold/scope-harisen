#!/usr/bin/env node
// Runtime helpers: mode flag file + host-specific hook stdout shapes.

const fs = require('fs');
const path = require('path');
const { getClaudeDir } = require('./harisen-config');

const STATE_FILE = '.scope-harisen-active';
const STATE_DIRECTORY = '.scope-harisen-state';

const isCodex = Boolean(process.env.PLUGIN_DATA);
const isCopilot = Boolean(process.env.COPILOT_PLUGIN_DATA);

let stateDir = getClaudeDir();
if (isCodex) stateDir = process.env.PLUGIN_DATA;
if (isCopilot) stateDir = process.env.COPILOT_PLUGIN_DATA || getClaudeDir();

const statePath = path.join(stateDir, STATE_FILE);

function statePathForSession(sessionId) {
  if (!sessionId) return statePath;
  const key = String(sessionId).replace(/[^a-zA-Z0-9_.-]/g, '_').slice(0, 96) || 'session';
  return path.join(stateDir, STATE_DIRECTORY, `${key}.mode`);
}

function setMode(mode, sessionId) {
  const file = statePathForSession(sessionId);
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  try {
    fs.chmodSync(path.dirname(file), 0o700);
  } catch {
    // Best effort on non-POSIX filesystems.
  }
  fs.writeFileSync(file, mode, { mode: 0o600 });
  try {
    fs.chmodSync(file, 0o600);
  } catch {
    // Best effort on non-POSIX filesystems.
  }
}

function clearMode(sessionId) {
  try {
    fs.unlinkSync(statePathForSession(sessionId));
  } catch {
    // best-effort
  }
}

function readMode(sessionId) {
  try {
    return fs.readFileSync(statePathForSession(sessionId), 'utf8').trim() || null;
  } catch {
    return null;
  }
}

function writeHookOutput(event, mode, context = '') {
  if (isCopilot) {
    process.stdout.write(
      JSON.stringify(event === 'SessionStart' && context ? { additionalContext: context } : {}),
    );
    return;
  }
  // Codex and native Claude Code share this structured hook context shape.
  const output = { systemMessage: `SCOPE-HARISEN:${String(mode).toUpperCase()}` };
  if (context) {
    output.hookSpecificOutput = {
      hookEventName: event,
      additionalContext: context,
    };
  }
  process.stdout.write(JSON.stringify(output));
}

module.exports = {
  clearMode,
  isCodex,
  isCopilot,
  readMode,
  setMode,
  statePath,
  statePathForSession,
  writeHookOutput,
};
