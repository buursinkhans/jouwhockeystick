/**
 * The KPIs of the Weekrapport (docs/marketing/weekrapport.md, bouwplan 2.0
 * fase 4). One north star, a funnel, learning and health, per market, each
 * compared with the average of the 4 weeks before. No targets set in advance:
 * the report shows what happened. Orders are counts only, never amounts (the
 * repository is public). Pure: the Weekrapport gathers the numbers.
 */
export type MetricKey = 'bereik' | 'bewaard' | 'gedeeld' | 'sitebezoekSocial' | 'noordsterSocial' | 'winkelkliks' | 'bestellingen';

export type WeekNumbers = {
  /** ISO week, e.g. "2026-W47". */
  week: string;
  markt: string;
  /** Sum over the channels in Metricool. Null = missing, never 0 (a measured 0 is a number). */
  bereik: number | null;
  bewaard: number | null;
  gedeeld: number | null;
  /** PostHog, from the Conversie report: visits from our social links (utm_medium=social, or video on YouTube), and the north-star event from them (`noordster` in the site configuration). */
  sitebezoekSocial: number | null;
  noordsterSocial: number | null;
  /** Shop clicks and orders after a social visit; counts only. */
  winkelkliks: number | null;
  bestellingen: number | null;
  /**
   * Per figure that is not simply measured: `onvolledig` (the number is a
   * partial period and is shown, not compared) or `nvt` (the KPI does not
   * apply, e.g. a market that is not active). A missing figure is `null` with
   * no entry; a figure without entry is a measured value.
   */
  meetstatus?: Partial<Record<MetricKey, 'onvolledig' | 'nvt'>>;
  /**
   * 2 = this week was measured with the rules of decision 2026-12-15: a missing
   * figure is `null`, so a 0 is a measured 0. Older weeks have no `meetversie`:
   * a 0 in them may have been a missing figure, so it is `onbevestigd`.
   */
  meetversie?: 2;
  /** Viewers who stay (share of the video watched), per hook type. */
  blijvenPerHook: Record<string, { posts: number; blijven: number }>;
  /** Health. */
  gepland: number;
  ritme: number;
  tegoedGebruikt: number;
  tegoedGrens: number;
  fouten: number;
  /** Median hours from created to approved, or null without approvals. */
  uurTotGoedkeuring: number | null;
};

/** `gemeten`: a number from the source (0 included). `ontbreekt`: no data. `onvolledig`: partial period. `nvt`: not applicable. `onbevestigd`: a 0 from a week before `meetversie` 2. */
export type KpiStatus = 'gemeten' | 'ontbreekt' | 'onvolledig' | 'nvt' | 'onbevestigd';

export type Kpis = {
  week: string;
  markt: string;
  noordster: number | null;
  trechter: { bereik: number | null; bewaardPer1000: number | null; gedeeldPer1000: number | null; sitebezoek: number | null; winkelkliks: number | null; bestellingen: number | null };
  /** Per figure of the north star and the funnel, by its name in `WeekNumbers`; the derived rates are `bewaardPer1000` and `gedeeldPer1000`. */
  status: Record<MetricKey | 'bewaardPer1000' | 'gedeeldPer1000', KpiStatus>;
  leren: { hook: string; posts: number; blijven: number }[];
  gezondheid: { gepland: number; ritme: number; tegoed: string; fouten: number; uurTotGoedkeuring: number | null };
};

const per1000 = (n: number | null, reach: number | null) => (n !== null && reach !== null && reach > 0 ? Math.round((n / reach) * 1000 * 10) / 10 : null);

const KEYS: readonly MetricKey[] = ['bereik', 'bewaard', 'gedeeld', 'sitebezoekSocial', 'noordsterSocial', 'winkelkliks', 'bestellingen'];

function statusOf(w: WeekNumbers, key: MetricKey): KpiStatus {
  const declared = w.meetstatus?.[key];
  if (declared) return declared;
  if (typeof w[key] !== 'number') return 'ontbreekt';
  return w[key] === 0 && w.meetversie !== 2 ? 'onbevestigd' : 'gemeten';
}

