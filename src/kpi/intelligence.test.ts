import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LIVE_VISITORS } from '../analytics-report/hogql';
import {
  CHANNELS,
  FUNNELS,
  IMPRESSIONS_SINCE_DEFAULT,
  INTELLIGENCE_QUERIES,
  OBSERVATIONS,
  OBSERVATION_LIST,
  channelSql,
  evaluateFunnel,
  funnelQuery,
  interpretationLevel,
  interpretationSql,
  trafficChannel,
  type SessionEvent,
} from './intelligence';

const funnel = (id: string) => FUNNELS.find((f) => f.id === id)!;
const ev = (t: number, name: string, props: Record<string, unknown> = {}): SessionEvent => ({ t, name, props });
const pv = (t: number, path: string) => ev(t, '$pageview', { $pathname: path });
const click = (t: number, props: Record<string, unknown> = {}) => ev(t, 'retailer_click', props);

const all = () => [
  ...FUNNELS.map((f) => funnelQuery(f, '2026-12-01', '2026-12-31')),
  ...INTELLIGENCE_QUERIES.map((q) => q.build('2026-12-01', '2026-12-31', '2026-12-08')),
];

describe('traffic channels', () => {
  it.each([
    ['www.google.com', 'google'],
    ['google.nl', 'google'],
    ['www.bing.com', 'bing'],
    ['duckduckgo.com', 'other_search'],
    ['search.brave.com', 'other_search'],
    ['l.instagram.com', 'social'],
    ['t.co', 'social'],
    ['utm:ig', 'social'],
    ['utm:nieuwsbrief', 'campaign'],
    ['chatgpt.com', 'ai_referral'],
    ['utm:chatgpt.com', 'ai_referral'],
    ['UTM:ChatGPT.com', 'ai_referral'],
    ['perplexity.ai', 'ai_referral'],
    ['$direct', 'direct_unknown'],
    ['', 'direct_unknown'],
    ['jouwhockeystick.nl', 'own_site'],
    ['hockeyblog.example', 'other_site'],
    ['mychatgpt.example', 'other_site'],
  ])('%s is %s', (source, channel) => {
    expect(trafficChannel(source)).toBe(channel);
  });

  it('reads a Google or Bing UTM as a tagged campaign link, not as organic search', () => {
    expect(trafficChannel('utm:google')).toBe('campaign');
    expect(trafficChannel('utm:bing')).toBe('campaign');
    expect(trafficChannel('www.google.com')).toBe('google');
  });

  it('keeps an AI agent apart from an AI referral and from unknown traffic', () => {
    expect(trafficChannel('$direct', 'ai_agent')).toBe('ai_agent');
    expect(trafficChannel('chatgpt.com', 'visitor')).toBe('ai_referral');
    expect(CHANNELS).toContain('direct_unknown');
  });

  it('builds the SQL from the same patterns and the same AI lists, with the UTM ahead of the domain', () => {
    const sql = channelSql('src');
    expect(sql).toContain("'chatgpt.com'");
    expect(sql).toContain("'utm:chatgpt.com'");
    expect(sql).not.toContain('\\');
    // HogQL requires three arguments for substring: found by the first real query check (2026-12-07), HTTP 400.
    expect(sql).toContain('substring(lower(src), 5, 200)');
    expect(sql).not.toMatch(/substring\([^()]*\), \d+\)/);
    expect(sql.indexOf("startsWith(lower(src), 'utm:')")).toBeLessThan(sql.indexOf('google[.]'));
  });
});

describe('interpretation levels (owner, 2026-12-06)', () => {
  it('reads the boundaries', () => {
    expect(interpretationLevel(99, 50)).toBe('indicatief');
    expect(interpretationLevel(500, 9)).toBe('indicatief');
    expect(interpretationLevel(100, 10)).toBe('voorlopig inzicht');
    expect(interpretationLevel(499, 100)).toBe('voorlopig inzicht');
    expect(interpretationLevel(500, 29)).toBe('voorlopig inzicht');
    expect(interpretationLevel(500, 30)).toBe('beter onderbouwd inzicht');
  });
  it('has the same numbers in SQL', () => {
    const sql = interpretationSql('v', 'k');
    expect(sql).toContain('v >= 500 AND k >= 30');
    expect(sql).toContain('v >= 100 AND k >= 10');
  });
});

