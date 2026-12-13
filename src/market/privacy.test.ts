import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { seal, unseal, type Sealed } from '@/marketing/seal';
import { MarktRapport } from './report';
import { MarketState } from './state';

const read = (path: string) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
const walk = (dir: string): string[] => readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? walk(p) : [p]; });

describe('nothing private reaches the public website or build', () => {
  it('no page, component or content module of the site imports the market module or the studio files', () => {
    const files = [...walk('src/app'), ...walk('src/components'), ...walk('src/content')].filter((f) => /\.(ts|tsx)$/.test(f) && !f.endsWith('.test.ts'));
    for (const f of files) {
      const text = read(f);
      expect(text, f).not.toMatch(/from ['"]@\/market|from ['"]\.\.?\/.*market\/|social\/studio|markt-trends/);
    }
  });
  it('the keyword list is the only market file in the public repo, and it holds no figure', () => {
    const files = walk('data/markt-trends');
    expect(files).toEqual(['data/markt-trends/zoekwoorden.json']);
    expect(read(files[0] as string)).not.toMatch(/"(punten|waarde|vertoningen|klikken)"/);
  });
  it('the production build config does not publish studio, data or scripts', () => {
    expect(read('netlify.toml')).not.toMatch(/markt|social\/studio/);
  });
  it('the monthly workflow seals before the public branch and leaks nothing to the log', () => {
    const w = read('.github/workflows/markt-trends.yml').replace(/^\s*#.*$/gm, '');
    expect(w.indexOf('Alleen versleuteld?')).toBeLessThan(w.indexOf('Op social-state zetten'));
    expect(w).toContain('PBKDF2-SHA256/AES-256-GCM');
    expect(w).not.toMatch(/set -x|--debug|echo .*SERPAPI/);
    expect(w).toContain('secrets.SERPAPI_API_KEY');
    expect(w).toContain('group: social-state');
    expect(w).toContain('cancel-in-progress: false');
    expect(w).toMatch(/cron: '\d+ \d+ 5 \* \*'/);
    expect(w).toContain('workflow_dispatch');
  });
  it('the scripts and modules print nothing but the status line and never use console', () => {
    for (const f of ['scripts/market-trends.ts', ...readdirSync('src/market').filter((n) => n.endsWith('.ts') && !n.endsWith('.test.ts') && n !== 'testData.ts').map((n) => `src/market/${n}`)]) {
      const text = read(f);
      expect(text, f).not.toMatch(/console\.(log|info|debug|warn|error)/);
    }
    const script = read('scripts/market-trends.ts');
    const writes = [...script.matchAll(/(?:say|fail)\(([^;]*)\);/g)].map((m) => m[1] as string);
    for (const w of writes) expect(w, w).not.toMatch(/\.(waarde|punten|vertoningen|klikken|query)\b|apiKey|SERPAPI/);
  });
  it('the API key is only read from the environment, only sent to SerpApi and never stored', () => {
    const script = read('scripts/market-trends.ts');
    expect(script.match(/SERPAPI_API_KEY/g)?.length).toBeGreaterThan(0);
    expect(script).not.toMatch(/api_key|apiKey:\s*['"]/);
    expect(read('src/market/provider.ts')).not.toMatch(/MarketState|writeFile|seal\(/);
    expect(JSON.stringify(MarketState.shape)).not.toMatch(/apiKey|api_key/);
  });
  it('the daily figures and the check on the public branch know the new file', () => {
    expect(read('.github/workflows/dagcijfers.yml')).toContain('MARKT_BESTAND=$RUNNER_TEMP/markt.json');
    expect(read('.github/scripts/social-state-check.mjs')).toContain("name === 'markt.json'");
  });
});

describe('the script end to end (fallback without an API key, a temporary folder, synthetic key)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'markt-'));
  const out = join(dir, 'markt.json');
  const statusFile = join(dir, 'status.txt');
  const PASS = 'een-testsleutel-van-genoeg-tekens';
  const env = { ...process.env, VERKOOP_SLEUTEL: PASS, SERPAPI_API_KEY: '', GSC_SERVICE_ACCOUNT_JSON: '', MARKT_STATUS_BESTAND: statusFile };

  it('refuses without the sealing key and writes nothing', () => {
    const r = spawnSync('npm', ['run', '--silent', 'markt:trends', '--', join(dir, 'nee.json')], { env: { ...env, VERKOOP_SLEUTEL: '' }, encoding: 'utf8' });
    expect(r.status).toBe(3);
    expect(() => readFileSync(join(dir, 'nee.json'))).toThrow();
  }, 60_000);

  it('uses the CSV exports, books no requests, prints one line without figures and seals everything', () => {
    const r = spawnSync('npm', ['run', '--silent', 'markt:trends', '--', out], { env, encoding: 'utf8' });
    expect(r.status).toBe(0);
    expect(r.stdout.trim().split('\n')).toHaveLength(1);
    expect(r.stdout.trim()).toMatch(/^Markt & Trends \d{4}-\d{2}: gedeeltelijk via csv, 0 aanvragen deze run, 0 van 200 deze maand\.$/);
    const file = JSON.parse(readFileSync(out, 'utf8')) as { versleuteld: Sealed };
    expect(Object.keys(file).sort()).toEqual(['gemaakt', 'maand', 'versie', 'versleuteld']);
    const payload = unseal(file.versleuteld, PASS) as { state: unknown; rapport: unknown };
    expect(MarketState.safeParse(payload.state).success).toBe(true);
    const report = MarktRapport.parse(payload.rapport);
    expect(report.run.provider).toBe('csv');
    expect(report.run.waarschuwingen.join(' ')).toMatch(/CSV/);
    expect(readFileSync(statusFile, 'utf8')).toBe('gedeeltelijk');
    expect(readFileSync(out, 'utf8')).not.toContain('hockeystick');
  }, 120_000);

  it('a second run with the stored state keeps the budget and the log', () => {
    const second = join(dir, 'markt2.json');
    const r = spawnSync('npm', ['run', '--silent', 'markt:trends', '--', second, out], { env, encoding: 'utf8' });
    expect(r.status).toBe(0);
    const payload = unseal((JSON.parse(readFileSync(second, 'utf8')) as { versleuteld: Sealed }).versleuteld, PASS) as { state: { runs: unknown[] } };
    expect(payload.state.runs).toHaveLength(2);
  }, 120_000);

  it('survives a damaged or foreign previous file: history restarts, nothing is lost for the owner', () => {
    const bad = join(dir, 'kapot.json');
    writeFileSync(bad, JSON.stringify({ versie: 1, versleuteld: seal({ x: 1 }, 'een-andere-sleutel-genoeg') }));
    const r = spawnSync('npm', ['run', '--silent', 'markt:trends', '--', join(dir, 'markt3.json'), bad], { env, encoding: 'utf8' });
    expect(r.status).toBe(0);
    expect(r.stderr).toMatch(/historie begint opnieuw/);
  }, 120_000);

});
