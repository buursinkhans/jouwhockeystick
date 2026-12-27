// Weekly indexation check (read-only): every sitemap page at Google (URL
// Inspection API, 2000 a day allowed), the number of pages in Bing's index and
// the key pages. Prints a Markdown report; with INDEX_ALARM_FILE it also writes
// the alarm lines. Run with: npm run seo:index
import { writeFileSync } from 'node:fs';
import { get, keyPage } from './bing-api';
import { getToken, readServiceAccount } from '../src/seo/googleAuth';
import { alarms, CrawlStatsAnswer, formatIndexReport, InspectionAnswer, latestInIndex, type GooglePage, type IndexInput } from '../src/seo/indexation';
import { sitemapUrls } from '../src/seo/indexnow';
import { redact, registeredSite, SitesAnswer, type KeyPage, type Part } from '../src/marketing/bingReport';
import { KEY_PAGES } from '../src/seo/keyPages';
import { loadSiteConfig } from '../src/marketing/siteConfig';

const INSPECT = 'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect';
const SITE_CANDIDATES = ['sc-domain:jouwhockeystick.nl', 'https://jouwhockeystick.nl/'];

async function inspect(token: string, siteUrl: string, url: string): Promise<Part<GooglePage>> {
  try {
    const res = await fetch(INSPECT, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ inspectionUrl: url, siteUrl }),
    });
    if (!res.ok) return { ok: false, reden: `URL Inspection gaf HTTP ${res.status}: ${(await res.text()).slice(0, 200)}` };
    const parsed = InspectionAnswer.safeParse(await res.json());
    if (!parsed.success) return { ok: false, reden: 'URL Inspection: antwoord had een onverwachte vorm.' };
    const result = parsed.data.inspectionResult.indexStatusResult;
    return { ok: true, value: { url, indexed: result.verdict === 'PASS', state: result.coverageState ?? 'onbekend' } };
  } catch {
    return { ok: false, reden: 'URL Inspection kon niet worden gelezen.' };
  }
}

async function google(urls: string[]): Promise<{ google: IndexInput['google']; googleFailed: number }> {
  try {
    const token = await getToken(readServiceAccount());
    const candidates = process.env.GSC_SITE_URL ? [process.env.GSC_SITE_URL] : SITE_CANDIDATES;
    let reason = 'Geen pagina’s om te controleren.';
    for (const siteUrl of candidates) {
      const first = await inspect(token, siteUrl, urls[0] ?? '');
      if (!first.ok) {
        reason = first.reden;
        continue;
      }
      const pages = [first.value];
      let failed = 0;
      // Five at a time stays far below the limit of 600 a minute.
      for (let i = 1; i < urls.length; i += 5) {
        for (const part of await Promise.all(urls.slice(i, i + 5).map((url) => inspect(token, siteUrl, url)))) {
          if (part.ok) pages.push(part.value);
          else failed++;
        }
      }
      return { google: { ok: true, value: pages }, googleFailed: failed };
    }
    return { google: { ok: false, reden: reason }, googleFailed: 0 };
  } catch (e) {
    return { google: { ok: false, reden: e instanceof Error ? e.message : 'onbekende fout' }, googleFailed: 0 };
  }
}

async function main() {
  const domain = loadSiteConfig().merk.domein;
  const response = await fetch(`https://${domain}/sitemap.xml`);
  if (!response.ok) throw new Error(`Sitemap niet bereikbaar (HTTP ${response.status}).`);
  const urls = sitemapUrls(await response.text());
  if (!urls.length) throw new Error('De sitemap is leeg.');

  const sites = await get('GetUserSites', SitesAnswer);
  const site = sites.ok ? registeredSite(sites.value, domain) : null;
  let bingInIndex: IndexInput['bingInIndex'] = { ok: false, reden: sites.ok ? `${domain} staat niet bij deze sleutel.` : sites.reden };
  const keyPages: KeyPage[] = [];
  if (site) {
    const stats = await get('GetCrawlStats', CrawlStatsAnswer, site);
    const latest = stats.ok ? latestInIndex(stats.value) : null;
    bingInIndex = !stats.ok ? stats : latest === null ? { ok: false, reden: 'GetCrawlStats gaf geen dagen.' } : { ok: true, value: latest };
    for (const path of KEY_PAGES) keyPages.push(await keyPage(domain, site, path));
  }

  const input: IndexInput = { date: new Date().toISOString().slice(0, 10), sitemapCount: urls.length, ...(await google(urls)), bingInIndex, keyPages };
  process.stdout.write(`${formatIndexReport(input)}\n`);
  if (process.env.INDEX_ALARM_FILE) writeFileSync(process.env.INDEX_ALARM_FILE, alarms(input).map((a) => `- ${a}\n`).join(''));
  // A measurement that failed must be visible: the run turns red.
  if (!input.google.ok || !input.bingInIndex.ok) process.exitCode = 2;
}

main().catch((e: unknown) => {
  process.stderr.write(`Indexatiecontrole mislukt: ${e instanceof Error ? redact(e.message, process.env.BING_WEBMASTER_API_KEY) : 'onbekende fout'}\n`);
  process.exit(1);
});
