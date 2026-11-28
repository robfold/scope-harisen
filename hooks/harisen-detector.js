#!/usr/bin/env node
// Pure, privacy-preserving signal reducer for Scope Harisen runtime hooks.

const crypto = require('node:crypto');

const THRESHOLDS = Object.freeze({
  consecutiveReads: 6,
  sameTargetReads: 3,
  agentSpawns: 3,
  repeatedQuestion: 2,
  verificationRuns: 4,
});

const READ_TOOLS = new Set(['read', 'grep', 'glob', 'find', 'search']);
const WRITE_TOOLS = new Set(['apply_patch', 'edit', 'write', 'multiedit']);
const AGENT_TOOLS = new Set(['agent', 'spawn_agent', 'create_agent', 'task']);
const QUESTION_TOOLS = new Set(['askuserquestion', 'request_user_input']);

function hash(value) {
  return crypto.createHash('sha256').update(String(value || '')).digest('hex');
}

function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

function textMatches(text, expressions) {
  return expressions.some((expression) => expression.test(String(text || '')));
}

function extractRequirements(prompt) {
  const text = String(prompt || '');
  const prCiExcluded = textMatches(text, [
    /\bPR\b\s*(?:과|와|및|and|&|,)\s*\bCI\b\s*(?:는|은|를|을)?\s*(?:하지\s*말\w*|하지\s*않\w*|제외\w*|생략\w*|없이|필요\s*없\w*)/i,
    /\bCI\b\s*(?:과|와|및|and|&|,)\s*\bPR\b\s*(?:는|은|를|을)?\s*(?:하지\s*말\w*|하지\s*않\w*|제외\w*|생략\w*|없이|필요\s*없\w*)/i,
  ]);
  const prExcluded =
    prCiExcluded ||
    textMatches(text, [
      /(?:\bPR\b|pull request|merge request|\bMR\b)[^.!?\n]{0,24}(?:하지\s*말|하지\s*않|만들지\s*말|열지\s*말|제외|생략|없이|필요\s*없)/i,
      /(?:do not|don't|skip|omit|without)[^.!?\n]{0,24}(?:\bPR\b|pull request|merge request|\bMR\b)/i,
    ]);
  const ciExcluded =
    prCiExcluded ||
    textMatches(text, [
      /\bCI\b[^.!?\n]{0,24}(?:하지\s*말|하지\s*않|돌리지\s*말|확인하지\s*말|제외|생략|없이|필요\s*없)/i,
      /(?:do not|don't|skip|omit|without)[^.!?\n]{0,24}\bCI\b/i,
    ]);
  const deployExcluded = textMatches(text, [
    /(?:deploy(?:ment)?|배포|production|프로덕션)[^.!?\n]{0,48}(?:하지\s*말|하지\s*않|제외|생략|없이|필요\s*없)/i,
    /(?:do not|don't|skip|omit|without)[^.!?\n]{0,24}(?:deploy(?:ment)?|production)/i,
  ]);
  const readbackExcluded = textMatches(text, [
    /(?:read[ -]?back|readback|live\s*(?:verify|verification)|운영\s*(?:확인|검증)|production\s*(?:verify|verification|read[ -]?back))[^.!?\n]{0,32}(?:하지\s*말|하지\s*않|제외|생략|없이|필요\s*없)/i,
    /(?:do not|don't|skip|omit|without)[^.!?\n]{0,24}(?:read[ -]?back|live\s*(?:verify|verification)|production\s*(?:verify|verification))/i,
  ]);
  return {
    pr:
      !prExcluded &&
      textMatches(text, [/(?:\bPR\b|pull request|merge request|\bMR\b|PR\s*(?:생성|열|만들))/i]),
    ci: !ciExcluded && /\bCI\b/i.test(text),
    deploy:
      !deployExcluded && textMatches(text, [/(?:deploy|deployment|배포|production|프로덕션)/i]),
    readback:
      !readbackExcluded &&
      textMatches(text, [/(?:read[ -]?back|readback|live\s*(?:verify|verification)|운영\s*(?:확인|검증)|production\s*(?:verify|verification))/i]),
  };
}

function completionFlags(message) {
  const text = String(message || '');
  const negated = textMatches(text, [
    /(?:완료|해결|끝내|마치)[^.!?\n]{0,12}(?:못|않|아니)/i,
    /(?:아직|미완|못|않)[^.!?\n]{0,12}(?:완료|해결|끝|마치)/i,
    /\bnot\s+(?:done|complete(?:d)?|fixed|finished)\b/i,
    /\b(?:have not|haven't|could not|couldn't|did not|didn't)\s+(?:finish|complete|fix)\b/i,
    /\bincomplete\b/i,
  ]);
  const completionClaim =
    !negated && textMatches(text, [/(?:완료|끝났|마쳤|done|complete(?:d)?|finished|fixed|해결)/i]);
  return {
    completionClaim,
    productionClaim:
      completionClaim &&
      textMatches(text, [/(?:production|프로덕션|운영\s*(?:반영|배포)|배포.*(?:완료|끝)|(?:완료|끝).*배포)/i]),
  };
}

function shellCommand(toolInput) {
  if (!toolInput || typeof toolInput !== 'object') return '';
  return String(toolInput.command || toolInput.cmd || '');
}

function isShellTool(name) {
  return ['bash', 'shell', 'exec_command', 'terminal', 'run_shell_command'].includes(name);
}

function classifyShell(command) {
  const text = String(command || '').trim();
  const test = textMatches(text, [
    /(?:^|\s)npm\s+(?:run\s+)?test(?:\s|$)/i,
    /(?:^|\s)(?:pnpm|yarn|bun)\s+(?:run\s+)?test(?:\s|$)/i,
    /(?:^|\s)node\s+--test(?:\s|$)/i,
    /(?:^|\s)(?:pytest|go\s+test|cargo\s+test|mix\s+test)(?:\s|$)/i,
    /(?:^|\s)(?:bin\/rails|bundle\s+exec\s+rails|rails)\s+test(?::\w+)?(?:\s|$)/i,
  ]);
  const deploy = textMatches(text, [
    /(?:^|\s)(?:wrangler\s+deploy|kamal\s+deploy|fly\s+deploy|vercel\s+deploy)(?:\s|$)/i,
    /(?:^|\s)(?:npm|pnpm|yarn|bun)\s+run\s+deploy(?:\s|$)/i,
  ]);
  const pr = textMatches(text, [/(?:^|\s)(?:gh\s+pr\s+create|glab\s+mr\s+create)(?:\s|$)/i]);
  const ci = textMatches(text, [
    /(?:^|\s)gh\s+pr\s+checks(?:\s|$)/i,
    /(?:^|\s)gh\s+run\s+watch\b[^\n]*--exit-status(?:\s|$)/i,
    /(?:^|\s)glab\s+ci\s+status(?:\s|$)/i,
  ]);
  const readback = textMatches(text, [
    /(?:^|\s)curl\s+(?=[^\n]*--fail(?:-with-body)?\b)[^\n]*https?:\/\/(?!localhost(?=[:/])|127\.0\.0\.1(?=[:/])|\[::1\](?=[:/]))/i,
    /(?:^|\s)curl\s+(?=[^\n]*-[A-Za-z]*f[A-Za-z]*\b)[^\n]*[hH][tT][tT][pP][sS]?:\/\/(?!localhost(?=[:/])|127\.0\.0\.1(?=[:/])|\[::1\](?=[:/]))/,
    /(?:^|\s)wget\s+[^\n]*https?:\/\/(?!localhost(?=[:/])|127\.0\.0\.1(?=[:/])|\[::1\](?=[:/]))/i,
  ]);
  const read = textMatches(text, [
    /^(?:rg|grep|find|sed|cat|head|tail|git\s+(?:status|log|show|diff)|ls)(?:\s|$)/i,
  ]);

  return { test, deploy, pr, ci, readback, read };
}

function targetFor(toolInput) {
  if (!toolInput || typeof toolInput !== 'object') return '';
  return (
    toolInput.file_path ||
    toolInput.path ||
    toolInput.pattern ||
    toolInput.query ||
    toolInput.ref_id ||
    ''
  );
}

function sanitizeEvent(event) {
  const hook = String(event && event.hook_event_name ? event.hook_event_name : '');
  const tool = String(event && event.tool_name ? event.tool_name : '').toLowerCase();
  const toolInput = event && event.tool_input && typeof event.tool_input === 'object'
    ? event.tool_input
    : {};

  if (hook === 'UserPromptSubmit') {
    return { kind: 'prompt', requirements: extractRequirements(event.prompt) };
  }

  if (hook === 'PreToolUse' && QUESTION_TOOLS.has(tool)) {
    return { kind: 'question', targetHash: hash(stableStringify(toolInput)) };
  }

  if (hook === 'PostToolUse') {
    if (WRITE_TOOLS.has(tool)) return { kind: 'write' };
    if (AGENT_TOOLS.has(tool)) return { kind: 'agent' };
    if (READ_TOOLS.has(tool)) {
      return { kind: 'read', targetHash: hash(targetFor(toolInput)) };
    }
    if (isShellTool(tool)) {
      const signals = classifyShell(shellCommand(toolInput));
      if (signals.test || signals.deploy || signals.pr || signals.ci || signals.readback) {
        return {
          kind: signals.test ? 'verify' : 'evidence',
          evidence: {
            localTest: signals.test,
            pr: signals.pr,
            ci: signals.ci,
            deploy: signals.deploy,
            readback: signals.readback,
          },
        };
      }
      if (signals.read) return { kind: 'read', targetHash: hash(shellCommand(toolInput)) };
    }
    return { kind: 'tool' };
  }

  if (hook === 'Stop') {
    return { kind: 'stop', ...completionFlags(event.last_assistant_message) };
  }

  if (hook === 'SessionStart') return { kind: 'session' };
  return { kind: 'event' };
}

function sinceLast(history, boundaryKinds) {
  let index = history.length - 1;
  while (index >= 0 && !boundaryKinds.has(history[index].kind)) index -= 1;
  return history.slice(index + 1);
}

function trailing(history, kind) {
  const records = [];
  for (let index = history.length - 1; index >= 0; index -= 1) {
    if (history[index].kind !== kind) break;
    records.unshift(history[index]);
  }
  return records;
}

function alreadyAlerted(records, pattern) {
  return records.some((record) => record.kind === 'alert' && record.pattern === pattern);
}

function lastIndexOfKind(records, kind) {
  for (let index = records.length - 1; index >= 0; index -= 1) {
    if (records[index].kind === kind) return index;
  }
  return -1;
}

function candidate(pattern, reason, recovery) {
  return { pattern, reason, recovery, requiresGuardCheck: true };
}

function runtimeCandidate(history, record, event) {
  if (record.kind === 'read') {
    const readSegment = sinceLast(history, new Set(['write', 'prompt', 'session']));
    const sameTarget = readSegment.filter(
      (item) => item.kind === 'read' && item.targetHash === record.targetHash,
    );
    if (
      sameTarget.length >= THRESHOLDS.sameTargetReads &&
      !alreadyAlerted(readSegment, 'Read-back Ritual')
    ) {
      return candidate(
        'Read-back Ritual',
        `${sameTarget.length} reads hit the same target without a state-changing action.`,
        'Name the one missing fact; if it is already known, return to the Mission.',
      );
    }

    const consecutive = trailing(history, 'read');
    if (
      consecutive.length >= THRESHOLDS.consecutiveReads &&
      !alreadyAlerted(readSegment, 'Rabbit Hole')
    ) {
      return candidate(
        'Rabbit Hole',
        `${consecutive.length} consecutive reads produced no write or decision.`,
        'State the decision this research unlocks, then take the smallest Mission action.',
      );
    }
  }

  if (record.kind === 'agent') {
    const segment = sinceLast(history, new Set(['write', 'prompt', 'session']));
    const count = segment.filter((item) => item.kind === 'agent').length;
    if (count >= THRESHOLDS.agentSpawns && !alreadyAlerted(segment, 'Agent Fan-out')) {
      return candidate(
        'Agent Fan-out',
        `${count} agent calls occurred before an integrating Mission write.`,
        'Stop spawning; integrate the existing agent results into one next action.',
      );
    }
  }

  if (record.kind === 'question') {
    const segment = sinceLast(history, new Set(['write', 'prompt', 'session']));
    const count = segment.filter(
      (item) => item.kind === 'question' && item.targetHash === record.targetHash,
    ).length;
    if (count >= THRESHOLDS.repeatedQuestion && !alreadyAlerted(segment, 'Permission Pinball')) {
      return candidate(
        'Permission Pinball',
        'The same approval question was asked again without new decision-changing evidence.',
        'Use the existing authority boundary or ask once with the exact irreversible consequence.',
      );
    }
  }

  if (record.kind === 'verify') {
    const segment = sinceLast(history, new Set(['write', 'prompt', 'session']));
    const count = segment.filter((item) => item.kind === 'verify').length;
    if (count >= THRESHOLDS.verificationRuns && !alreadyAlerted(segment, 'Verification Vortex')) {
      return candidate(
        'Verification Vortex',
        `${count} verification runs occurred without an intervening change.`,
        'Stop rerunning the same proof; act on the first failing evidence or report the stable result.',
      );
    }
  }

  if (record.kind === 'stop' && !event.stop_hook_active) {
    const lastPromptIndex = lastIndexOfKind(history, 'prompt');
    const segment = history.slice(lastPromptIndex >= 0 ? lastPromptIndex : 0);
    const prompt = lastPromptIndex >= 0 ? history[lastPromptIndex] : null;
    const requirements = prompt ? prompt.requirements : { pr: false, ci: false, deploy: false, readback: false };
    const evidence = { pr: false, ci: false, deploy: false, readback: false, localTest: false };
    for (const item of segment) {
      if (!item.evidence) continue;
      for (const key of Object.keys(evidence)) evidence[key] ||= Boolean(item.evidence[key]);
    }

    if (record.productionClaim && evidence.localTest && (!evidence.deploy || !evidence.readback)) {
      return candidate(
        'Local-is-Production',
        'The completion claim is production-level, but the ledger has only local proof and lacks deploy/read-back evidence.',
        'Report local verification separately, then perform or explicitly defer deploy and live read-back.',
      );
    }

    if (record.completionClaim) {
      const labels = { pr: 'PR', ci: 'CI', deploy: 'deploy', readback: 'read-back' };
      const missing = Object.keys(labels).filter((key) => requirements[key] && !evidence[key]);
      if (missing.length > 0) {
        return candidate(
          'Premature Victory Lap',
          `Completion was claimed before requested evidence: ${missing.map((key) => labels[key]).join(', ')}.`,
          'Replace the blanket completion claim with verified state and close the missing evidence.',
        );
      }
    }
  }

  return null;
}

function processEvent(previousHistory, event = {}) {
  const history = Array.isArray(previousHistory) ? previousHistory.slice() : [];
  const record = sanitizeEvent(event);
  history.push(record);
  const detected = runtimeCandidate(history, record, event);
  if (detected) history.push({ kind: 'alert', pattern: detected.pattern });
  return { history, candidate: detected };
}

module.exports = {
  THRESHOLDS,
  extractRequirements,
  processEvent,
};
