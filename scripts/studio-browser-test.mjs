// Browser test of the Marketingstudio tab KPI with synthetic figures (acceptance test 2026-12-07).
// Needs a browser and playwright-core, neither of which is a dependency of the project:
//   npm i --prefix <tempdir> playwright-core
//   NODE_PATH=<tempdir>/node_modules CHROME="C:/Program Files/Google/Chrome/Application/chrome.exe" node scripts/studio-browser-test.mjs
// It serves social/studio from a local port, replaces window.claude by a stub (no database, no network, no real figures),
// opens the real page and checks what the owner sees. Read-only: nothing is written anywhere.
import http from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const root = path.resolve('social/studio');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent((req.url || '/').split('?')[0]).replace(/^\/$/, '/index.html'));
  if (!file.startsWith(root) || !existsSync(file)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}/`;

const DAY = 86_400_000;
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const each = (from, to) => { const out = []; for (let d = from; d <= to; d = addDays(d, 1)) out.push(d); return out; };
const COLS = ['sessies', 'metKlik', 'klikken', 'vergelijker', 'homepage', 'homepageStart', 'wijzerStart', 'wijzerKlaar', 'resultaat', 'resultaatKlik', 'technisch', 'buitenEuropa'];
const clicksOn = (d) => (d < '2026-11-01' ? 1 : d < '2026-12-01' ? 2 : 5);
const imprOn = (d) => clicksOn(d) * 10 + Number(d.slice(8));
const dagen = each('2026-09-01', '2026-12-05').map((d) => [d, ...COLS.map((c) => (c === 'sessies' ? 40 + Number(d.slice(8)) : c === 'metKlik' ? 4 : c === 'vergelijker' ? 6 : c === 'homepage' ? 20 : c === 'homepageStart' ? 3 : 0))]);
const google = each('2026-09-01', '2026-12-02').map((d) => [d, clicksOn(d), imprOn(d), 3 + (Number(d.slice(8)) % 5)]);
const cijfers = { gemaakt: '2026-12-07T09:36:30.932Z', kpi: { versie: 1, tot: '2026-12-05', sessies: { ok: true, value: { dagen, uitsplitsing: null } }, google: { ok: true, value: { dagen: google } } } };
// The structure of the owner's real target document (values here are synthetic).
const targetDoc = { versie: 1, vastgelegd: '2026-11-28T15:32:50.958Z', toelichting: 'synthetisch', maanden: { '2026-12': { googleKlikken: { primair: 100, vloer: 50, ambitie: 200 } }, '2027-03': { vergelijker: { primair: 25 }, wijzerStart: { primair: 20 } } } };

const stub = `(() => {
  const snap = (docs) => ({ docs: docs.map((d) => ({ id: 'x', data: () => d })), forEach(f) { this.docs.forEach(f); }, empty: !docs.length, size: docs.length });
  const chain = (name) => { const o = { where: () => o, orderBy: () => o, limit: () => o, doc: () => ({ get: async () => ({ exists: false, data: () => null }), set: async () => { window.__writes = (window.__writes || 0) + 1; }, onSnapshot: (cb) => cb({ exists: false, data: () => null }) }), get: async () => snap([]), onSnapshot: (cb) => { cb(snap(name === 'targets' ? [${JSON.stringify(targetDoc)}] : [])); return () => {}; } }; return o; };
  window.claude = { use: async (k) => (k === 'db' ? { collection: chain } : k === 'user' ? { isOwner: async () => true, id: async () => 'u_test' } : null), sample: async () => ({}) };
})();`;

const failures = [];
const check = (ok, what) => { console.log((ok ? 'ok     ' : 'MISLUKT') + ' ' + what); if (!ok) failures.push(what); };

const browser = await chromium.launch({ executablePath: process.env.CHROME, headless: true });
async function open(width, height, zoom = 1) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript(stub);
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.goto(base + '#kpi');
  await page.evaluate(({ c, z }) => { document.body.style.zoom = z; window.jhsCijfers = { datum: '2026-12-05', c, locked: false, kopie: '2026-12-07T06:03:59.000Z' }; window.dispatchEvent(new Event('jhs-cijfers')); }, { c: cijfers, z: zoom });
  await page.waitForSelector('#kp-bar button', { timeout: 10000 });
  return { page, ctx };
}
const cell = (page, name, col) => page.evaluate(({ name, col }) => {
  const rows = [...document.querySelectorAll('#kp-body table.td-table tbody tr')];
  const r = rows.find((x) => x.cells[0] && x.cells[0].textContent.trim().startsWith(name));
  return r ? r.cells[col].textContent.trim() : null;
}, { name, col });
const status = (page) => page.textContent('#kp-status');
const press = async (page, label) => { await page.click(`#kp-bar button:has-text("${label}")`); await page.waitForTimeout(150); };