describe('funnel F2 (stickwijzer): strict chronological conversion on synthetic event series', () => {
  const f = funnel('F2');
  const wijzer = [pv(1, '/stickwijzer'), ev(2, 'quiz_start', { quiz: 'stick' }), ev(3, 'quiz_complete', { quiz: 'stick', hasRecommendation: true })];

  it('converts: visit, start, complete, then a click', () => {
    const r = evaluateFunnel(f, [...wijzer, click(5, { placement: 'stickwijzer' })]);
    expect(r).toMatchObject({ entered: true, chainComplete: true, converted: true, direct: true, clickWithoutIntermediate: true });
  });

  it('does not convert when the click comes before the completion, and counts it as a click without the chain', () => {
    const r = evaluateFunnel(f, [pv(1, '/stickwijzer'), ev(2, 'quiz_start', { quiz: 'stick' }), click(3, { placement: 'card_chips' }), ev(4, 'quiz_complete', { quiz: 'stick' })]);
    // the later completion still allows a click only after it: there is none
    expect(r.converted).toBe(false);
    expect(r.chainComplete).toBe(true);
  });

  it('does not accept a completion before the start (wrong order)', () => {
    const r = evaluateFunnel(f, [pv(1, '/stickwijzer'), ev(2, 'quiz_complete', { quiz: 'stick' }), ev(3, 'quiz_start', { quiz: 'stick' }), click(4, { placement: 'stickwijzer' })]);
    expect(r.chainComplete).toBe(false);
    expect(r.converted).toBe(false);
    expect(r.clickWithoutChain).toBe(true);
  });

  it('keeps a chain that exists when there are several starts and completions in the session', () => {
    const r = evaluateFunnel(f, [
      pv(1, '/stickwijzer'), ev(2, 'quiz_start', { quiz: 'stick' }), ev(3, 'quiz_complete', { quiz: 'stick' }),
      ev(4, 'quiz_start', { quiz: 'stick' }), ev(5, 'quiz_start', { quiz: 'stick' }), click(6, { placement: 'stickwijzer' }),
    ]);
    expect(r).toMatchObject({ chainComplete: true, converted: true, direct: true });
  });

  it('counts a click after a second completion even when the first completion had no click', () => {
    const r = evaluateFunnel(f, [pv(1, '/stickwijzer'), ev(2, 'quiz_start', { quiz: 'stick' }), ev(3, 'quiz_complete', { quiz: 'stick' }), ev(4, 'quiz_start', { quiz: 'stick' }), ev(5, 'quiz_complete', { quiz: 'stick' }), click(6)]);
    expect(r.converted).toBe(true);
    expect(r.direct).toBe(false); // a click elsewhere is supported, not direct
  });

  it('keeps the two advice tools apart: a schoen quiz is not a stick start', () => {
    const r = evaluateFunnel(f, [pv(1, '/stickwijzer'), ev(2, 'quiz_start', { quiz: 'schoen' }), ev(3, 'quiz_complete', { quiz: 'schoen' }), click(4)]);
    expect(r.chainComplete).toBe(false);
    // an older stick event without the quiz property is a stick
    expect(evaluateFunnel(f, [pv(1, '/stickwijzer'), ev(2, 'quiz_start'), ev(3, 'quiz_complete'), click(4)]).converted).toBe(true);
  });

  it('does not count a direct click before the completion as direct', () => {
    const r = evaluateFunnel(f, [pv(1, '/stickwijzer'), ev(2, 'quiz_start', { quiz: 'stick' }), click(3, { placement: 'stickwijzer' }), ev(4, 'quiz_complete', { quiz: 'stick' }), click(5, { placement: 'card_chips' })]);
    expect(r.converted).toBe(true);
    expect(r.direct).toBe(false);
  });

  it('separates reached activity from the chain: an optional step after the click is reached but not an intermediate step', () => {
    const r = evaluateFunnel(f, [...wijzer, click(5), ev(6, 'offer_block_view', { placement: 'stickwijzer' })]);
    expect(r.reached.winkelblok).toBe(true);
    expect(r.beforeClick.winkelblok).toBe(false);
    expect(r.clickWithoutIntermediate).toBe(true);
  });

  it('counts an optional step before the click as an intermediate step', () => {
    const r = evaluateFunnel(f, [...wijzer, ev(4, 'product_card_click', { page: 'stickwijzer' }), click(5)]);
    expect(r.beforeClick.productklik).toBe(true);
    expect(r.clickWithoutIntermediate).toBe(false);
  });

  it('treats equal timestamps as in order: an impression in the same millisecond as its click is an intermediate step', () => {
    const r = evaluateFunnel(f, [...wijzer, ev(5, 'retailer_impression', { trigger: 'visible', placement: 'stickwijzer' }), click(5, { placement: 'stickwijzer' })]);
    expect(r.beforeClick.vertoning).toBe(true);
  });
});

