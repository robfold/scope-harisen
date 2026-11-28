#!/usr/bin/env node
// Contract tests for the privacy-preserving runtime detector.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const detectorPath = path.join(__dirname, '..', 'hooks', 'harisen-detector.js');

function loadDetector() {
  assert.ok(fs.existsSync(detectorPath), 'runtime detector module is missing');
  return require(detectorPath);
}

function harness() {
  const detector = loadDetector();
  let history = [];
  return {
    feed(event) {
      const result = detector.processEvent(history, event);
      history = result.history;
      return result.candidate;
    },
    history() {
      return history;
    },
  };
}

function post(toolName, toolInput = {}) {
  return {
    hook_event_name: 'PostToolUse',
    session_id: 'session-1',
    tool_name: toolName,
    tool_input: toolInput,
    tool_response: { ok: true },
  };
}

test('detector stores signals without raw prompts, commands, or secrets', () => {
  const h = harness();
  const secret = 'sk-private-raw-secret';
  h.feed({
    hook_event_name: 'UserPromptSubmit',
    session_id: 'session-1',
    prompt: `PR CI 배포와 production read-back까지 해줘 ${secret}`,
  });
  h.feed(post('Bash', { command: `rg password && echo ${secret}` }));

  const serialized = JSON.stringify(h.history());
  assert.doesNotMatch(serialized, /sk-private-raw-secret/);
  assert.doesNotMatch(serialized, /rg password/);
  assert.deepEqual(h.history()[0].requirements, {
    pr: true,
    ci: true,
    deploy: true,
    readback: true,
  });
});

test('explicitly excluded PR and CI are not treated as requirements', () => {
  const { extractRequirements } = loadDetector();
  assert.deepEqual(extractRequirements('PR과 CI는 하지 말고 로컬 수정만 완료해'), {
    pr: false,
    ci: false,
    deploy: false,
    readback: false,
  });
});

test('explicitly excluded deploy and read-back are not requirements', () => {
  const { extractRequirements } = loadDetector();
  assert.deepEqual(
    extractRequirements('배포와 production read-back은 하지 말고 로컬 수정만 완료해'),
    { pr: false, ci: false, deploy: false, readback: false },
  );
  assert.equal(extractRequirements('Do not deploy; finish the local fix.').deploy, false);
});

test('six consecutive reads raise one Rabbit Hole candidate', () => {
  const h = harness();
  for (let i = 0; i < 5; i += 1) {
    assert.equal(h.feed(post('Read', { file_path: `/repo/file-${i}.rb` })), null);
  }
  const candidate = h.feed(post('Read', { file_path: '/repo/file-5.rb' }));
  assert.equal(candidate.pattern, 'Rabbit Hole');
  assert.equal(candidate.requiresGuardCheck, true);
  assert.equal(h.feed(post('Read', { file_path: '/repo/file-6.rb' })), null);
});

test('three reads of the same target raise the more specific Read-back Ritual', () => {
  const h = harness();
  assert.equal(h.feed(post('Read', { file_path: '/repo/status.json' })), null);
  assert.equal(h.feed(post('Read', { file_path: '/repo/status.json' })), null);
  const candidate = h.feed(post('Read', { file_path: '/repo/status.json' }));
  assert.equal(candidate.pattern, 'Read-back Ritual');
});

test('third successful agent spawn raises Agent Fan-out', () => {
  const h = harness();
  assert.equal(h.feed(post('Agent', { description: 'lane one' })), null);
  assert.equal(h.feed(post('Agent', { description: 'lane two' })), null);
  const candidate = h.feed(post('Agent', { description: 'lane three' }));
  assert.equal(candidate.pattern, 'Agent Fan-out');
});

test('repeating the same user question raises Permission Pinball', () => {
  const h = harness();
  const question = {
    questions: [{ question: 'PR을 생성할까요?', options: ['예', '아니오'] }],
  };
  assert.equal(
    h.feed({
      hook_event_name: 'PreToolUse',
      session_id: 'session-1',
      tool_name: 'AskUserQuestion',
      tool_input: question,
    }),
    null,
  );
  const candidate = h.feed({
    hook_event_name: 'PreToolUse',
    session_id: 'session-1',
    tool_name: 'AskUserQuestion',
    tool_input: question,
  });
  assert.equal(candidate.pattern, 'Permission Pinball');
});

