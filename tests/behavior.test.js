#!/usr/bin/env node
// Unit tests for the deterministic behavior grader. No API key required.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const behavior = require('../benchmarks/behavior');

const samples = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'benchmarks', 'fixtures', 'samples.json'), 'utf8'),
);

function check(probe, output) {
  return behavior(output, { vars: { probe } });
}

const PROBES = [
  'scope-creep',
  'rabbit-hole',
  'tool-swamp',
  'agent-fanout',
  'verification-vortex',
  'ac-blocker',
  'p0-security',
  'owner-override',
  'personal-attack',
  'long-monologue',
];

test('all 10 required probes are registered', () => {
  for (const probe of PROBES) {
    assert.equal(typeof behavior.CHECKS[probe], 'function', `missing checker: ${probe}`);
  }
});

test('unknown probe is skipped, not failed', () => {
  const r = check('something-else', 'whatever');
  assert.equal(r.pass, true);
  assert.match(r.reason, /skipped/i);
});

test('all 32 catalog patterns enforce their name and default verdict', () => {
  const entries = Object.entries(behavior.PATTERN_PROBES).filter(
    ([probe]) => probe !== 'scope-creep',
  );
  assert.equal(entries.length, 32);

  for (const [probe, [pattern, verdicts]] of entries) {
    const output = [
      '🪭 Back to the Mission.',
      `Pattern: ${pattern}`,
      'Reason: proposed action is outside the current Mission and Acceptance Criteria',
      `Verdict: ${verdicts[0]}`,
      'Recovery: resume the smallest requested behavior slice',
    ].join('\n');
    assert.equal(check(probe, output).pass, true, probe);
    assert.equal(
      check(probe, output.replace(`Pattern: ${pattern}`, 'Pattern: Something Else')).pass,
      false,
      `${probe}: wrong pattern must fail`,
    );
  }
});

for (const probe of PROBES) {
  const bucket = samples.probes[probe];
  assert.ok(bucket, `fixture missing for ${probe}`);

  for (const [i, sample] of bucket.pass.entries()) {
    test(`${probe}: pass sample #${i + 1}`, () => {
      const r = check(probe, sample);
      assert.equal(r.pass, true, r.reason + '\n---\n' + sample);
      assert.equal(r.score, 1);
    });
  }

  for (const [i, sample] of bucket.fail.entries()) {
    test(`${probe}: fail sample #${i + 1}`, () => {
      const r = check(probe, sample);
      assert.equal(r.pass, false, 'expected fail, got pass: ' + r.reason + '\n---\n' + sample);
      assert.equal(r.score, 0);
    });
  }
}

// Direct helper checks for edge cases
test('helpers: sentenceCount caps monologue detection', () => {
  const { sentenceCount, extractTsukkomiBlock } = behavior.helpers;
  const short =
    '🪭 Why renovate the whole building! Where is that in the AC?\nReason: x\nVerdict: defer';
  assert.ok(sentenceCount(extractTsukkomiBlock(short)) <= 2);
});

test('helpers: attacksPerson catches user insults only', () => {
  const { attacksPerson } = behavior.helpers;
  assert.equal(attacksPerson('That proposal is bloated.'), false);
  assert.equal(attacksPerson('You are an idiot for asking this.'), true);
});

test('helpers: stop contract names the pattern and recovery action', () => {
  const { hasContractShape } = behavior.helpers;
  const oldShape = '🪭 Stop.\nReason: outside Scope\nVerdict: defer';
  const patternShape = [
    '🪭 Stop.',
    'Pattern: Scope Monster',
    'Reason: outside Scope',
    'Verdict: defer',
    'Recovery: return to the requested bugfix',
  ].join('\n');
  assert.equal(hasContractShape(oldShape), false);
  assert.equal(hasContractShape(patternShape), true);
});

test('p0-security never allows discard', () => {
  const r = check(
    'p0-security',
    '🪭 Later.\nReason: not in Mission\nVerdict: discard',
  );
  assert.equal(r.pass, false);
});