describe('funnels without a required step: a direct shop click is not a drop-out (F1, F7)', () => {
  it('F1: a click from a card without a product page converts, with no intermediate step', () => {
    const r = evaluateFunnel(funnel('F1'), [pv(1, '/sticks'), click(3, { placement: 'card_chips' })]);
    expect(r).toMatchObject({ converted: true, direct: true, clickWithoutIntermediate: true });
    expect(r.reached.productpagina).toBe(false);
  });
  it('F1: a product page before the click is an intermediate step', () => {
    const r = evaluateFunnel(funnel('F1'), [pv(1, '/sticks'), ev(2, 'product_card_click', { page: 'sticks' }), pv(3, '/sticks/x'), click(4, { placement: 'compare_table' })]);
    expect(r.beforeClick).toMatchObject({ kaartklik: true, productpagina: true });
    expect(r.direct).toBe(false);
  });
  it('F1: a session that never clicks is without conversion, not an error', () => {
    const r = evaluateFunnel(funnel('F1'), [pv(1, '/sticks')]);
    expect(r).toMatchObject({ entered: true, converted: false });
  });
  it('F1: a click before the catalog page is not part of the funnel', () => {
    const r = evaluateFunnel(funnel('F1'), [click(1), pv(2, '/sticks')]);
    expect(r.converted).toBe(false);
  });
  it('F7: only a real product page enters, not the list or the shoe wizard', () => {
    expect(evaluateFunnel(funnel('F7'), [pv(1, '/sticks')]).entered).toBe(false);
    expect(evaluateFunnel(funnel('F7'), [pv(1, '/hockeyschoenen/wijzer')]).entered).toBe(false);
    expect(evaluateFunnel(funnel('F7'), [pv(1, '/hockeyschoenen/osaka-furo')]).entered).toBe(true);
    expect(evaluateFunnel(funnel('F7'), [pv(1, '/sticks/grays-gx')]).entered).toBe(true);
  });
  it('marks the landing sessions: the funnel began on the first page of the session', () => {
    expect(evaluateFunnel(funnel('F7'), [pv(1, '/sticks/x'), click(2, { placement: 'compare_table' })]).landing).toBe(true);
    expect(evaluateFunnel(funnel('F7'), [pv(1, '/'), pv(2, '/sticks/x')]).landing).toBe(false);
  });
});

describe('funnel F6 (zoeken): the search event can carry its own result', () => {
  const f = funnel('F6');
  it('search with results at the entry moment counts as the required step', () => {
    const r = evaluateFunnel(f, [ev(10, 'search', { resultsCount: 4 }), click(12, { fromSearch: true })]);
    expect(r).toMatchObject({ chainComplete: true, converted: true, direct: true });
  });
  it('search_results with the same timestamp as search counts, in either order', () => {
    expect(evaluateFunnel(f, [ev(10, 'search', { resultsCount: 0 }), ev(10, 'search_results', { sticks: 2, shoes: 1 }), click(11)]).chainComplete).toBe(true);
    expect(evaluateFunnel(f, [ev(10, 'search_results', { sticks: 2, shoes: 1 }), ev(10, 'search', { resultsCount: 0 }), click(11)]).chainComplete).toBe(true);
  });
  it('a missing resultsCount is unknown, not a result and not zero', () => {
    expect(evaluateFunnel(f, [ev(10, 'search', {}), click(11)]).chainComplete).toBe(false);
  });
  it('a search without results does not convert even if a click follows', () => {
    const r = evaluateFunnel(f, [ev(10, 'search', { resultsCount: 0 }), click(11)]);
    expect(r.converted).toBe(false);
    expect(r.clickWithoutChain).toBe(true);
  });
});

