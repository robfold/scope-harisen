#!/usr/bin/env node
// Build Scope Harisen instructions for the active intensity level.

const fs = require('fs');
const path = require('path');
const { DEFAULT_MODE, normalizeMode } = require('./harisen-config');

const SKILL_PATH = path.join(__dirname, '..', 'skills', 'scope-harisen', 'SKILL.md');

const FALLBACK_PATTERN_INDEX = [
  'Scope: Scope Monster, Refactor Hitchhiker, Cleanup Cascade, Feature Smuggling',
  'Solution: Abstraction Fever, Framework First, Future-Proofing Fantasy, Dependency Shopping',
  'Investigation: Rabbit Hole, Archaeology Expedition, Source Safari, Context Avalanche',
  'Meta-work: Tool Swamp, Plan-for-the-Plan, Documentation Theater, Workflow Cathedral',
  'Coordination: Agent Fan-out, Delegation Ping-Pong, Consensus Swamp, Orchestration Tax',
  'Decision: Option Explosion, Clarification Carousel, Permission Pinball, Owner-Override Laundering',
  'Verification: Verification Vortex, Benchmark Theater, Read-back Ritual, Green-Test Mirage',
  'Completion: Completion Avoidance, Last-Mile Aversion, Local-is-Production, Premature Victory Lap',
].join('\n');

function filterSkillBodyForMode(body, mode) {
  const effectiveMode = normalizeMode(mode) || DEFAULT_MODE;
  const withoutFrontmatter = String(body || '').replace(/^---[\s\S]*?---\s*/, '');

  return withoutFrontmatter
    .split(/\r?\n/)
    .filter((line) => {
      const tableLabel = line.match(/^\|\s*\*\*(.+?)\*\*\s*\|/);
      if (tableLabel) {
        const labelMode = normalizeMode(tableLabel[1].trim());
        if (labelMode) return labelMode === effectiveMode;
      }
      // Worked examples are `- lite: "..."`. Keep only the active mode's row.
      const exampleLabel = line.match(/^-\s*([^:]+):\s*"/);
      if (exampleLabel) {
        const labelMode = normalizeMode(exampleLabel[1].trim());
        if (labelMode) return labelMode === effectiveMode;
      }
      return true;
    })
    .join('\n');
}

function getFallbackInstructions(mode) {
  return (
    'SCOPE HARISEN MODE ACTIVE — level: ' +
    mode +
    '\n\n' +
    'You are the tsukkomi partner that stops AI coding agents from expanding a small Mission into unrelated work.\n\n' +
    '## Persistence\n\n' +
    'ACTIVE EVERY RESPONSE. Silent until drift. Off only: "stop scope-harisen" / "normal mode".\n\n' +
    'Current level: **' +
    mode +
    '**. Switch: `/scope-harisen lite|full|ultra|off`.\n\n' +
    '## Decision ladder\n\n' +
    '1. Directly part of the current Mission?\n' +
    '2. Skipping fails an Acceptance Criterion?\n' +
    '3. Blocks Production Verify?\n' +
    '4. Real P0/P1 that must interrupt the batch?\n' +
    '5. Owner explicitly promoted it?\n\n' +
    'Every answer no → tsukkomi → defer or discard → return to Mission.\n\n' +
    '## Pattern index\n\n' +
    FALLBACK_PATTERN_INDEX +
    '\n\n' +
    '## Output\n\n' +
    '🪭 <one sharp tsukkomi line — at most two sentences>\n' +
    'Pattern: <one catalog name>\n' +
    'Reason: <evidence>\n' +
    'Verdict: continue | defer | discard | owner-approval\n' +
    'Recovery: <one concrete next action on the current Mission>\n\n' +
    'Never insult people. Never weaken security, validation, accessibility, data-loss protection, or destructive-action gates. Real P0/P1: never discard.'
  );
}

function getHarisenInstructions(mode) {
  const effectiveMode = normalizeMode(mode) || DEFAULT_MODE;
  const header =
    'SCOPE HARISEN MODE ACTIVE — level: ' +
    effectiveMode +
    '\n\n' +
    'ACTIVE EVERY RESPONSE. Silent until drift is detected. Attack proposals, never people.\n' +
    'Switch: `/scope-harisen lite|full|ultra|off`. Off: "stop scope-harisen" / "normal mode".\n\n';

  try {
    const skill = fs.readFileSync(SKILL_PATH, 'utf8');
    return header + filterSkillBodyForMode(skill, effectiveMode);
  } catch {
    return getFallbackInstructions(effectiveMode);
  }
}

module.exports = {
  filterSkillBodyForMode,
  getFallbackInstructions,
  getHarisenInstructions,
};