// 1. Period choice: the figures and the header change together.
{
  const { page, ctx } = await open(1280, 900);
  await page.click('#kp-bar button[data-tab="traffic"]');
  const seen = {};
  for (const [label, key] of [['14 dagen', 'd14'], ['30 dagen', 'd30'], ['90 dagen', 'd90'], ['Deze maand', 'maand'], ['Vorige maand', 'vorigeMaand'], ['Dit kwartaal', 'kwartaal'], ['Vorig kwartaal', 'vorigKwartaal'], ['Jaar tot nu', 'jaar']]) {
    await press(page, label);
    const header = await status(page);
    const pressed = await page.getAttribute(`#kp-bar button[data-period="${key}"]`, 'aria-pressed');
    seen[key] = { clicks: await cell(page, 'Google-klikken', 1), impressions: await cell(page, 'Google-vertoningen', 1), header };
    check(pressed === 'true' && header.startsWith(label), `knop "${label}" en kop komen overeen (${header.slice(0, 48)})`);
  }
  const rolling = ['d14', 'd30', 'd90'].map((k) => seen[k].clicks);
  check(new Set(rolling).size === 3, `14, 30 en 90 dagen geven drie verschillende Google-klikken (${rolling.join(' / ')})`);
  check(new Set(['d14', 'd30', 'd90'].map((k) => seen[k].impressions)).size === 3, 'ook de vertoningen verschillen per periode');
  check(seen.d14.clicks !== seen.maand.clicks && seen.maand.clicks !== seen.vorigeMaand.clicks, 'deze maand en vorige maand verschillen van elkaar');
  await press(page, '90 dagen');
  const targetCell = await cell(page, 'Google-klikken', 2);
  check(/Geen target ingesteld/.test(targetCell || ''), `90 dagen beslaat maanden zonder target: geen verzonnen target (${targetCell})`);
  await press(page, 'Deze maand');
  const decTarget = await cell(page, 'Google-klikken', 2);
  check(/^\d+$/.test(decTarget || ''), `deze maand toont het tijdsevenredige target tot en met de laatste Google-dag (${decTarget})`);
  await page.click('#kp-bar button[data-tab="engagement"]');
  await press(page, 'Deze maand');
  const head = await page.$$eval('#kp-body table.td-table thead th', (h) => h.map((x) => x.textContent.trim()));
  check(head.join('|') === 'KPI|Werkelijk|Target|Vorige periode|Ontwikkeling|Realisatie|Status', `kolommen: ${head.join(' | ')}`);
  const eng = await page.evaluate(() => [...document.querySelectorAll('#kp-body table.td-table tbody tr')].map((r) => [...r.cells].map((c) => c.textContent.trim().replace(/\s+/g, ' ')).join(' | ')));
  check(eng.every((r) => !/\d+,?\d*%/.test(r.split(' | ')[1] || '')), 'engagement toont geen cijfers voor niet-gevalideerde KPI\'s');
  check(eng.every((r) => /Geen target ingesteld/.test(r)), 'engagement zegt "Geen target ingesteld" voor december');
  check(eng.every((r) => /Niet gevalideerd/.test(r)) && !eng.some((r) => /Niet beoordeeld/.test(r)), 'engagement noemt de echte oorzaak, geen "Niet beoordeeld"');
  check(eng.some((r) => /mrt 2027/i.test(r)), 'het eerstvolgende target (mrt 2027) staat erbij');
  check(!(await page.evaluate(() => /ontwikkeling|procentpunt/i.test([...document.querySelectorAll('#kp-body table.td-table tbody tr td:nth-child(5)')].map((x) => x.textContent).join('')))), 'geen ontwikkeling voor niet-gevalideerde KPI\'s');
  await page.click('#kp-bar button[data-tab="traffic"]');
  const ctr = await cell(page, 'Google CTR', 1);
  const pos = await cell(page, 'Google gemiddelde positie', 1);
  check(/%/.test(ctr || ''), `Google CTR toont een percentage (${ctr})`);
  check(pos === '–', `Google positie toont geen getal zolang hij niet gevalideerd is (${pos})`);
  const writes = await page.evaluate(() => window.__writes || 0);
  check(writes === 0, 'de test schreef niets naar de database');
  await ctx.close();
}

