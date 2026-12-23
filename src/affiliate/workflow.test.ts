import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const daily = readFileSync('.github/workflows/dagcijfers.yml', 'utf8').replace(/\r\n/g, '\n');
const weekly = readFileSync('.github/workflows/inzicht.yml', 'utf8').replace(/\r\n/g, '\n');
const check = readFileSync('.github/workflows/querycontrole.yml', 'utf8').replace(/\r\n/g, '\n');
const read = (path: string) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

describe('the daily run with the transaction register and the snapshots (opdracht 05)', () => {
  it('reads the previous sealed sales file before it asks the networks, and updates the snapshots after', () => {
    const previous = daily.indexOf('Vorig verkoopbestand ophalen');
    const sales = daily.indexOf('name: Verkoop ophalen');
    const snapshots = daily.indexOf('Maandsnapshots bijwerken');
    const save = daily.indexOf('name: Op social-state zetten');
    expect(previous).toBeGreaterThan(0);
    expect(sales).toBeGreaterThan(previous);
    expect(snapshots).toBeGreaterThan(sales);
    expect(save).toBeGreaterThan(snapshots);
    expect(daily).toContain('VORIG_VERKOOP=$RUNNER_TEMP/vorig-verkoop.json');
  });

  it('asks the networks once a day, not in the two afternoon runs', () => {
    expect(daily).toContain("AFFILIATE_REGISTER: ${{ ((github.event_name == 'workflow_dispatch' && inputs.register) || github.event.schedule == '17 3 * * *') && '1' || '0' }}");
    expect(read('scripts/daily-sales.ts')).toContain("process.env.AFFILIATE_REGISTER === '1' || previous.netwerken === null");
  });

  it('makes the look-back configurable with a bounded default', () => {
    expect(daily).toContain('AFFILIATE_LOOKBACK_DAYS: ${{ vars.AFFILIATE_LOOKBACK_DAYS }}');
    const sales = read('scripts/daily-sales.ts');
    expect(sales).toContain('n >= 30 && n <= 730 ? n : 120');
  });

  it('keeps sealing everything and runs no shell tracing', () => {
    expect(daily).not.toMatch(/set -x|--debug/);
    expect(daily).toContain('"kpi", "inzicht"');
    expect(daily).toContain('INZICHT_BESTAND=$RUNNER_TEMP/inzicht.json');
  });
});

describe('the weekly analyses and the manual query check', () => {
  it('runs the weekly analyses once a week or by hand, shares the branch lock and checks it is sealed before it saves', () => {
    expect(weekly).toMatch(/cron: '\d+ \d+ \* \* 1'/);
    expect(weekly).toContain('group: social-state');
    expect(weekly.indexOf('Alleen versleuteld?')).toBeLessThan(weekly.indexOf('Op social-state zetten'));
    expect(weekly).toContain('PBKDF2-SHA256/AES-256-GCM');
    expect(weekly).not.toMatch(/set -x/);
  });

  it('runs the query check only by hand, read-only, without a schedule', () => {
    expect(check).toMatch(/on:\s*\n\s*workflow_dispatch:/);
    expect(check).not.toMatch(/^\s*(schedule|push|pull_request):/m);
    expect(check).toContain('contents: read');
    expect(check).not.toContain('contents: write');
  });

  it('has scripts that print no value: no console.log, and only counts and names to the log', () => {
    for (const file of ['scripts/weekly-insight.ts', 'scripts/query-check.ts', 'scripts/monthly-snapshot.ts', 'scripts/daily-sales.ts']) {
      const source = read(file);
      expect(source, file).not.toMatch(/console\.(log|info|debug)/);
      expect(source, file).not.toMatch(/stdout\.write\([^)]*(commissie|orderwaarde|omzet|waarde)/i);
    }
  });

  it('does not put the secrets or the key in a log line or a file name', () => {
    for (const text of [daily, weekly, check]) expect(text).not.toMatch(/echo[^\n]*\$\{\{\s*secrets\./);
  });
});

describe('the studio reads the figures sealed and never fetches or stores them', () => {
  it('has no network call, no browser storage and no key in the new studio files', () => {
    for (const file of ['social/studio/kpi-overview.js', 'social/studio/kpi-registry.js']) {
      expect(read(file), file).not.toMatch(/fetch\(|XMLHttpRequest|localStorage|sessionStorage|crypto\.subtle|VERKOOP_SLEUTEL|apiKey|token/i);
    }
  });

  it('lets every new script print errors only through safeError, never the raw message of a network or of PostHog', () => {
    for (const file of ['scripts/weekly-insight.ts', 'scripts/monthly-snapshot.ts', 'scripts/daily-sales.ts', 'src/affiliate/register.ts', 'src/kpi/queryCheck.ts']) {
      expect(read(file), file).toContain('safeError');
    }
    for (const file of ['scripts/weekly-insight.ts', 'scripts/monthly-snapshot.ts', 'scripts/query-check.ts']) {
      expect(read(file), file).not.toMatch(/stderr\.write\([^)]*\.message(?!\.)/);
    }
  });
});
