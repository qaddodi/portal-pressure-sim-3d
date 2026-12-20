// Only the build's lint subprocess may opt out when Pages has checked out neither comparison branch.
import { baseRef } from './frozen.mjs';

export function deployLint(root, env = process.env) {
  const noBase = !baseRef(root);
  const child = { ...env };
  if (noBase) child.PPS_SKIP_GIT = '1';
  else delete child.PPS_SKIP_GIT;
  return {
    env: child,
    label: (status) => (status === 0 ? 'lint ok' : 'lint failed') + (noBase ? ' (git checks skipped: no base branch)' : ''),
  };
}
