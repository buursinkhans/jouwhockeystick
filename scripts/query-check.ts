// Manual query check (opdracht 05): runs the analysis queries of src/kpi/intelligence.ts once over three days and
// logs only "executed, N rows" or the error. Never a value. Read-only. Needs POSTHOG_PERSONAL_API_KEY and POSTHOG_PROJECT_ID.
// Run with: npm run queries:check -- [F1,Q03,...]
import { hogql, readPosthogConfig } from '../src/analytics-report/hogql';
import { IMPRESSIONS_SINCE_DEFAULT } from '../src/kpi/intelligence';
import { allQueries, formatLine, runChecks } from '../src/kpi/queryCheck';

const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' });

async function main() {
  const config = readPosthogConfig();
  const only = (process.argv[2] ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  const lines = await runChecks(allQueries(day(-3), day(-1), IMPRESSIONS_SINCE_DEFAULT), (query, name) => hogql(config, query, name), only);
  for (const l of lines) {
    process.stdout.write(`${formatLine(l)}\n`);
    // Q10 only: the first and last day per observation, never a count.
    for (const d of l.dagen ?? []) process.stdout.write(`  ${d}\n`);
  }
  const failed = lines.filter((l) => !l.ok).length;
  process.stdout.write(`${lines.length - failed} uitgevoerd, ${failed} mislukt. Dit zegt alleen dat de query draait, niet dat de uitkomst klopt.\n`);
  if (failed) process.exitCode = 2;
}
main().catch((e: unknown) => {
  process.stderr.write(`Querycontrole mislukt: ${e instanceof Error ? e.message.slice(0, 160) : 'onbekende fout'}\n`);
  process.exit(1);
});
