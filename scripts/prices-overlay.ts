// Applies the nightly prices from the branch `prijzen` to main's generated catalog
// files (decision log 2026-12-12; rules in src/catalog/offers/refresh.ts). Runs
// before `next build` on Netlify's production build only (npm "prebuild"), and in
// the daily publication workflow to decide on reason d. Never fails a build: on any
// problem it leaves main's files as they are and says why.
//
// Usage:
//   prices-overlay.ts --if-production   (prebuild: only when Netlify builds production)
//   prices-overlay.ts [--bron <url or file>]   (publication workflow, tests)
// The last line is always "datum=YYYY-MM-DD" (the night of the applied prices) or "datum=" (main's prices).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { mergeFile, PriceSnapshot, REFRESH_FILES, writeExports } from '../src/catalog/offers/refresh';

/** The public repository; the branch holds only data (prijzen.json). */
const DEFAULT_SOURCE = 'https://raw.githubusercontent.com/buursinkhans/jouwhockeystick/prijzen/prijzen.json';
const REFRESH_MODULE = 'src/catalog/offers/priceRefresh.ts';

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(name);
const option = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const log = (line: string) => process.stdout.write(`Prijzen verversen: ${line}\n`);

async function load(source: string): Promise<PriceSnapshot> {
  let text: string;
  if (/^https:\/\//.test(source)) {
    const response = await fetch(source, { signal: AbortSignal.timeout(20_000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    text = await response.text();
  } else {
    text = readFileSync(source, 'utf8');
  }
  return PriceSnapshot.parse(JSON.parse(text));
}

async function main() {
  if (flag('--if-production') && !(process.env.NETLIFY === 'true' && process.env.CONTEXT === 'production')) {
    log('geen productiebuild, prijzen van main.');
    process.stdout.write('datum=\n');
    return;
  }
  const source = option('--bron') ?? process.env.PRIJZEN_BRON ?? DEFAULT_SOURCE;
  let snapshot: PriceSnapshot;
  try {
    snapshot = await load(source);
  } catch (e) {
    log(`geen verse prijzen gelezen (${e instanceof Error ? e.message : 'onbekende fout'}); prijzen van main.`);
    process.stdout.write('datum=\n');
    return;
  }
  const outcomes = REFRESH_FILES.map((file) => {
    if (!existsSync(file.path)) return { path: file.path, applied: false, reason: 'bestand ontbreekt' } as const;
    const source = readFileSync(file.path, 'utf8');
    try {
      const outcome = mergeFile(file, source, snapshot.bestanden[file.path]);
      return { ...outcome, source };
    } catch (e) {
      return { path: file.path, applied: false, reason: `fout: ${e instanceof Error ? e.message : 'onbekend'}` } as const;
    }
  });
  const applied = outcomes.filter((o) => o.applied);
  for (const o of outcomes) log(`${o.path}: ${o.reason}`);
  for (const o of applied) {
    if ('values' in o && o.values && 'source' in o) writeFileSync(o.path, writeExports(o.source, o.values));
  }
  if (applied.length > 0) {
    writeFileSync(
      REFRESH_MODULE,
      `// Written by scripts/prices-overlay.ts during this build; see src/catalog/offers/refresh.ts.\nexport const PRICE_REFRESH: { date: string | null } = { date: ${JSON.stringify(snapshot.datum)} };\n`,
    );
  }
  log(`${applied.length} van ${REFRESH_FILES.length} bestanden ververst met de feeds van ${snapshot.datum}.`);
  process.stdout.write(`datum=${applied.length > 0 ? snapshot.datum : ''}\n`);
}

main().catch((e: unknown) => {
  // Never block a build over fresh prices: main's prices are always a valid fallback.
  log(`mislukt (${e instanceof Error ? e.message : 'onbekende fout'}); prijzen van main.`);
  process.stdout.write('datum=\n');
});
