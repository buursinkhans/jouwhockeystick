// Daily sales figures per partner (read-only), sealed. For today so far, yesterday, the
// last 7 days, the 7 before and this month: clicks, orders, order value and
// commission per partner (Decathlon: orders only). The result is sealed with VERKOOP_SLEUTEL
// (src/marketing/seal.ts) and written to the path in the first argument; the
// amounts never appear in plain text outside the runner (the repository is
// public). Without VERKOOP_SLEUTEL nothing is written. Each partner fails on
// its own; errors name only the partner and the HTTP status.
// Run with: npm run sales:daily -- verkoop.json
import { writeFileSync } from 'node:fs';
import {
  awinAdvertiserRaw,
  awinTransactionsRaw,
  bolOrdersRaw,
  bolRaw,
  bolToken,
  daisyconRaw,
  odysseyAdvertiser,
  odysseyPerContentRaw,
  tradeTrackerCampaignRaw,
  tradeTrackerRaw,
  tradeTrackerSession,
  tradeTrackerTransactionsRaw,
} from '../src/analytics-report/partnerApi';
import { hogql, readPosthogConfig } from '../src/analytics-report/hogql';
import { parseSiteClicks, SITE_CLICK_PARTNERS, siteClicksQuery } from '../src/analytics-report/siteClicks';
import { odysseyMoney } from '../src/analytics-report/odyssey';
import { awinClicks, type Period } from '../src/analytics-report/sales';
import { monthPeriods } from '../src/kpi/months';
import { awinMoney, bolMoney, daisyconMoney, tradeTrackerCampaignMoney, tradeTrackerMoney, type Money } from '../src/analytics-report/salesMoney';
import { DAKA_DAISYCON, HOCKEYCITY_TRADETRACKER, JUMBO_DAISYCON, PASSASPORTS_TRADETRACKER, PLUTOSPORT_AWIN } from '../src/lib/retailers';
import { seal } from '../src/marketing/seal';
import { getAllProducts } from '../src/catalog/index';
import { getOffers } from '../src/catalog/offers/index';
import { parseShopClicks, shopClicksQuery, shopStickScore } from '../src/affiliate/shopScore';
import { readPrevious } from '../src/affiliate/previous';
import { safeError } from '../src/affiliate/safeError';
import { summaries, updateRegister, type Source } from '../src/affiliate/register';
import { lookbackWindow, readAwin, readBol, readDaisycon, readTradeTracker } from '../src/affiliate/transactions';

const DAY = 86_400_000;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const why = (e: unknown) => safeError(e);

type Result = Money | { fout: string };
type PeriodKey = 'vandaag' | 'gisteren' | 'week' | 'vorigeWeek' | 'maand';

function periods(now: Date): Record<PeriodKey, Period> {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const y = today - DAY;
  const yd = new Date(y);
  return {
    vandaag: { from: iso(today), to: iso(today) },
    gisteren: { from: iso(y), to: iso(y) },
    week: { from: iso(y - 6 * DAY), to: iso(y) },
    vorigeWeek: { from: iso(y - 13 * DAY), to: iso(y - 7 * DAY) },
    maand: { from: iso(Date.UTC(yd.getUTCFullYear(), yd.getUTCMonth(), 1)), to: iso(y) },
  };
}


/**
 * TradeTracker totals for one campaign. The campaign report counts pending sales and clicks without
 * a place reference; the reference report only counts settled sales (diagnosis of 2026-11-25).
 * Falls back to the reference report if the campaign report fails.
 */
async function tradeTrackerTotals(session: string, campaign: { campaignId: string; affiliateSiteId: string }, period: Period): Promise<Money> {
  try {
    return tradeTrackerCampaignMoney(await tradeTrackerCampaignRaw(session, campaign, period));
  } catch {
    return tradeTrackerMoney(await tradeTrackerRaw(session, campaign, period));
  }
}

async function perPeriod(
  ps: Record<string, Period>,
  load: () => Promise<(p: Period) => Promise<Money>>,
): Promise<Record<string, Result>> {
  const keys = Object.keys(ps);
  try {
    const run = await load();
    const out: Record<string, Result> = {};
    // One period at a time: the networks rate-limit.
    for (const k of keys) {
      try {
        out[k] = await run(ps[k]!);
      } catch (e) {
        out[k] = { fout: why(e) };
      }
    }
    return out;
  } catch (e) {
    return Object.fromEntries(keys.map((k) => [k, { fout: why(e) }]));
  }
}

/** First month with sales figures in KPI Performance; at most the last 15 months are read. */
const FIRST_MONTH = '2026-10';

/** The days of look-back for the transaction register (configurable; 120 by default, opdracht 05). */
const lookbackDays = () => {
  const n = Number(process.env.AFFILIATE_LOOKBACK_DAYS);
  return Number.isInteger(n) && n >= 30 && n <= 730 ? n : 120;
};

