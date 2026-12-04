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
  bolRaw,
  bolToken,
  daisyconRaw,
  odysseyAdvertiser,
  odysseyPerContentRaw,
  tradeTrackerCampaignRaw,
  tradeTrackerRaw,
  tradeTrackerSession,
} from '../src/analytics-report/partnerApi';
import { hogql, readPosthogConfig } from '../src/analytics-report/hogql';
import { parseSiteClicks, SITE_CLICK_PARTNERS, siteClicksQuery } from '../src/analytics-report/siteClicks';
import { odysseyMoney } from '../src/analytics-report/odyssey';
import { awinClicks, type Period } from '../src/analytics-report/sales';
import { monthPeriods } from '../src/kpi/months';
import { awinMoney, bolMoney, daisyconMoney, tradeTrackerCampaignMoney, tradeTrackerMoney, type Money } from '../src/analytics-report/salesMoney';
import { DAKA_DAISYCON, HOCKEYCITY_TRADETRACKER, JUMBO_DAISYCON, PASSASPORTS_TRADETRACKER, PLUTOSPORT_AWIN } from '../src/lib/retailers';
import { seal } from '../src/marketing/seal';

const DAY = 86_400_000;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const why = (e: unknown) => (e instanceof Error ? e.message : 'onbekende fout');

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

async function main() {
  const passphrase = process.env.VERKOOP_SLEUTEL;
  if (!passphrase) {
    process.stderr.write('VERKOOP_SLEUTEL ontbreekt (GitHub Secrets): geen verkoopcijfers geschreven.\n');
    process.exitCode = 3;
    return;
  }
  const now = new Date();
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
    partners: split,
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
  for (const line of failed) process.stderr.write(`${line}\n`);
  if (failed.length) process.exitCode = 2;
}

main().catch((e: unknown) => {
  process.stderr.write(`Verkoopcijfers mislukt: ${why(e)}\n`);
  process.exit(1);
});