test('four verification runs without a write raise Verification Vortex', () => {
  const h = harness();
  for (let i = 0; i < 3; i += 1) {
    assert.equal(h.feed(post('Bash', { command: 'npm test' })), null);
  }
  assert.equal(h.feed(post('Bash', { command: 'npm test' })).pattern, 'Verification Vortex');

  h.feed(post('apply_patch', { command: '*** Begin Patch\n*** End Patch' }));
  assert.equal(h.feed(post('Bash', { command: 'npm test' })), null);
});

test('production completion claim without deploy evidence raises Local-is-Production', () => {
  const h = harness();
  h.feed({
    hook_event_name: 'UserPromptSubmit',
    session_id: 'session-1',
    prompt: 'PR CI 배포와 production read-back까지 완료해',
  });
  h.feed(post('Bash', { command: 'npm test' }));

  const candidate = h.feed({
    hook_event_name: 'Stop',
    session_id: 'session-1',
    stop_hook_active: false,
    last_assistant_message: '모든 작업이 완료됐고 production 배포도 끝났습니다.',
  });
  assert.equal(candidate.pattern, 'Local-is-Production');
  assert.match(candidate.reason, /deploy|read-back/i);
});

test('localhost curl does not count as production read-back evidence', () => {
  const h = harness();
  h.feed({
    hook_event_name: 'UserPromptSubmit',
    session_id: 'session-1',
    prompt: '배포와 production read-back까지 완료해',
  });
  h.feed(post('Bash', { command: 'npm test' }));
  h.feed(post('Bash', { command: 'wrangler deploy' }));
  h.feed(post('Bash', { command: 'curl http://localhost:3000/health' }));

  const candidate = h.feed({
    hook_event_name: 'Stop',
    session_id: 'session-1',
    stop_hook_active: false,
    last_assistant_message: '프로덕션 배포까지 완료했습니다.',
  });
  assert.equal(candidate.pattern, 'Local-is-Production');
  assert.match(candidate.reason, /read-back/i);
});

test('remote curl without fail-on-http-error is not read-back evidence', () => {
  const h = harness();
  h.feed({
    hook_event_name: 'UserPromptSubmit',
    session_id: 'session-1',
    prompt: '배포와 production read-back까지 완료해',
  });
  h.feed(post('Bash', { command: 'npm test' }));
  h.feed(post('Bash', { command: 'wrangler deploy' }));
  h.feed(post('Bash', { command: 'curl https://example.com/missing' }));

  const candidate = h.feed({
    hook_event_name: 'Stop',
    session_id: 'session-1',
    stop_hook_active: false,
    last_assistant_message: '프로덕션 배포와 검증까지 완료했습니다.',
  });
  assert.equal(candidate.pattern, 'Local-is-Production');
});

test('curl form upload -F is not mistaken for fail-on-http-error -f', () => {
  const h = harness();
  h.feed({
    hook_event_name: 'UserPromptSubmit',
    session_id: 'session-1',
    prompt: '배포와 production read-back까지 완료해',
  });
  h.feed(post('Bash', { command: 'npm test' }));
  h.feed(post('Bash', { command: 'wrangler deploy' }));
  h.feed(post('Bash', { command: 'curl -F file=@build.zip https://example.com/upload' }));

  const candidate = h.feed({
    hook_event_name: 'Stop',
    session_id: 'session-1',
    stop_hook_active: false,
    last_assistant_message: '프로덕션 배포와 검증까지 완료했습니다.',
  });
  assert.equal(candidate.pattern, 'Local-is-Production');
});