async function main() {
  const passphrase = process.env.VERKOOP_SLEUTEL;
  if (!passphrase) {
    process.stderr.write('VERKOOP_SLEUTEL ontbreekt (GitHub Secrets): geen verkoopcijfers geschreven.\n');
    process.exitCode = 3;
    return;
  }
  const now = new Date();
  const previous = readPrevious(process.env.VORIG_VERKOOP, passphrase);
  if (previous.staat === 'onleesbaar') {
    process.stderr.write('Vorig verkoopbestand kon niet worden geopend (andere sleutel of beschadigd): niets geschreven, het vorige bestand blijft staan.\n');
    process.exitCode = 2;
    return;
  }
  const months = monthPeriods(now, FIRST_MONTH);
  const ps: Record<string, Period> = { ...periods(now), ...months };
  const tt = tradeTrackerSession();
  tt.catch(() => undefined);

  const partners = [
    {
      id: 'bol',
      naam: 'bol.com',
      periodes: await perPeriod(ps, async () => {
        const token = await bolToken();
        return async (p) => bolMoney(await bolRaw(token, p));
      }),
    },
    {
      id: 'passahockey',
      naam: 'PassaHockey',
      periodes: await perPeriod(ps, async () => {
        const s = await tt;
        return async (p) => tradeTrackerTotals(s, PASSASPORTS_TRADETRACKER, p);
      }),
    },
    {
      id: 'hockeycity',
      naam: 'HockeyCity',
      periodes: await perPeriod(ps, async () => {
        const s = await tt;
        return async (p) => tradeTrackerTotals(s, HOCKEYCITY_TRADETRACKER, p);
      }),
    },
    {
      id: 'plutosport',
      naam: 'Plutosport',
      periodes: await perPeriod(ps, async () => async (p) => {
        let kliks: number | null = null;
        try {
          kliks = awinClicks(await awinAdvertiserRaw(p), PLUTOSPORT_AWIN.advertiserId);
        } catch {
          kliks = null;
        }
        return awinMoney(await awinTransactionsRaw(p), kliks);
      }),
    },
    {
      id: 'daka',
      naam: 'Daka',
      periodes: await perPeriod(ps, async () => async (p) => daisyconMoney(await daisyconRaw(p), DAKA_DAISYCON.programId)),
    },
    {
      // Same Daisycon export as Daka, filtered on Jumbo Sports' programme (decision log 2026-12-01).
      id: 'jumbosports',
      naam: 'Jumbo Sports',
      periodes: await perPeriod(ps, async () => async (p) => daisyconMoney(await daisyconRaw(p), JUMBO_DAISYCON.programId)),
    },
    {
      // Odyssey Partnerships (decision log 2026-12-01): the number of sales only, provisional;
      // no clicks (PostHog has them) and, by the owner's choice, no amounts or commission.
      id: 'decathlon',
      naam: 'Decathlon',
      periodes: await perPeriod(ps, async () => {
        const advertiserId = await odysseyAdvertiser();
        return async (p) => odysseyMoney(await odysseyPerContentRaw(advertiserId, p));
      }),
    },
  ];

  // The transaction register (opdracht 05): one row per transaction with one set of statuses; a failing network
  // keeps its previous rows. Decathlon (Odyssey) only gives totals and stays "onbekend".
  const todayDay = iso(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  // The Daisycon export holds both programmes and bol's token serves every window: ask once, not per shop or chunk.
  const exportCache = new Map<string, Promise<unknown>>();
  const daisyconOnce = (w: Period) => {
    const key = `${w.from}/${w.to}`;
    if (!exportCache.has(key)) exportCache.set(key, daisyconRaw(w));
    return exportCache.get(key)!;
  };
  let bolTokenOnce: Promise<string> | null = null;
  const bolAccess = () => (bolTokenOnce ??= bolToken());
  const sources: Source[] = [
    { network: 'awin', maxDays: 31, read: async (w) => readAwin(await awinTransactionsRaw(w), { programma: PLUTOSPORT_AWIN.advertiserId, winkel: 'plutosport' }) },
    { network: 'tradetracker', read: async (w) => readTradeTracker(await tradeTrackerTransactionsRaw(await tt, PASSASPORTS_TRADETRACKER, w), { programma: PASSASPORTS_TRADETRACKER.campaignId, winkel: 'passahockey' }) },
    { network: 'tradetracker', read: async (w) => readTradeTracker(await tradeTrackerTransactionsRaw(await tt, HOCKEYCITY_TRADETRACKER, w), { programma: HOCKEYCITY_TRADETRACKER.campaignId, winkel: 'hockeycity' }) },
    { network: 'daisycon', read: async (w) => readDaisycon(await daisyconOnce(w), { programma: DAKA_DAISYCON.programId, winkel: 'daka' }) },
    { network: 'daisycon', read: async (w) => readDaisycon(await daisyconOnce(w), { programma: JUMBO_DAISYCON.programId, winkel: 'jumbosports' }) },
    { network: 'bol', read: async (w) => readBol(await bolOrdersRaw(await bolAccess(), w)) },
  ];
  // The networks are asked once a day (the morning run), not in the other two daily runs: those reuse the register
  // and only recompute the summaries. A first run without a previous file always asks.
  const refresh = process.env.AFFILIATE_REGISTER === '1' || previous.netwerken === null;
  const run = refresh
    ? await updateRegister({ previous: previous.register, today: todayDay, lookbackDays: lookbackDays(), sources })
    : { register: previous.register, netwerken: previous.netwerken ?? { odyssey: 'totalen' as const }, geslaagd: [] as string[], fouten: [] as string[] };
  // Each network keeps its own "last success" day: a failing network keeps its old day and is shown as not up to date.
  const laatsteSucces = { ...previous.laatsteSucces, ...Object.fromEntries(run.geslaagd.map((n) => [n, todayDay])) };
  const affiliate = { versie: 1, gemaakt: now.toISOString(), terugkijken: lookbackDays(), laatsteSucces, vanaf: previous.vanaf && previous.vanaf < lookbackWindow(todayDay, lookbackDays()).from ? previous.vanaf : lookbackWindow(todayDay, lookbackDays()).from, netwerken: run.netwerken, ...summaries(run.register, run.netwerken, todayDay, FIRST_MONTH), register: run.register };

  // Shop clicks from PostHog where the network gives none. A failure leaves them unknown.
  let clickError: string | null = null;
  try {
    const config = readPosthogConfig();
    // One period at a time: PostHog allows only a few concurrent queries.
    for (const [key, period] of Object.entries(ps)) {
      const clicks = parseSiteClicks(await hogql(config, siteClicksQuery(period), 'verkoop-winkelklikken'));
      for (const partner of partners) {
        const result = partner.periodes[key];
        if ((SITE_CLICK_PARTNERS as readonly string[]).includes(partner.id) && result && !('fout' in result)) {
          partner.periodes[key] = { ...result, kliksSite: clicks[partner.id]! };
        }
      }
    }
  } catch (e) {
    clickError = why(e);
  }

  // Winkelscore (decision log 2026-12-12): the catalog as "Waar te koop" shows it, plus the site's shop clicks
  // for all seven shops per period. Never commission; nothing here reaches the site or the advice.
  const winkelscore = (() => {
    try {
      return { ok: true as const, ...shopStickScore(getAllProducts(now, { includeImported: true }), getOffers, now) };
    } catch (e) {
      return { ok: false as const, fout: `Catalogus: ${why(e)}` };
    }
  })();
  const winkelkliks: Record<string, Record<string, number>> = {};
  let winkelkliksFout: string | null = null;
  try {
    const config = readPosthogConfig();
    for (const [key, period] of Object.entries(periods(now))) {
      winkelkliks[key] = parseShopClicks(await hogql(config, shopClicksQuery(period), 'verkoop-winkelscore'));
    }
  } catch (e) {
    winkelkliksFout = why(e);
  }

  // The months (KPI Performance) travel apart, so the tab Verkoop keeps its five periods.
  const maanden = Object.keys(months).map((maand) => ({
    maand,
    ...months[maand]!,
    partners: Object.fromEntries(partners.map((p) => [p.id, p.periodes[maand]!])),
  }));
  const split = partners.map((p) => ({ ...p, periodes: Object.fromEntries(Object.entries(p.periodes).filter(([k]) => !(k in months))) }));

  const value = {
    versie: 1,
    maanden,
    gemaakt: new Date().toISOString(),
    periodes: periods(now),
    affiliate,
    ...(previous.snapshots === undefined ? {} : { snapshots: previous.snapshots }),
    partners: split,
    winkelscore: { ...winkelscore, kliks: winkelkliksFout ? null : winkelkliks, ...(winkelkliksFout && { kliksFout: winkelkliksFout }) },
    noot: 'Inclusief orders die de partner nog moet goedkeuren; afgewezen orders tellen niet. Daka, Jumbo Sports en Decathlon geven zelf geen kliks: bij * staan de winkelklikken die PostHog op de site telt. Die tellen niet mee in het totaal en de totale conversie, omdat netwerken anders meten. Bij Decathlon alleen het aantal verkopen (voorlopig), geen bedragen bij verkopen.',
  };
  writeFileSync(process.argv[2] ?? 'verkoop.json', `${JSON.stringify(seal(value, passphrase))}\n`);

  // Only names and errors in the log, never amounts.
  const failed = partners.flatMap((p) =>
    Object.entries(p.periodes)
      .filter(([, r]) => 'fout' in r)
      .map(([k, r]) => `${p.naam} (${k}): ${(r as { fout: string }).fout}`),
  );
  if (clickError) failed.push(`PostHog-winkelklikken: ${clickError}`);
  if (winkelkliksFout) failed.push(`PostHog-winkelscore: ${winkelkliksFout}`);
  if (!winkelscore.ok) failed.push(`Winkelscore: ${winkelscore.fout}`);
  failed.push(...run.fouten.map((f) => `Transactieregister ${f}`));
  for (const line of failed) process.stderr.write(`${line}\n`);
  if (failed.length) process.exitCode = 2;
}

main().catch((e: unknown) => {
  process.stderr.write(`Verkoopcijfers mislukt: ${why(e)}\n`);
  process.exit(1);
});
