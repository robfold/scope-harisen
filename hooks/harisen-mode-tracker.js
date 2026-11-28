#!/usr/bin/env node
// UserPromptSubmit: track /scope-harisen mode switches and deactivation.

const { getDefaultMode, isDeactivationCommand, writeDefaultMode } = require('./harisen-config');
const { clearMode, readMode, setMode, writeHookOutput } = require('./harisen-runtime');
const { getHarisenInstructions } = require('./harisen-instructions');

let input = '';
let done = false;

function finish() {
  if (done) return;
  done = true;
  try {
    const data = JSON.parse(input.replace(/^\uFEFF/, '') || '{}');
    const prompt = (data.prompt || '').trim();
    const lower = prompt.toLowerCase();
    const sessionId = data.session_id || null;

    let modeSwitched = false;
    let deactivated = false;

    if (/^[/@$]scope-harisen\b/.test(lower) || /^[/@$]harisen\b/.test(lower)) {
      const parts = lower.split(/\s+/);
      const arg = parts[1] || '';
      let mode = null;
      let isReportOnly = false;

      if (arg === 'default') {
        const dmode = parts[2];
        if (dmode === 'off' || dmode === 'lite' || dmode === 'full' || dmode === 'ultra') {
          writeDefaultMode(dmode);
          writeHookOutput(
            'UserPromptSubmit',
            dmode,
            'SCOPE HARISEN DEFAULT SET — new sessions start in ' + dmode + '.',
          );
        }
        return;
      }

      if (arg === 'lite') mode = 'lite';
      else if (arg === 'full') mode = 'full';
      else if (arg === 'ultra') mode = 'ultra';
      else if (arg === 'off') mode = 'off';
      else if (arg === '') {
        isReportOnly = true;
        mode = readMode(sessionId) || getDefaultMode();
      } else {
        mode = getDefaultMode();
      }

      if (isReportOnly) {
        writeHookOutput(
          'UserPromptSubmit',
          mode,
          'SCOPE HARISEN MODE ACTIVE — level: ' + mode,
        );
      } else if (mode && mode !== 'off') {
        setMode(mode, sessionId);
        modeSwitched = true;
        writeHookOutput(
          'UserPromptSubmit',
          mode,
          'SCOPE HARISEN MODE CHANGED — level: ' + mode + '\n\n' + getHarisenInstructions(mode),
        );
      } else if (mode === 'off') {
        clearMode(sessionId);
        deactivated = true;
        writeHookOutput('UserPromptSubmit', 'off', 'SCOPE HARISEN MODE OFF');
      }
    }

    if (!modeSwitched && !deactivated && isDeactivationCommand(lower)) {
      clearMode(sessionId);
      writeHookOutput('UserPromptSubmit', 'off', 'SCOPE HARISEN MODE OFF');
    }
  } catch {
    // silent fail — never block the session
  }
}

process.stdin.on('data', (chunk) => {
  input += chunk;
});
process.stdin.on('end', finish);
process.stdin.on('error', () => {
  finish();
  process.exit(0);
});
setTimeout(() => {
  finish();
  process.exit(0);
}, 1000).unref();
