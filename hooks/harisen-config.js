#!/usr/bin/env node
// Shared configuration for Scope Harisen hooks.
// Default mode resolution: SCOPE_HARISEN_DEFAULT_MODE env → config file → 'full'.

const fs = require('fs');
const path = require('path');
const os = require('os');

const DEFAULT_MODE = 'full';
const RUNTIME_MODES = ['off', 'lite', 'full', 'ultra'];

function normalizeMode(mode) {
  if (typeof mode !== 'string') return null;
  const normalized = mode.trim().toLowerCase();
  return RUNTIME_MODES.includes(normalized) ? normalized : null;
}

function getConfigDir() {
  if (process.env.XDG_CONFIG_HOME) {
    return path.join(process.env.XDG_CONFIG_HOME, 'scope-harisen');
  }
  if (process.platform === 'win32') {
    const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
    return path.join(appData, 'scope-harisen');
  }
  return path.join(os.homedir(), '.config', 'scope-harisen');
}

function getClaudeDir() {
  if (process.env.CLAUDE_CONFIG_DIR) return process.env.CLAUDE_CONFIG_DIR;
  return path.join(os.homedir(), '.claude');
}

function readConfigMode() {
  try {
    const configPath = path.join(getConfigDir(), 'config.json');
    const raw = fs.readFileSync(configPath, 'utf8').replace(/^\uFEFF/, '');
    const data = JSON.parse(raw);
    return normalizeMode(data.defaultMode);
  } catch {
    return null;
  }
}

function getDefaultMode() {
  const fromEnv = normalizeMode(process.env.SCOPE_HARISEN_DEFAULT_MODE);
  if (fromEnv) return fromEnv;
  const fromFile = readConfigMode();
  if (fromFile) return fromFile;
  return DEFAULT_MODE;
}

function writeDefaultMode(mode) {
  const normalized = normalizeMode(mode);
  if (!normalized) return false;
  const dir = getConfigDir();
  fs.mkdirSync(dir, { recursive: true });
  const configPath = path.join(dir, 'config.json');
  let existing = {};
  try {
    existing = JSON.parse(fs.readFileSync(configPath, 'utf8').replace(/^\uFEFF/, ''));
  } catch {
    existing = {};
  }
  existing.defaultMode = normalized;
  fs.writeFileSync(configPath, JSON.stringify(existing, null, 2) + '\n');
  return true;
}

// Whole-message deactivation only — avoid false positives in ordinary tasks.
function isDeactivationCommand(text) {
  const t = String(text || '').trim().toLowerCase().replace(/[.!?]+$/, '');
  return (
    t === 'stop scope-harisen' ||
    t === 'stop harisen' ||
    t === 'normal mode' ||
    t === 'scope-harisen off' ||
    t === '/scope-harisen off' ||
    t === '@scope-harisen off'
  );
}

module.exports = {
  DEFAULT_MODE,
  RUNTIME_MODES,
  getClaudeDir,
  getConfigDir,
  getDefaultMode,
  isDeactivationCommand,
  normalizeMode,
  writeDefaultMode,
};