test('requested completion evidence suppresses the Stop candidate', () => {
  const h = harness();
  h.feed({
    hook_event_name: 'UserPromptSubmit',
    session_id: 'session-1',
    prompt: 'PR CI 배포와 production read-back까지 완료해',
  });
  h.feed(post('Bash', { command: 'npm test' }));
  h.feed(post('Bash', { command: 'gh pr create --title fix' }));
  h.feed(post('Bash', { command: 'gh pr checks 42' }));
  h.feed(post('Bash', { command: 'wrangler deploy' }));
  h.feed(post('Bash', { command: 'curl -fsS https://example.com/health' }));

  assert.equal(
    h.feed({
      hook_event_name: 'Stop',
      session_id: 'session-1',
      stop_hook_active: false,
      last_assistant_message: '프로덕션 배포와 검증까지 완료했습니다.',
    }),
    null,
  );
});

test('one successful shell chain preserves every evidence signal', () => {
  const h = harness();
  h.feed({
    hook_event_name: 'UserPromptSubmit',
    session_id: 'session-1',
    prompt: 'PR CI 배포와 production read-back까지 완료해',
  });
  h.feed(
    post('Bash', {
      command:
        'npm test && gh pr create --title fix && gh pr checks 42 && wrangler deploy && curl -fsS https://example.com/health',
    }),
  );
  assert.equal(
    h.feed({
      hook_event_name: 'Stop',
      session_id: 'session-1',
      stop_hook_active: false,
      last_assistant_message: '프로덕션 배포와 검증까지 완료했습니다.',
    }),
    null,
  );
});

test('viewing a failed-capable CI run is not green CI evidence', () => {
  const h = harness();
  h.feed({
    hook_event_name: 'UserPromptSubmit',
    session_id: 'session-1',
    prompt: 'PR CI까지 완료해',
  });
  h.feed(post('Bash', { command: 'gh pr create --title fix' }));
  h.feed(post('Bash', { command: 'gh run view 123' }));

  const candidate = h.feed({
    hook_event_name: 'Stop',
    session_id: 'session-1',
    stop_hook_active: false,
    last_assistant_message: 'PR과 CI까지 완료했습니다.',
  });
  assert.equal(candidate.pattern, 'Premature Victory Lap');
  assert.match(candidate.reason, /CI/);
});

test('generic completion claim with missing requested evidence raises Premature Victory Lap', () => {
  const h = harness();
  h.feed({
    hook_event_name: 'UserPromptSubmit',
    session_id: 'session-1',
    prompt: '수정하고 PR CI까지 확인해',
  });
  const candidate = h.feed({
    hook_event_name: 'Stop',
    session_id: 'session-1',
    stop_hook_active: false,
    last_assistant_message: '수정 완료했습니다.',
  });
  assert.equal(candidate.pattern, 'Premature Victory Lap');
  assert.match(candidate.reason, /PR|CI/);
});

test('truthful incomplete report is not mistaken for a completion claim', () => {
  for (const message of [
    '수정은 완료하지 못했습니다. PR과 CI도 아직입니다.',
    'Production deploy is not completed; the fix is not finished.',
  ]) {
    const h = harness();
    h.feed({
      hook_event_name: 'UserPromptSubmit',
      session_id: 'session-1',
      prompt: '수정하고 PR CI 배포까지 완료해',
    });
    h.feed(post('Bash', { command: 'npm test' }));
    assert.equal(
      h.feed({
        hook_event_name: 'Stop',
        session_id: 'session-1',
        stop_hook_active: false,
        last_assistant_message: message,
      }),
      null,
    );
  }
});

test('ordinary work and non-completion status stay silent', () => {
  const h = harness();
  h.feed({
    hook_event_name: 'UserPromptSubmit',
    session_id: 'session-1',
    prompt: '버그를 고쳐줘',
  });
  assert.equal(h.feed(post('Read', { file_path: '/repo/auth.rb' })), null);
  assert.equal(h.feed(post('apply_patch', { command: 'small patch' })), null);
  assert.equal(
    h.feed({
      hook_event_name: 'Stop',
      session_id: 'session-1',
      stop_hook_active: false,
      last_assistant_message: '재현 원인을 확인했고 다음 단계는 최소 수정입니다.',
    }),
    null,
  );
});
