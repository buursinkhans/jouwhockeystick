/**
 * Which automations are broken (decision log 2026-12-26)? A failure has to
 * reach the owner, not stay in a log. Pure; scripts/failure-alerts.ts reads the
 * runs and writes the issues.
 */

/** Pull-request checks: their failures show on the pull request itself. */
export const PULL_REQUEST_ONLY = ['.github/workflows/ci.yml', '.github/workflows/review.yml', '.github/workflows/claude.yml'];

export type Workflow = { id: number; name: string; path: string; state: string };
export type Run = { conclusion: string | null; url: string };

export type Health = { state: 'broken'; reason: string; url: string } | { state: 'ok' } | { state: 'unknown' };

const FAILED = ['failure', 'timed_out', 'startup_failure'];

/** `runs` are the latest completed runs on main, newest first. Cancelled and skipped runs say nothing. */
export function health(workflow: Workflow, runs: readonly Run[]): Health {
  if (workflow.state === 'disabled_inactivity') return { state: 'broken', reason: 'GitHub heeft de planning uitgezet wegens inactiviteit', url: '' };
  if (workflow.state !== 'active') return { state: 'unknown' };
  const last = runs.find((run) => run.conclusion === 'success' || FAILED.includes(run.conclusion ?? ''));
  if (!last) return { state: 'unknown' };
  return last.conclusion === 'success' ? { state: 'ok' } : { state: 'broken', reason: 'de laatste run is mislukt', url: last.url };
}

export const issueTitle = (workflow: Workflow) => `Storing: ${workflow.name}`;

export type Action = { type: 'open' | 'comment' | 'close'; title: string; body: string; number?: number };

/** One issue per workflow. A comment only when a new run failed, so nobody gets the same mail twice. */
export function action(workflow: Workflow, result: Health, open: { number: number; text: string } | undefined, owner: string): Action | null {
  const title = issueTitle(workflow);
  if (result.state === 'ok') return open ? { type: 'close', title, number: open.number, body: 'De laatste run is weer geslaagd.' } : null;
  if (result.state !== 'broken') return null;
  const body = `@${owner} ${workflow.name}: ${result.reason}.${result.url ? `\n\n${result.url}` : ''}`;
  if (!open) return { type: 'open', title, body };
  return open.text.includes(result.url || result.reason) ? null : { type: 'comment', title, body, number: open.number };
}
