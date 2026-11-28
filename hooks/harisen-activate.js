#!/usr/bin/env node
// SessionStart: write mode flag and inject Scope Harisen instructions.

const { getDefaultMode } = require('./harisen-config');
const { getHarisenInstructions } = require('./harisen-instructions');
const { clearMode, isCodex, isCopilot, setMode, writeHookOutput } = require('./harisen-runtime');

let input = '';
let finished = false;

function finish() {
  if (finished) return;
  finished = true;

  try {
    const data = JSON.parse(input.replace(/^\uFEFF/, '') || '{}');
    const sessionId = data.session_id || null;
    const mode = getDefaultMode();

    if (mode === 'off') {
      clearMode(sessionId);
      const hookOutput = isCodex || isCopilot ? '' : 'OK';
      writeHookOutput('SessionStart', 'off', hookOutput);
      return;
    }

    try {
      setMode(mode, sessionId);
    } catch {
      // best-effort flag
    }

    writeHookOutput('SessionStart', mode, getHarisenInstructions(mode));
  } catch {
    // Never fail session startup because activation input was malformed.
  }
}

process.stdin.on('data', (chunk) => {
  input += chunk;
});
process.stdin.on('end', finish);
process.stdin.on('error', finish);
setTimeout(() => {
  finish();
  process.exit(0);
}, 1000).unref();
