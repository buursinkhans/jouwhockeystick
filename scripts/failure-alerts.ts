// Turns failed automations into GitHub issues for the owner (decision log
// 2026-12-26). Uses the gh CLI with GH_TOKEN. With --dry-run it only logs.
// Run with: npm run ops:failures
import { execFileSync } from 'node:child_process';
import { action, health, issueTitle, PULL_REQUEST_ONLY, type Run, type Workflow } from '../src/ops/failures';

const dryRun = process.argv.includes('--dry-run');
const repo = process.env.GITHUB_REPOSITORY ?? 'buursinkhans/jouwhockeystick';
const owner = repo.split('/')[0] ?? '';

const gh = (args: string[]) => execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
const api = <T>(path: string) => JSON.parse(gh(['api', `repos/${repo}/${path}`])) as T;

const { workflows } = api<{ workflows: Workflow[] }>('actions/workflows?per_page=100');
const issues = api<{ number: number; title: string; body: string | null; comments: number }[]>('issues?labels=storing&state=open&per_page=100');

if (!dryRun) gh(['label', 'create', 'storing', '--color', 'D93F0B', '--force', '--repo', repo]);

for (const workflow of workflows) {
  if (!workflow.path.startsWith('.github/workflows/') || PULL_REQUEST_ONLY.includes(workflow.path)) continue;
  const runs = api<{ workflow_runs: { conclusion: string | null; html_url: string }[] }>(
    `actions/workflows/${workflow.id}/runs?branch=main&status=completed&per_page=10`,
  ).workflow_runs.map((run): Run => ({ conclusion: run.conclusion, url: run.html_url }));
  const found = issues.find((issue) => issue.title === issueTitle(workflow));
  let text = found?.body ?? '';
  if (found?.comments) text += api<{ body: string }[]>(`issues/${found.number}/comments?per_page=100`).map((c) => c.body).join('\n');
  const next = action(workflow, health(workflow, runs), found && { number: found.number, text }, owner);
  if (!next) continue;
  console.log(`${next.type}: ${next.title}`);
  if (dryRun) continue;
  if (next.type === 'open') gh(['issue', 'create', '--repo', repo, '--title', next.title, '--body', next.body, '--label', 'storing', '--assignee', owner]);
  else if (next.type === 'comment') gh(['issue', 'comment', String(next.number), '--repo', repo, '--body', next.body]);
  else gh(['issue', 'close', String(next.number), '--repo', repo, '--comment', next.body]);
}
