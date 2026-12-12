// Nightly price refresh, step 2 (decision log 2026-12-12): after the feed scripts
// rewrote the generated catalog files in the working tree, store their export
// values as data, with the git blob id of each file on main (HEAD) they started
// from. Writes one JSON file (first argument, default prijzen.json) for the
// branch `prijzen`; the build applies it with the rules in src/catalog/offers/refresh.ts.
// Prints a short Dutch report (Markdown) of what a build would refresh.
// Run with: npm run prices:snapshot -- prijzen.json
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { gitBlobId, mergeFile, PriceSnapshot, readExports, REFRESH_FILES } from '../src/catalog/offers/refresh';

const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' });

const snapshot: PriceSnapshot = {
  versie: 1,
  gemaakt: new Date().toISOString(),
  datum: today,
  commit: git('rev-parse', 'HEAD').trim(),
  bestanden: {},
};
const lines = ['### Prijzen verversen', '', `Feeds gelezen op ${today}, op main ${snapshot.commit.slice(0, 7)}.`, ''];

for (const file of REFRESH_FILES) {
  const main = git('show', `HEAD:${file.path}`);
  const fresh = readFileSync(file.path, 'utf8');
  if (fresh === main) {
    lines.push(`- ${file.path}: ongewijzigd (feed niet gelezen of gelijk)`);
    continue;
  }
  const spans = readExports(fresh);
  const waarden: Record<string, unknown> = {};
  for (const name of Object.keys(file.exports)) {
    const span = spans.get(name);
    if (span) waarden[name] = span.value;
  }
  const entry = { basis: gitBlobId(main), waarden };
  const outcome = mergeFile(file, main, entry);
  if (outcome.applied) snapshot.bestanden[file.path] = entry;
  lines.push(`- ${file.path}: ${outcome.reason}`);
}

PriceSnapshot.parse(snapshot);
writeFileSync(process.argv[2] ?? 'prijzen.json', `${JSON.stringify(snapshot)}\n`);
console.log(lines.join('\n'));