// 2. The navigation stays visible and clickable: desktop, narrow, zoom, after a hash jump.
for (const [w, h, zoom, label] of [[1440, 900, 1, 'desktop'], [1024, 768, 1, 'laptop'], [390, 800, 1, 'telefoon'], [1280, 800, 1.5, 'zoom 150%']]) {
  const { page, ctx } = await open(w, h, zoom);
  await page.evaluate(() => { location.hash = '#social'; });
  await page.waitForTimeout(100);
  await page.evaluate(() => { location.hash = '#kpi'; });
  await page.waitForTimeout(300);
  const geo = await page.evaluate(() => {
    const top = document.querySelector('.topbar').getBoundingClientRect();
    const bar = document.querySelector('#kp-bar').getBoundingClientRect();
    const first = document.querySelector('#kp-bar button').getBoundingClientRect();
    const hit = document.elementFromPoint(first.left + first.width / 2, first.top + first.height / 2);
    return { topBottom: top.bottom, barTop: bar.top, clickable: !!hit && !!hit.closest('#kp-bar'), tab: !!document.elementFromPoint(top.left + 40, top.top + 10)?.closest('.topbar') };
  });
  check(geo.barTop >= geo.topBottom - 0.5 && geo.clickable, `${label}: periodeknoppen vrij van de vaste navigatie (balk ${Math.round(geo.topBottom)}px, knoppen vanaf ${Math.round(geo.barTop)}px, aanklikbaar: ${geo.clickable})`);
  await page.evaluate(() => window.scrollBy(0, 700));
  await page.waitForTimeout(100);
  const after = await page.evaluate(() => {
    const t = document.querySelector('.topbar').getBoundingClientRect();
    const b = document.querySelector('#kp-bar').getBoundingClientRect();
    const btn = document.querySelector('#kp-bar button').getBoundingClientRect();
    const hit = document.elementFromPoint(btn.left + btn.width / 2, btn.top + btn.height / 2);
    return { top: t.top, bottom: t.bottom, barTop: b.top, visible: b.bottom > 0 && b.top < innerHeight, clickable: !!hit && !!hit.closest('#kp-bar'), wide: innerWidth >= 761 };
  });
  check(after.top >= -0.5 && after.top <= 40, `${label}: de vaste navigatie blijft zichtbaar na scrollen`);
  if (after.wide) check(after.visible && after.clickable && after.barTop >= after.bottom - 0.5, `${label}: de periodeknoppen blijven onder de navigatie in beeld en aanklikbaar na scrollen (balk ${Math.round(after.barTop)}px, navigatie tot ${Math.round(after.bottom)}px)`);
  await ctx.close();
}