describe('funnel F5 (lengtehulp): a later filtered list is not credited to the length advice without evidence', () => {
  const f = funnel('F5');
  it('a list with a length filter after the table click is an association, flagged as such', () => {
    const assoc = f.steps.filter((s) => s.evidence === 'association').map((s) => s.key);
    expect(assoc).toEqual(['lijst_lengte', 'lijst_leeg']);
    const r = evaluateFunnel(f, [ev(1, 'length_table_click', { lengthInch: '36.5' }), ev(2, 'filtered_product_view', { filterTypes: 'lengte', resultCount: 5 }), click(3)]);
    expect(r.beforeClick.lijst_lengte).toBe(true);
  });
  it('a list without a length filter, or before the lengtehulp, is not counted', () => {
    expect(evaluateFunnel(f, [ev(1, 'length_table_click'), ev(2, 'filtered_product_view', { filterTypes: 'niveau', resultCount: 5 })]).reached.lijst_lengte).toBe(false);
    expect(evaluateFunnel(f, [ev(1, 'filtered_product_view', { filterTypes: 'lengte', resultCount: 5 }), ev(2, 'length_table_click')]).reached.lijst_lengte).toBe(false);
  });
  it('a missing resultCount is neither a result nor an empty list', () => {
    const r = evaluateFunnel(f, [ev(1, 'length_table_click'), ev(2, 'filtered_product_view', { filterTypes: 'lengte' })]);
    expect(r.reached.lijst_lengte).toBe(false);
    expect(r.reached.lijst_leeg).toBe(false);
  });
  it('an empty list is known: resultCount 0', () => {
    expect(evaluateFunnel(f, [ev(1, 'length_table_click'), ev(2, 'filtered_product_view', { filterTypes: 'lengte', resultCount: 0 })]).reached.lijst_leeg).toBe(true);
  });
});

describe('funnel F4 (artikel)', () => {
  it('reached activity and the click are separate: a click on the article itself is direct', () => {
    const r = evaluateFunnel(funnel('F4'), [pv(1, '/kennis/hockeystick-kiezen'), click(2, { page: 'kennis' })]);
    expect(r).toMatchObject({ converted: true, direct: true, landing: true });
  });
  it('an article read after the click does not explain the click', () => {
    const r = evaluateFunnel(funnel('F4'), [click(1), pv(2, '/blog/x')]);
    expect(r.converted).toBe(false);
  });
});

describe('the funnel queries', () => {
  it('has seven funnels with unique ids', () => {
    expect(FUNNELS.map((f) => f.id)).toEqual(['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7']);
  });

  it('reads order at or after the previous step, per required step, with the first qualifying click', () => {
    const q = funnelQuery(funnel('F2'), '2026-12-01', '2026-12-31');
    expect(q).toContain('arrayFilter(x -> x >= e, a_start)');
    expect(q).toContain('arrayFilter(x -> x >= t_start, a_afgerond)');
    expect(q).toContain('arrayFilter(x -> x >= chain_t, a_click)');
    expect(q).toContain('arrayExists(x -> x >= e AND x <= click_t, a_vertoning)');
  });

  it('counts reached activity and strict conversion in separate columns', () => {
    const q = funnelQuery(funnel('F2'), '2026-12-01', '2026-12-31');
    for (const column of ['bereikt_start', 'bereikt_afgerond', 'keten_compleet', 'conversie_klik', 'conversie_direct', 'voor_klik_productklik', 'klik_zonder_tussenstap', 'klik_zonder_keten', 'zonder_conversie']) {
      expect(q, column).toContain(`AS ${column}`);
    }
  });

  it('has no chain levels for a funnel without a required step', () => {
    expect(funnelQuery(funnel('F1'), '2026-12-01', '2026-12-31')).not.toContain('ok_');
  });

  it('has landing columns only where the entry is a page view', () => {
    expect(funnelQuery(funnel('F4'), '2026-12-01', '2026-12-31')).toContain('landing_conversie');
    expect(funnelQuery(funnel('F6'), '2026-12-01', '2026-12-31')).not.toContain('landing_conversie');
  });
});

describe('every query', () => {
  it('applies the live site and the visitor filter once, to numerator and denominator alike', () => {
    for (const q of all()) {
      if (q.includes('Q02') || q.includes('Q10')) continue; // these two show what the filter leaves out
      expect(q, q.slice(0, 60)).toContain(LIVE_VISITORS);
      expect(q.split(LIVE_VISITORS).length - 1).toBe(1);
    }
  });

  it('never reads free text, a full address or a body height', () => {
    for (const q of all()) {
      expect(q).not.toMatch(/properties\.(q|query|searchText|heightCm|height_cm|\$current_url|\$referrer)\b/);
      expect(q).not.toContain('$raw_user_agent');
    }
  });

  it('never selects a person identifier', () => {
    for (const q of all()) expect(q).not.toMatch(/distinct_id|person_id|\$device_id/);
  });

  it('has an id, a question and a caveat for every analysis', () => {
    const ids = INTELLIGENCE_QUERIES.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const q of INTELLIGENCE_QUERIES) {
      expect(q.question.length).toBeGreaterThan(10);
      expect(q.caveat.length).toBeGreaterThan(10);
    }
  });
});

