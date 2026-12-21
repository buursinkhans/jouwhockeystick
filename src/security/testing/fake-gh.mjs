#!/usr/bin/env node
// Fake `gh` for src/security/trafficWatchdogIssues.test.ts: keeps issues in the JSON file
// named by FAKE_GH_STATE and logs every call to FAKE_GH_STATE + '.log'.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const file = process.env.FAKE_GH_STATE;
const args = process.argv.slice(2);
appendFileSync(`${file}.log`, `${args.join(' ').slice(0, 200)}\n`);
const state = JSON.parse(readFileSync(file, 'utf8'));
const flag = (name) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const save = () => writeFileSync(file, JSON.stringify(state));
const jq = (data, expr) => spawnSync('jq', ['-r', expr], { input: JSON.stringify(data), encoding: 'utf8' }).stdout;
const [a, b] = args;

if (a === 'label') process.exit(0);
if (a === 'issue' && b === 'list') {
  const label = flag('label');
  const rows = state.issues.filter((i) => i.state === 'open' && (!label || i.labels.includes(label)));
  process.stdout.write(jq(rows, flag('jq') ?? '.'));
} else if (a === 'issue' && b === 'create') {
  const n = state.next++;
  state.issues.push({ number: n, title: flag('title'), body: readFileSync(flag('body-file'), 'utf8'), labels: [flag('label')], state: 'open', comments: [], createdAt: '2026-12-22T13:00:00Z' });
  save();
  console.log(`https://github.com/x/y/issues/${n}`);
} else if (a === 'issue' && ['edit', 'comment', 'close'].includes(b)) {
  const issue = state.issues.find((i) => String(i.number) === args[2]);
  if (!issue) { console.error('not found'); process.exit(1); }
  if (b === 'edit') { issue.title = flag('title'); issue.body = readFileSync(flag('body-file'), 'utf8'); }
  if (b === 'comment') issue.comments.push(flag('body'));
  if (b === 'close') issue.state = 'closed';
  save();
} else if (a === 'api') {
  const m = /issues\/(\d+)$/.exec(args[1]);
  const issue = state.issues.find((i) => String(i.number) === m?.[1]);
  process.stdout.write(`${issue?.createdAt}\n`);
} else {
  console.error(`fake gh: unsupported ${args.join(' ')}`);
  process.exit(1);
}