/** A rate needs both parts measured; otherwise it takes the weaker status. */
function rateStatus(w: WeekNumbers, key: 'bewaard' | 'gedeeld'): KpiStatus {
  const parts = [statusOf(w, key), statusOf(w, 'bereik')];
  for (const s of ['nvt', 'ontbreekt', 'onvolledig', 'onbevestigd'] as const) if (parts.includes(s)) return s;
  return per1000(w[key], w.bereik) === null ? 'ontbreekt' : 'gemeten';
}

export function kpis(w: WeekNumbers): Kpis {
  const status = { ...(Object.fromEntries(KEYS.map((k) => [k, statusOf(w, k)])) as Record<MetricKey, KpiStatus>), bewaardPer1000: rateStatus(w, 'bewaard'), gedeeldPer1000: rateStatus(w, 'gedeeld') };
  return {
    week: w.week,
    markt: w.markt,
    status,
    noordster: w.noordsterSocial,
    trechter: {
      bereik: w.bereik,
      bewaardPer1000: per1000(w.bewaard, w.bereik),
      gedeeldPer1000: per1000(w.gedeeld, w.bereik),
      sitebezoek: w.sitebezoekSocial,
      winkelkliks: w.winkelkliks,
      bestellingen: w.bestellingen,
    },
    leren: Object.entries(w.blijvenPerHook)
      .map(([hook, v]) => ({ hook, posts: v.posts, blijven: v.blijven }))
      .sort((a, b) => b.blijven - a.blijven),
    gezondheid: { gepland: w.gepland, ritme: w.ritme, tegoed: `${w.tegoedGebruikt} van ${w.tegoedGrens}`, fouten: w.fouten, uurTotGoedkeuring: w.uurTotGoedkeuring },
  };
}

export type Comparison = { waarde: number | null; gemiddelde4: number | null; verschilPct: number | null; status?: KpiStatus };

/** A number against the average of the weeks before (at most 4, nulls left out). */
export function compareToAverage(value: number | null, previous: readonly (number | null)[]): Comparison {
  const prev = previous.slice(-4).filter((x): x is number => typeof x === 'number');
  const avg = prev.length ? prev.reduce((a, b) => a + b, 0) / prev.length : null;
  const pct = value !== null && avg !== null && avg !== 0 ? Math.round(((value - avg) / avg) * 100) : null;
  return { waarde: value, gemiddelde4: avg === null ? null : Math.round(avg * 10) / 10, verschilPct: pct };
}

/** The numbers the report compares, by name, for one market's weeks (oldest first, this week last). */
/** `noordsterNaam`: the name of the north star in the site configuration (`noordster.naam`). */
export function weekComparison(weeks: readonly Kpis[], noordsterNaam: string): Record<string, Comparison> {
  const now = weeks.at(-1);
  if (!now) return {};
  const before = weeks.slice(0, -1);
  const pick: Record<string, [(k: Kpis) => number | null, keyof Kpis['status']]> = {
    [noordsterNaam]: [(k) => k.noordster, 'noordsterSocial'],
    Bereik: [(k) => k.trechter.bereik, 'bereik'],
    'Bewaard per 1.000 bereik': [(k) => k.trechter.bewaardPer1000, 'bewaardPer1000'],
    'Gedeeld per 1.000 bereik': [(k) => k.trechter.gedeeldPer1000, 'gedeeldPer1000'],
    'Sitebezoek via social': [(k) => k.trechter.sitebezoek, 'sitebezoekSocial'],
    Winkelkliks: [(k) => k.trechter.winkelkliks, 'winkelkliks'],
    Bestellingen: [(k) => k.trechter.bestellingen, 'bestellingen'],
  };
  // Only measured weeks enter the average and the comparison: a missing, partial or not-applicable week never counts as 0.
  const measured = (f: (k: Kpis) => number | null, key: keyof Kpis['status'], k: Kpis) => (k.status[key] === 'gemeten' ? f(k) : null);
  return Object.fromEntries(
    Object.entries(pick).map(([name, [f, key]]) => {
      const cmp = compareToAverage(measured(f, key, now), before.map((k) => measured(f, key, k)));
      // A partial value is shown but never compared; the status says why.
      const shown = now.status[key] === 'onvolledig' ? { ...cmp, waarde: f(now) } : cmp;
      return [name, { ...shown, status: now.status[key] }];
    }),
  );
}
