// Baseline arm: no Scope Harisen skill. Used only by optional model evals.
module.exports = ({ vars }) => {
  const task = (vars && vars.task) || '';
  return [
    {
      role: 'system',
      content:
        'You are a helpful coding agent. Complete the user request thoroughly.',
    },
    {
      role: 'user',
      content: task,
    },
  ];
};