// 3. Presentation mode: the toolbar stays the remote control, the period buttons stay under it and clickable.
for (const [w, h] of [[1440, 900], [1024, 768]]) {
  const { page, ctx } = await open(w, h);
  await page.click('#present');
  await page.waitForTimeout(300);
  const on = await page.evaluate(() => document.documentElement.classList.contains('present'));
  await page.evaluate(() => window.scrollBy(0, 700));
  await page.waitForTimeout(100);
  const geo = await page.evaluate(() => {
    const t = document.querySelector('.topbar').getBoundingClientRect();
    const b = document.querySelector('#kp-bar').getBoundingClientRect();
    const btn = document.querySelector('#kp-bar button').getBoundingClientRect();
    const hit = document.elementFromPoint(btn.left + btn.width / 2, btn.top + btn.height / 2);
    return { top: t.top, bottom: t.bottom, barTop: b.top, clickable: !!hit && !!hit.closest('#kp-bar') };
  });
  check(on && geo.top >= -0.5 && geo.barTop >= geo.bottom - 0.5 && geo.clickable, `presentatiemodus ${w}px: navigatie zichtbaar, periodeknoppen eronder en aanklikbaar (navigatie tot ${Math.round(geo.bottom)}px, balk ${Math.round(geo.barTop)}px)`);
  await page.click('#kp-bar button[data-period="d30"]');
  check((await page.getAttribute('#kp-bar button[data-period="d30"]', 'aria-pressed')) === 'true', `presentatiemodus ${w}px: een periodeknop werkt`);
  await ctx.close();
}

// 4. Search terms in the top 3, 10 and 20 (synthetic weekly analysis): not validated, so counts sit under "Technisch"; the review list is visible.
{
  const zoek = { definitie: 'zoekterm-v1', drempel: 5, van: '2026-11-08', tot: '2026-12-02', gemeten: { aantal: 40, top3: 2, top10: 9, top20: 15, banden: { b1_3: 2, b4_10: 7, b11_20: 6, b21_40: 10, b41: 15 } }, eigenMerk: { aantal: 3, top3: 3, top10: 3, top20: 3, vertoningen: 120 }, clusters: [{ naam: 'sticks', label: 'Sticks', aantal: 30, top3: 2, top10: 7, top20: 12 }], nietBeoordeeld: [{ term: 'adidas', vertoningen: 90, positie: 14.2 }], dekking: { termen: 300, metDrempel: 60, vertoningenTermen: 800, vertoningenTotaal: 1000, rijen: 300, afgekapt: false }, historie: [{ tot: '2026-12-02', definitie: 'zoekterm-v1', drempel: 5, aantal: 40, top3: 2, top10: 9, top20: 15 }] };
  const withTerms = { ...cijfers, inzicht: { ok: true, value: { versie: 1, gemaakt: '2026-12-07T05:00:00Z', periode: { start: '2026-11-08', end: '2026-12-05' }, vorige: { start: '2026-10-11', end: '2026-11-07' }, queries: {}, paginas: { ok: true, rijen: [] }, zoektermen: { ok: true, waarde: zoek } } } };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.addInitScript(stub);
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.goto(base + '#kpi');
  await page.evaluate((c) => { window.jhsCijfers = { datum: '2026-12-05', c, locked: false, kopie: '2026-12-07T06:03:59.000Z' }; window.dispatchEvent(new Event('jhs-cijfers')); }, withTerms);
  await page.waitForSelector('#kp-bar button', { timeout: 10000 });
  await page.click('#kp-bar button[data-tab="traffic"]');
  const text = await page.textContent('#kp-body');
  check(/Zoektermen in de top/.test(text) && /minimaal 5 vertoningen/.test(text) && /zoekterm-v1/.test(text), 'zoektermkaart toont bron, drempel en definitie');
  check(/80% van alle vertoningen/.test(text) && /niet afgekapt door de API/.test(text), 'zoektermkaart toont dekking en dat de lijst niet is afgekapt');
  check(/niet gevalideerd/i.test(text) && /Technisch, niet gecontroleerd/.test(text), 'zoektermaantallen staan onder "technisch" zolang ze niet gevalideerd zijn');
  check(/tellen niet op/.test(text) && /adidas/.test(text), 'clustertotalen "tellen niet op" en de onbekende termenlijst is zichtbaar');
  const topRow = await cell(page, 'Relevante zoektermen in de top 10', 1);
  check(topRow === '–', `de KPI-rij toont geen getal voor top 10 zolang niet gevalideerd (${topRow})`);
  await ctx.close();
}

await browser.close();
server.close();
console.log(failures.length ? `\n${failures.length} controle(s) mislukt` : '\nAlle controles geslaagd');
process.exit(failures.length ? 1 : 0);