describe('the corrected analyses (review of opdracht 04)', () => {
  const q = (id: string) => INTELLIGENCE_QUERIES.find((x) => x.id === id)!.build('2026-12-01', '2026-12-31', '2026-12-08');

  it('Q03 can be read per product and leaves an unknown position out of the average', () => {
    const sql = q('Q03');
    expect(sql).toContain('AS productslug');
    expect(sql).toContain('GROUP BY lijst, soort, merk, productslug');
    expect(sql).toContain('avg(toFloat(properties.position))');
    expect(sql).not.toMatch(/avg\(coalesce/);
    expect(sql).toContain('AS positie_bekend');
  });

  it('Q04 keeps the advice product shown apart from the offer block shown', () => {
    const sql = q('Q04');
    expect(sql).toContain('AS adviesproduct_getoond');
    expect(sql).toContain('AS aanbodblok_getoond');
    expect(sql).toContain("countIf(event = 'advice_product_viewed') AS advies");
    expect(sql).toContain("countIf(event = 'offer_block_view') AS blok");
  });

  it('Q06 counts events and unique sessions, and does not pretend a start has a route', () => {
    const sql = q('Q06');
    expect(sql).toContain('AS events_start');
    expect(sql).toContain('AS sessies_gestart');
    expect(sql).toContain('onbekend (de route staat alleen op de afronding)');
  });

  it('Q07 says a shown list is no proof of a choice, and a missing resultCount is unknown, not zero', () => {
    const sql = q('Q07');
    expect(sql).toContain('getoonde lijst, geen bewijs van een keuze');
    expect(sql).toContain("JSONHas(toString(properties), 'resultCount') AND toFloat(properties.resultCount) = 0");
    expect(sql).toContain('AS resultaat_onbekend');
  });

  it('Q08 separates direct from supported conversion, in time order', () => {
    const sql = q('Q08');
    expect(sql).toContain('AS directe_conversie');
    expect(sql).toContain('countIf(laatste_klik >= eerste_zoek) AS ondersteunde_conversie');
  });

  it('Q09 does not read a missing resultCount as zero', () => {
    expect(q('Q09')).toContain('AS resultaat_onbekend');
  });

  it('Q10 gives the first and last day per event, new property and new value, in one pass', () => {
    const sql = q('Q10');
    expect(sql.split('FROM events').length - 1).toBe(1); // one scan, not seventeen
    expect(sql).not.toContain('UNION ALL');
    for (const o of OBSERVATIONS) expect(OBSERVATION_LIST.some((x) => x.event === o.event && x.waarneming === `${o.property}${o.value === undefined ? '' : `=${o.value}`}`)).toBe(true);
    expect(sql).toContain("JSONHas(toString(properties), 'changed')");
    expect(sql).toContain("coalesce(toString(properties.trigger), '') = 'visible'");
    expect(sql).not.toMatch(/count\(\)/); // no volume leaves PostHog in this analysis
    for (let i = 0; i < OBSERVATION_LIST.length; i++) expect(sql).toContain(`AS eerste_${i}`);
  });

  it('Q11 calls a day without impressions a possible deviation and gives page views and offer blocks as context', () => {
    const sql = q('Q11');
    expect(sql).toContain('mogelijke meetafwijking');
    expect(sql).not.toMatch(/meetbreuk:/);
    expect(sql).toContain('AS paginaweergaven');
    expect(sql).toContain('AS aanbodblokken');
    expect(sql).toContain("toDate('2026-12-08')");
  });

  it('makes the shop impressions count only from their first full day', () => {
    expect(q('Q01')).toContain("d >= toDate('2026-12-08')");
    expect(IMPRESSIONS_SINCE_DEFAULT).toBe('2026-12-08');
  });

  it('uses the trigger of opdracht 03: visible = half the button for half a second', () => {
    const sql = q('Q01');
    expect(sql).toContain("event = 'retailer_impression'");
    expect(sql).toContain("'visible'");
    const source = readFileSync('src/lib/analytics/impressions.ts', 'utf8');
    expect(source).toContain('VISIBLE_RATIO = 0.5');
    expect(source).toContain('VISIBLE_MS = 500');
  });
});

describe('the handover document', () => {
  it('contains every query exactly as the code builds it, so the two cannot drift apart', () => {
    const doc = readFileSync('docs/audits/posthog-2027-phase04-handover.md', 'utf8').replace(/\r\n/g, '\n');
    for (const query of all()) expect(doc, query.split('\n')[0]).toContain(query);
  });
});
