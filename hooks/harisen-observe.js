#!/usr/bin/env node
// Persist sanitized hook signals and surface candidates without denying tool calls.

const fs = require('node:fs');
const path = require('node:path');
const { processEvent } = require('./harisen-detector');
const { clearMode, readMode, statePath } = require('./harisen-runtime');

const MAX_LEDGER_BYTES = 256 * 1024;
const MAX_HISTORY_RECORDS = 2000;
const LEDGER_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
const LOCK_WAIT_MS = 750;
const STALE_LOCK_MS = 5000;
const sleepSignal = new Int32Array(new SharedArrayBuffer(4));

let input = '';
let finished = false;

function emit(value) {
  process.stdout.write(JSON.stringify(value));
}

function safeSessionId(value) {
  const safe = String(value || 'session').replace(/[^a-zA-Z0-9_.-]/g, '_').slice(0, 96);
  return safe || 'session';
}

function ledgerPath(event) {
  return path.join(
    path.dirname(statePath),
    '.scope-harisen-ledger',
    `${safeSessionId(event.session_id)}.jsonl`,
  );
}

function secureDirectory(directory) {
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  try {
    fs.chmodSync(directory, 0o700);
  } catch {
    // Windows and restricted filesystems may not expose POSIX modes.
  }
}

function secureFile(file) {
  try {
    fs.chmodSync(file, 0o600);
  } catch {
    // Best effort on non-POSIX filesystems.
  }
}

function readHistory(file) {
  try {
    const records = [];
    for (const line of fs
      .readFileSync(file, 'utf8')
      .split(/\r?\n/)
      .filter(Boolean)) {
      try {
        records.push(JSON.parse(line));
      } catch {
        // Preserve the valid history around a partial or damaged line.
      }
    }
    return records.slice(-MAX_HISTORY_RECORDS);
  } catch {
    return [];
  }
}

function appendRecords(file, records) {
  if (records.length === 0) return;
  secureDirectory(path.dirname(file));
  fs.appendFileSync(file, records.map((record) => JSON.stringify(record)).join('\n') + '\n', {
    mode: 0o600,
  });
  secureFile(file);

  try {
    if (fs.statSync(file).size > MAX_LEDGER_BYTES) {
      const compacted = readHistory(file).slice(-Math.floor(MAX_HISTORY_RECORDS / 2));
      fs.writeFileSync(
        file,
        compacted.map((record) => JSON.stringify(record)).join('\n') + '\n',
        { mode: 0o600 },
      );
      secureFile(file);
    }
  } catch {
    // A size check must not break hook delivery.
  }
}

function acquireLedgerLock(file) {
  const lockFile = `${file}.lock`;
  secureDirectory(path.dirname(file));
  const deadline = Date.now() + LOCK_WAIT_MS;

  while (Date.now() < deadline) {
    try {
      const descriptor = fs.openSync(lockFile, 'wx', 0o600);
      return () => {
        try {
          fs.closeSync(descriptor);
        } finally {
          try {
            fs.unlinkSync(lockFile);
          } catch {
            // A released or externally cleaned lock is already harmless.
          }
        }
      };
    } catch (error) {
      if (error && error.code !== 'EEXIST') return null;
      try {
        if (Date.now() - fs.statSync(lockFile).mtimeMs > STALE_LOCK_MS) {
          fs.unlinkSync(lockFile);
          continue;
        }
      } catch {
        continue;
      }
      Atomics.wait(sleepSignal, 0, 0, 10);
    }
  }
  return null;
}

function resetLedger(file) {
  for (const target of [file, `${file}.lock`]) {
    try {
      fs.unlinkSync(target);
    } catch {
      // A new or cleanly ended session often has neither file.
    }
  }
}

function pruneOldLedgers(directory) {
  try {
    secureDirectory(directory);
    const cutoff = Date.now() - LEDGER_RETENTION_MS;
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      if (
        !entry.isFile() ||
        (!entry.name.endsWith('.jsonl') && !entry.name.endsWith('.jsonl.lock'))
      ) {
        continue;
      }
      const file = path.join(directory, entry.name);
      if (fs.statSync(file).mtimeMs < cutoff) fs.unlinkSync(file);
    }
  } catch {
    // Retention cleanup is best effort and must never block a session.
  }
}

function candidateContext(found) {
  return [
    `🪭 Pattern candidate: ${found.pattern}`,
    `Signal: ${found.reason}`,
    'This is a candidate, not a verdict. Apply the Scope Harisen Decision ladder before intervening.',
    `Suggested recovery: ${found.recovery}`,
  ].join('\n');
}

function finish() {
  if (finished) return;
  finished = true;

  try {
    const event = JSON.parse(input.replace(/^\uFEFF/, '') || '{}');
    const hook = String(event.hook_event_name || '');
    const file = ledgerPath(event);

    if (hook === 'SessionEnd') {
      clearMode(event.session_id || null);
      resetLedger(file);
      emit({});
      return;
    }

    if (hook === 'SessionStart') {
      pruneOldLedgers(path.dirname(file));
      if (/^(?:startup|clear)$/.test(String(event.source || 'startup'))) resetLedger(file);
    }

    const mode = readMode(event.session_id || null);
    if (!mode || mode === 'off' || (hook === 'Stop' && event.stop_hook_active)) {
      emit({});
      return;
    }

    const releaseLock = acquireLedgerLock(file);
    if (!releaseLock) {
      emit({});
      return;
    }

    let result;
    try {
      const history = readHistory(file);
      result = processEvent(history, event);
      appendRecords(file, result.history.slice(history.length));
    } finally {
      releaseLock();
    }

    if (!result.candidate) {
      emit({});
      return;
    }

    const context = candidateContext(result.candidate);
    if (hook === 'Stop') {
      if (mode === 'full' || mode === 'ultra') {
        emit({ decision: 'block', reason: context });
      } else {
        emit({});
      }
      return;
    }

    emit({
      systemMessage: `SCOPE-HARISEN:${String(mode).toUpperCase()}:CANDIDATE`,
      hookSpecificOutput: { hookEventName: hook, additionalContext: context },
    });
  } catch {
    // Runtime observation is advisory: malformed input and I/O failures fail open.
    emit({});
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
