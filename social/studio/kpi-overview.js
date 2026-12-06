/*
 * Management Overview of the Marketingstudio (opdracht 05): the eight primary KPIs, calculated from the real source
 * figures. Pure functions, no page and no database; social/studio/kpi-tab.js draws the result. It reads the
 * definitions from the central register (kpi-registry.js, generated from src/kpi/registry.ts) and the calculations
 * from kpi.js. Tested by src/kpi/studioOverview.test.ts. Published with the studio as the file kpi-overview.js.
 *
 * Rules:
 * - A value comes from the source days; nothing is extrapolated. A missing figure is null, never zero.
 * - A KPI whose register state is "niet_gevalideerd" shows no number at all, only why.
 * - "uitgevoerd" shows the number marked "nog niet gecontroleerd", without colour.
 * - The comparison is made only between two complete stretches of the same length.
 * - Approved affiliate figures always say how many shops the networks cover; partial coverage is never presented
 *   as complete. Approved is not paid.
 */
(() => {
  'use strict';
  const K = window.JhsKpi;
  const R = window.JhsRegistry;
  if (!K) return;

  const DAY = 86400000;
  const RANGES = { d14: '14 dagen', d30: '30 dagen', d90: '90 dagen', maand: 'Maand', kwartaal: 'Kwartaal', jaar: 'Jaar' };
  const time = (d) => Date.parse(d + 'T00:00:00Z');
  const iso = (t) => new Date(t).toISOString().slice(0, 10);
  const addDays = (d, n) => iso(time(d) + n * DAY);
  const daysIn = (a, b) => Math.round((time(b) - time(a)) / DAY) + 1;
  const MIN_RATIO_DENOMINATOR = 30;
  /* Days after which a source counts as outdated (Search Console runs about three days behind by itself). */
  const STALE_DAYS = { sessies: 3, google: 7, organisch: 3, verkoop: 3 };

  /* The key of the studio's own calculation per register id. SEO-01 and the affiliate KPIs have their own readers. */
  const KEY = (R && R.studioKeys) || {};
  const keyOf = (id) => KEY[id] || null;
  const registryOf = (id) => (R && R.kpis && R.kpis[id]) || null;

  /* ---- ranges ---- */
  /* The stretch to read for a range kind, ending at `through` (the last day this source has), and the one to compare with. */
  function span(kind, through, ref) {
    if (kind === 'd14' || kind === 'd30' || kind === 'd90') {
      const n = Number(kind.slice(1));
      const end = through;
      const start = addDays(end, -(n - 1));
      return { kind, start, end, prev: { start: addDays(start, -n), end: addDays(start, -1) }, label: RANGES[kind] };
    }
    const p = K.period(kind, ref);
    const end = through < p.end ? through : p.end;
    const before = K.previous(p, end);
    return { kind, start: p.start, end, prev: before, label: RANGES[kind] || K.PERIODS[kind] || kind };
  }

  /* One value over a stretch for a studio KPI key; null value when the source does not cover it. */
  function valueOf(m, key, start, end) {
    const v = K.value(m, key, start, end);
    return v;
  }

  /* A trend of at most 12 points: the stretch cut into equal parts, each part computed from its own totals. */
  function trend(m, key, start, end) {
    const length = daysIn(start, end);
    const parts = Math.min(12, length);
    const size = Math.floor(length / parts);
    const out = [];
    for (let i = 0; i < parts; i++) {
      const from = addDays(start, i * size);
      const to = i === parts - 1 ? end : addDays(from, size - 1);
      const v = valueOf(m, key, from, to);
      out.push(v.waarde === null || !v.compleet ? null : v.waarde);
    }
    return out;
  }

  function change(now, before, unit) {
    if (now === null || before === null) return null;
    if (unit === 'pct') return { soort: 'punt', waarde: Math.round((now - before) * 10) / 10 };
    if (before === 0) return { soort: 'nieuw', waarde: null };
    return { soort: 'pct', waarde: Math.round(((now - before) / before) * 100) };
  }

  /* The labels that say something about the quality of a figure. */
  function labels(def, v, today, sourceKey, extra) {
    const out = [];
    if (v && v.waarde !== null && !v.compleet) out.push('Onvolledig');
    if (v && v.tot && STALE_DAYS[sourceKey] !== undefined && daysIn(v.tot, today) - 1 > STALE_DAYS[sourceKey]) out.push('Verouderd');
    if (def && def.unit === 'pct' && v && v.noemer !== null && v.noemer < MIN_RATIO_DENOMINATOR) out.push('Indicatief (weinig waarnemingen)');
    return out.concat(extra || []);
  }

  /* The registry gate: what may be shown for a KPI. */
  function gate(id) {
    const r = registryOf(id);
    const state = r && r.validatie ? r.validatie.state : 'niet_gevalideerd';
    return { state, opmerking: r && r.validatie ? r.validatie.opmerking : '' };
  }
  const GATE_TEXT = {
    niet_gevalideerd: 'Nog niet gevalideerd: geen cijfer getoond.',
    uitgevoerd: 'Nog niet gecontroleerd.',
    gevalideerd: '',
    bestaand: '',
  };

  /* ---- the rows ---- */
  const base = (id, groep, kind) => {
    const r = registryOf(id);
    const g = gate(id);
    return {
      id,
      groep,
      naam: r ? r.name : id,
      definitie: r ? { teller: r.numerator, noemer: r.denominator, bron: r.source, beperkingen: r.limits, versie: r.definitionVersion, frequentie: r.updates } : null,
      state: g.state,
      poort: GATE_TEXT[g.state] || '',
      opmerking: g.opmerking,
      periode: kind,
      waarde: null, teller: null, noemer: null, vorige: null, verschil: null, trend: [], tot: null, peildatum: null, labels: [], reden: '', eenheid: 'n', dekking: null,
    };
  }

  /* A KPI that the studio calculates itself (days from PostHog or Search Console). */
  function dailyRow(m, id, groep, kind, today) {
    const key = keyOf(id);
    const row = base(id, groep, kind);
    if (!key) { row.reden = 'Geen rekenregel in de studio.'; return row; }
    const def = K.DEFS[key];
    row.eenheid = def.unit;
    const source = def.source;
    const through = m.range[source] && m.range[source].last;
    if (!through) { row.reden = source === 'google' ? 'Geen cijfers uit Google.' : 'Geen cijfers uit PostHog.'; return row; }
    const s = span(kind, through, m.tot || through);
    const now = valueOf(m, key, s.start, s.end);
    row.tot = now.tot;
    row.peildatum = through;
    row.reden = now.reden || '';
    if (row.state === 'niet_gevalideerd') return row;
    row.waarde = now.waarde;
    row.teller = now.teller;
    row.noemer = now.noemer;
    if (now.waarde !== null && now.compleet && s.prev) {
      const prev = valueOf(m, key, s.prev.start, s.prev.end);
      if (prev.waarde !== null && prev.compleet) {
        row.vorige = prev.waarde;
        row.verschil = change(now.waarde, prev.waarde, def.unit);
      }
    }
    row.trend = now.waarde !== null ? trend(m, key, s.start, s.end) : [];
    row.labels = labels(def, now, today, source, row.state === 'uitgevoerd' ? ['Nog niet gecontroleerd'] : []);
    return row;
  }

  /* Organic sessions: its own part of the daily figures, optional and separate from the established series. */
  function organicRow(c, groep, kind, today) {
    const row = base('SEO-01', groep, kind);
    const part = c && c.kpi && c.kpi.organisch;
    if (!part) { row.reden = 'Nog niet opgehaald: dit deel staat nog niet in de dagcijfers.'; row.labels = ['Nog niet opgehaald']; return row; }
    if (!part.ok) { row.reden = 'Update mislukt: ' + part.reden; row.labels = ['Update mislukt']; return row; }
    const days = new Map(part.value.dagen.map((d) => [d[0], d[1]]));
    const dates = [...days.keys()].sort();
    const first = dates[0];
    const last = dates.at(-1);
    row.peildatum = last || null;
    if (!last) { row.reden = 'Geen dagen in dit deel.'; return row; }
    const s = span(kind, last, last);
    const sum = (a, b) => {
      let total = 0;
      for (let d = a; d <= b; d = addDays(d, 1)) { if (!days.has(d)) return null; total += days.get(d); }
      return total;
    };
    const now = sum(s.start < first ? first : s.start, s.end);
    row.tot = last;
    if (row.state === 'niet_gevalideerd') { row.reden = 'Nieuwe query, nog niet in PostHog uitgevoerd en gecontroleerd.'; return row; }
    row.waarde = now;
    row.teller = now;
    const complete = s.start >= first;
    if (now !== null && complete && s.prev && s.prev.start >= first) {
      const prev = sum(s.prev.start, s.prev.end);
      if (prev !== null) { row.vorige = prev; row.verschil = change(now, prev, 'n'); }
    }
    row.labels = (complete ? [] : ['Onvolledig']).concat(daysIn(last, today) - 1 > STALE_DAYS.organisch ? ['Verouderd'] : []).concat(row.state === 'uitgevoerd' ? ['Nog niet gecontroleerd'] : []);
    return row;
  }

  /* ---- affiliate: approved sales and commission from the transaction register's summaries ---- */
  const ZERO = () => ({ aantal: 0, commissie: null, commissieOnbekend: 0, orderwaarde: null });
  const plus = (a, b) => (b === null ? a : (a === null ? 0 : a) + b);
  function addTotals(a, b) {
    return { aantal: a.aantal + b.aantal, commissie: plus(a.commissie, b.commissie), commissieOnbekend: a.commissieOnbekend + b.commissieOnbekend, orderwaarde: plus(a.orderwaarde, b.orderwaarde) };
  }
  /* Adds the summaries of several months; coverage of the shops comes from the newest one. */
  function sumMonths(list) {
    const out = { goedgekeurd: ZERO(), in_afwachting: ZERO(), afgekeurd: ZERO(), onbekend: ZERO(), geregistreerd: ZERO(), uitbetaald: ZERO() };
    for (const p of list) for (const k of Object.keys(out)) out[k] = addTotals(out[k], p.samenvatting[k]);
    return out;
  }

  function affiliatePeriods(v, kind) {
    const a = v && v.affiliate;
    if (!a) return null;
    if (kind === 'd14' || kind === 'd30' || kind === 'd90') {
      const now = a.rolling && a.rolling[kind];
      const prev = a.rolling && a.rolling[kind + 'Vorige'];
      return now ? { now: now.samenvatting, prev: prev ? prev.samenvatting : null, dekking: now.dekking, van: now.van, tot: now.tot } : null;
    }
    const months = Object.keys(a.maanden || {}).sort();
    if (!months.length) return null;
    const last = months.at(-1);
    const y = Number(last.slice(0, 4));
    const m = Number(last.slice(5, 7));
    const ym = (yy, mm) => yy + '-' + String(mm).padStart(2, '0');
    let chosen;
    let before = null;
    if (kind === 'maand') {
      chosen = [last];
      const pm = m === 1 ? ym(y - 1, 12) : ym(y, m - 1);
      before = a.maanden[pm] ? [pm] : null;
    } else if (kind === 'kwartaal') {
      const q = Math.floor((m - 1) / 3) * 3 + 1;
      chosen = [0, 1, 2].map((i) => ym(y, q + i)).filter((x) => a.maanden[x]);
      const pq = q === 1 ? [ym(y - 1, 10), ym(y - 1, 11), ym(y - 1, 12)] : [0, 1, 2].map((i) => ym(y, q - 3 + i));
      before = pq.every((x) => a.maanden[x]) ? pq : null;
    } else if (kind === 'jaar') {
      chosen = months.filter((x) => x.startsWith(String(y)));
    } else {
      return null;
    }
    if (!chosen.length) return null;
    return { now: sumMonths(chosen.map((x) => a.maanden[x])), prev: before ? sumMonths(before.map((x) => a.maanden[x])) : null, dekking: a.maanden[chosen.at(-1)].dekking, van: a.maanden[chosen[0]].van, tot: a.maanden[chosen.at(-1)].tot };
  }

  function affiliateRow(v, id, groep, kind, today) {
    const row = base(id, groep, kind);
    row.eenheid = id === 'AFF-02' ? 'eur' : 'n';
    const p = affiliatePeriods(v, kind);
    if (!p) { row.reden = v ? 'Nog geen transactieregister in het verkoopbestand.' : 'Open eerst de verkoopcijfers op het tabblad Verkoop.'; row.labels = [v ? 'Nog niet opgehaald' : 'Geen gegevens']; return row; }
    const winkels = p.dekking.winkels;
    row.dekking = { winkelsMet: winkels.met.length, winkelsTotaal: winkels.totaal, zonder: winkels.zonder, volledig: p.dekking.volledig };
    row.peildatum = (v.affiliate.gemaakt || '').slice(0, 10) || null;
    row.tot = p.tot;
    row.reden = 'Goedgekeurd is niet hetzelfde als uitbetaald. Stand van ' + (row.peildatum || 'onbekend') + '.';
    if (row.state === 'niet_gevalideerd') return row;
    const pick = (s) => (id === 'AFF-01' ? s.goedgekeurd.aantal : s.goedgekeurd.commissie);
    const now = pick(p.now);
    row.waarde = id === 'AFF-02' ? (now === null ? 0 : now) : now;
    row.teller = row.waarde;
    if (p.prev) {
      const prev = id === 'AFF-02' ? (pick(p.prev) === null ? 0 : pick(p.prev)) : pick(p.prev);
      row.vorige = prev;
      row.verschil = change(row.waarde, prev, 'n');
    }
    row.labels = labels(null, null, today, 'verkoop').concat(p.dekking.volledig ? [] : ['Gedeeltelijke netwerkdekking']).concat(row.state === 'uitgevoerd' ? ['Nog niet gecontroleerd'] : []);
    if (p.now.onbekend.aantal) row.labels.push(p.now.onbekend.aantal + ' met onbekende status');
    return row;
  }

  /* The overview: eight rows in two groups. `m` is K.model(c, v). */
  function overview(c, v, kind, today) {
    const m = K.model(c, v);
    const rows = ((R && R.overzicht) || []).map((o) => {
      if (o.id === 'SEO-01') return organicRow(c, o.groep, kind, today);
      if (o.id === 'AFF-01' || o.id === 'AFF-02') return affiliateRow(v, o.id, o.groep, kind, today);
      return dailyRow(m, o.id, o.groep, kind, today);
    });
    return { kind, label: RANGES[kind] || K.PERIODS[kind] || kind, groepen: ['Groei & vindbaarheid', 'Commercie & rendement'].map((g) => ({ naam: g, rijen: rows.filter((r) => r.groep === g) })), rijen: rows };
  }

  /* ---- data quality ---- */
  function quality(c, v, today, meetmomenten) {
    const m = K.model(c, v);
    const lines = [];
    const add = (bron, status, detail) => lines.push({ bron, status, detail });
    const k = c && c.kpi;
    const part = (name, p, last, stale) => {
      if (!p) return add(name, 'nog niet opgehaald', 'Dit deel staat nog niet in de dagcijfers.');
      if (!p.ok) return add(name, 'mislukt', p.reden);
      const old = last && daysIn(last, today) - 1 > stale;
      return add(name, old ? 'verouderd' : 'bijgewerkt', last ? 'laatste dag ' + last : 'geen dagen');
    };
    part('PostHog (sessies)', k && k.sessies, m.range.sessies.last, STALE_DAYS.sessies);
    part('Search Console', k && k.google, m.range.google.last, STALE_DAYS.google);
    part('Organische sessies', k && k.organisch, k && k.organisch && k.organisch.ok ? k.organisch.value.dagen.at(-1)[0] : null, STALE_DAYS.organisch);
    if (c && c.bing) add('Bing', c.bing.ok ? 'bijgewerkt' : 'mislukt', c.bing.ok ? '' : c.bing.reden);
    const a = v && v.affiliate;
    if (!v) add('Netwerken (verkoop)', 'geen gegevens', 'Open de verkoopcijfers op het tabblad Verkoop.');
    else if (!a) add('Netwerken (verkoop)', 'nog niet opgehaald', 'Het transactieregister staat nog niet in het verkoopbestand.');
    else for (const [net, state] of Object.entries(a.netwerken || {})) add('Netwerk ' + net, state === 'status' ? 'bijgewerkt' : state === 'fout' ? 'mislukt' : state === 'totalen' ? 'alleen totalen' : 'geen gegevens', state === 'status' ? 'met status per transactie' : '');
    /* Traffic quality: the sessions the visitor filter left out, from the daily rows. */
    let total = 0, technisch = 0, buiten = 0;
    for (const row of m.days.values()) { total += row.sessies; technisch += row.technisch; buiten += row.buitenEuropa; }
    const traffic = total + technisch + buiten > 0 ? { relevant: total, technisch, buitenEuropa: buiten, aandeelUitgesloten: (technisch + buiten) / (total + technisch + buiten) } : null;
    /* Query and KPI validation per state. */
    const count = (map) => { const o = { bestaand: 0, niet_gevalideerd: 0, uitgevoerd: 0, gevalideerd: 0 }; for (const x of Object.values(map || {})) { const s = (x.validatie || x).state; if (s in o) o[s]++; } return o; };
    return { bronnen: lines, verkeer: traffic, validatie: { kpis: count(R && R.kpis), queries: count(R && R.queries) }, meetmomenten: meetmomenten || (R && R.meetmomenten) || [], gemaakt: c && c.gemaakt ? c.gemaakt : null, volume: 'Niet gemeten: PostHog-gebruik staat niet in de dagcijfers.' };
  }

  window.JhsOverview = { RANGES, span, overview, quality, change, trend, sumMonths, affiliatePeriods, gate, GATE_TEXT };
})();
