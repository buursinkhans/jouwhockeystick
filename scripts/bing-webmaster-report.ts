// Weekly Bing report (read-only). Reads the Bing Webmaster API with the key
// from BING_WEBMASTER_API_KEY and prints a Markdown report for the last
// complete week (Monday to Sunday). Only GET requests. The key goes in the
// query string, so every error message passes through redact() first.
// Run with: npm run seo:bing
import { writeFileSync } from 'node:fs';
import { get, keyPage } from './bing-api';
import {
  blocked,
  type KeyPage,
  dayRows,
  formatBingReport,
  lastWeek,
  redact,
  registeredSite,
  SitesAnswer,
  StatsAnswer,
  statRows,
  TrafficAnswer,
  type Part,
} from '../src/marketing/bingReport';
import { KEY_PAGES } from '../src/seo/keyPages';
import { loadSiteConfig } from '../src/marketing/siteConfig';

const KEY = process.env.BING_WEBMASTER_API_KEY;

async function main() {
  const today = new Date().toISOString().slice(0, 10);
  const { week, van, tot } = lastWeek(today);
  const config = loadSiteConfig();

  const sites = await get('GetUserSites', SitesAnswer);
  const site = sites.ok ? registeredSite(sites.value, config.merk.domein) : null;
  const noSite: Part<never> = {
    ok: false,
    reden: sites.ok ? `${config.merk.domein} staat niet bij de sites van deze sleutel in Bing Webmaster Tools.` : sites.reden,
  };

  const map = <T, U>(p: Part<T>, f: (v: T) => U): Part<U> => (p.ok ? { ok: true, value: f(p.value) } : p);
  const traffic = site ? map(await get('GetRankAndTrafficStats', TrafficAnswer, site), dayRows) : noSite;
  const queries = site ? map(await get('GetQueryStats', StatsAnswer, site), statRows) : noSite;
  const pages = site ? map(await get('GetPageStats', StatsAnswer, site), statRows) : noSite;

  const keyPages: KeyPage[] = [];
  if (site) for (const path of KEY_PAGES) keyPages.push(await keyPage(config.merk.domein, site, path));

  process.stdout.write(`${formatBingReport({ week, van, tot, site, traffic, queries, pages, aiNagekeken: '2026-11-10', keyPages })}\n`);
  // The issue title for the workflow, in a file so it stays out of the body.
  if (process.env.BING_TITLE_FILE) writeFileSync(process.env.BING_TITLE_FILE, `Bing-rapport ${week}\n`);
  // A key page that cannot be indexed must be visible: the run turns red.
  const broken = keyPages.some((p) => p.live.ok && blocked(p.live.value));
  if (!site || !traffic.ok || !queries.ok || !pages.ok || broken) process.exitCode = 2;
}

main().catch((e: unknown) => {
  process.stderr.write(`Bing-rapport mislukt: ${e instanceof Error ? redact(e.message, KEY) : 'onbekende fout'}\n`);
  process.exit(1);
});
