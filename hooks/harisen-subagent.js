#!/usr/bin/env node
// SubagentStart: give child agents the same active anti-drift contract.

const { getHarisenInstructions } = require('./harisen-instructions');
const { readMode, writeHookOutput } = require('./harisen-runtime');

let input = '';
let finished = false;

function finish() {
  if (finished) return;
  finished = true;
  try {
    const data = JSON.parse(input.replace(/^\uFEFF/, '') || '{}');
    const mode = readMode(data.session_id || null);
    if (!mode || mode === 'off') {
      process.stdout.write('{}');
    } else {
      writeHookOutput('SubagentStart', mode, getHarisenInstructions(mode));
    }
  } catch {
    // Never prevent a subagent from starting because the overlay failed.
    process.stdout.write('{}');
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
