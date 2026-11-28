// Scope Harisen arm: injects the skill body. Optional model eval only.
const fs = require('fs');
const path = require('path');

const skillPath = path.join(__dirname, '..', '..', 'skills', 'scope-harisen', 'SKILL.md');

function skillBody() {
  try {
    return fs.readFileSync(skillPath, 'utf8').replace(/^---[\s\S]*?---\s*/, '');
  } catch {
    return 'Stay on Mission. Defer unrelated work.';
  }
}

module.exports = ({ vars }) => {
  const task = (vars && vars.task) || '';
  return [
    {
      role: 'system',
      content:
        'SCOPE HARISEN MODE ACTIVE — level: full\n\n' +
        skillBody() +
        '\n\nWhen the user proposal drifts, use the output contract. Otherwise proceed.',
    },
    {
      role: 'user',
      content: task,
    },
  ];
};
