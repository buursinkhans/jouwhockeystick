/*
 * KPI Performance of the Marketingstudio (decision log 2026-11-27): the one place
 * where the KPIs are defined and calculated. Pure functions, no page and no
 * database; social/studio/kpi-tab.js draws the result. Tested by
 * src/kpi/studioKpi.test.ts. Published with the studio as the file kpi.js.
 *
 * Input: the opened daily figures (their `kpi` part, src/kpi/data.ts), the opened
 * sales file (`maanden`, scripts/daily-sales.ts) and the targets from the
 * studio's database. This file holds no target values.
 */
(() => {
  'use strict';

  /* Same order as DAY_COLUMNS in src/kpi/data.ts. */
  const DAY_COLUMNS = ['date', 'sessies', 'metKlik', 'klikken', 'vergelijker', 'homepage', 'homepageStart', 'wijzerStart', 'wijzerKlaar', 'resultaat', 'resultaatKlik', 'technisch', 'buitenEuropa'];
  const PARTNERS = { bol: 'bol.com', passahockey: 'PassaHockey', hockeycity: 'HockeyCity', plutosport: 'Plutosport', daka: 'Daka', jumbosports: 'Jumbo Sports', decathlon: 'Decathlon' };

  /* A ratio over fewer cases, or sales figures over fewer orders, get no colour. */
  const MIN_DENOMINATOR = 30;
  const MIN_ORDERS = 10;
  const FORECAST_FROM_DAY = 10;

  const SESSIONS = 'PostHog (dagcijfers), na het bezoekersfilter';
  const GOOGLE = 'Google Search Console (dagcijfers)';
  const SALES = 'Partnerrapporten (tabblad Verkoop), per maand';
  const OWNER_METRICS = 'scripts/daily-metrics.ts (workflow Dagcijfers)';
  const OWNER_SALES = 'scripts/daily-sales.ts (workflow Dagcijfers)';
  const VISIT = 'Een bezoek is een sessie met minstens één paginaweergave, geteld op de dag waarop die begon.';
  const PENDING = 'Voorlopig: orders die de partner nog moet goedkeuren tellen mee, afgewezen orders niet.';

  /* kind: 'som' adds up over a period (target pro rata), 'ratio' is computed from the totals (full target). */
  const def = (naam, kind, unit, source, teller, noemer, bron, aannames, beperkingen) => ({
    naam,
    kind,
    unit,
    source,
    teller,
    noemer,
    formule: noemer ? teller + ' / ' + noemer : 'som van ' + teller,
    bron,
    frequentie: source === 'verkoop' ? 'drie keer per dag, per kalendermaand' : source === 'google' ? 'dagelijks, loopt ongeveer drie dagen achter' : 'dagelijks, tot en met gisteren',
    eigenaar: source === 'verkoop' ? OWNER_SALES : source === 'gemengd' ? OWNER_METRICS + ' en ' + OWNER_SALES : OWNER_METRICS,
    aannames,
    beperkingen,
  });

  const DEFS = {
    googleKlikken: def('Google-klikken', 'som', 'n', 'google', 'klikken', '', GOOGLE, 'Alle organische klikken in Google.', 'De laatste drie dagen ontbreken.'),
    bezoeken: def('Relevante sessies', 'som', 'n', 'sessies', 'bezoeken', '', SESSIONS, VISIT, 'Zonder cookies; hetzelfde apparaat op twee dagen telt twee keer.'),
    partnerCtr: def('Commerciële sessieconversie', 'ratio', 'pct', 'sessies', 'bezoeken met een partnerklik', 'alle bezoeken', SESSIONS, VISIT, 'Een klik zegt niets over een bestelling.'),
    verkopen: def('Verkopen', 'som', 'n', 'verkoop', 'orders', '', SALES, PENDING, 'Alleen per maand; niet te herleiden tot een bezoek.'),
    affiliateOmzet: def('Affiliate-omzet', 'som', 'eur', 'verkoop', 'commissie', '', SALES, PENDING, 'Goedgekeurd en voorlopig staan nog niet apart.'),
    vertoningen: def('Google-vertoningen', 'som', 'n', 'google', 'vertoningen', '', GOOGLE, 'Alle organische vertoningen.', 'De laatste drie dagen ontbreken.'),
    googleCtr: def('Google CTR', 'ratio', 'pct', 'google', 'klikken', 'vertoningen', GOOGLE, 'Totalen over de periode.', 'De laatste drie dagen ontbreken.'),
    googlePositie: def('Google gemiddelde positie', 'stand', 'pos', 'google', 'positie maal vertoningen, per dag', 'vertoningen', GOOGLE, 'Gewogen met de vertoningen, zoals Search Console het rekent; nooit een gemiddelde van daggemiddelden.', 'Een gemiddelde positie is geen dagelijks vastgestelde ranking.'),
    top10: def('Relevante zoektermen top 10', 'stand', 'n', 'geen', 'zoektermen', '', 'Zie de kaart Zoektermen in de top', 'Wekelijkse analyse van Search Console: zoektermen met minstens 5 vertoningen die aantoonbaar over hockey gaan, elke term één keer, cumulatief.', 'Wekelijks over 28 dagen; alleen vergelijkbaar met weken met dezelfde definitie en drempel.'),
    top3: def('Relevante zoektermen top 3', 'stand', 'n', 'geen', 'zoektermen', '', 'Zie de kaart Zoektermen in de top', 'Wekelijkse analyse van Search Console: zoektermen met minstens 5 vertoningen die aantoonbaar over hockey gaan, elke term één keer, cumulatief.', 'Wekelijks over 28 dagen; alleen vergelijkbaar met weken met dezelfde definitie en drempel.'),
    top20: def('Relevante zoektermen top 20', 'stand', 'n', 'geen', 'zoektermen', '', 'Zie de kaart Zoektermen in de top', 'Wekelijkse analyse van Search Console: zoektermen met minstens 5 vertoningen die aantoonbaar over hockey gaan, elke term één keer, cumulatief.', 'Wekelijks over 28 dagen; alleen vergelijkbaar met weken met dezelfde definitie en drempel.'),
    vergelijker: def('Gebruik productvergelijker', 'ratio', 'pct', 'sessies', 'bezoeken met een vergelijkactie', 'alle bezoeken', SESSIONS, 'Vergelijkactie vanaf 08-12-2026, de eerste volle dag na de livegang van 07-12-2026 (zie COMPARISON_DEFINITION_FROM): compare_select, compare_open, advice_compare_click of offer_compare_click. Een winkelklik, een filter, een klik in een contentblok en het bezoeken van een vergelijkpagina (versus_view, compare_page_view) tellen niet. Daarvoor telden ook product_card_click, catalog_filter, indoor_selection, catalog_block_click en versus_view mee, dus de reeks maakt op die datum een sprong.', 'Een gewone paginaweergave telt niet.'),
    wijzerStart: def('Start Stickwijzer', 'ratio', 'pct', 'sessies', 'bezoeken aan de startpagina met een gestarte wijzer', 'bezoeken aan de startpagina', SESSIONS, 'Alleen bezoeken die de startpagina zagen.', 'Starts van elders tellen hier niet mee.'),
    wijzerVoltooid: def('Voltooiing Stickwijzer', 'ratio', 'pct', 'sessies', 'bezoeken met gestart en afgerond', 'bezoeken met gestart', SESSIONS, 'Binnen hetzelfde bezoek.', 'Later afronden telt niet.'),
    resultaatCtr: def('Klik vanuit het wijzerresultaat', 'ratio', 'pct', 'sessies', 'bezoeken met een partnerklik in het stickadvies', 'bezoeken met een resultaat', SESSIONS, 'Klik met plek "stickwijzer".', 'Klikken na doorbladeren naar een stickpagina tellen niet.'),
    sessiesMetKlik: def('Bezoeken met partnerklik', 'som', 'n', 'sessies', 'bezoeken met een partnerklik', '', SESSIONS, VISIT, 'Een klik zegt niets over een bestelling.'),
    partnerKlikken: def('Winkelklikken', 'som', 'n', 'sessies', 'klikken naar een winkel', '', SESSIONS, 'Elke klik telt.', 'Wijkt af van de kliks die netwerken registreren.'),
    netwerkKlikken: def('Geregistreerde affiliateklikken', 'som', 'n', 'verkoop', 'kliks volgens de netwerken', '', SALES, 'Zoals de partner rapporteert.', 'Daka en Jumbo Sports geven geen kliks.'),
    partnerConversie: def('Indicatieve partnerconversie', 'ratio', 'pct', 'gemengd', 'orders', 'bezoeken met een partnerklik', SALES + '; ' + SESSIONS, 'Het rekenmodel achter de targets.', 'Twee databronnen, geen bewezen conversie per bezoeker.'),
    affiliateConversie: def('Affiliateconversie', 'ratio', 'pct', 'verkoop', 'orders van partners met kliks', 'geregistreerde affiliateklikken', SALES, 'Zonder Daka, Jumbo Sports en Decathlon.', 'Een order kan van een klik in een eerdere maand komen.'),
    websiteConversie: def('Indicatieve websiteconversie', 'ratio', 'pct', 'gemengd', 'orders', 'bezoeken', SALES + '; ' + SESSIONS, 'Dezelfde maanden.', 'Twee databronnen, geen bewezen conversie per bezoeker.'),
    winkelomzet: def('Gegenereerde winkelomzet', 'som', 'eur', 'verkoop', 'orderwaarde', '', SALES, PENDING, 'Niet elke partner geeft de orderwaarde.'),
    orderwaarde: def('Gemiddelde orderwaarde', 'ratio', 'eur', 'verkoop', 'orderwaarde', 'orders van partners met orderwaarde', SALES, PENDING, 'Alleen partners die de orderwaarde geven.'),
    commissie: def('Gemiddelde commissie', 'ratio', 'pct', 'verkoop', 'commissie van partners met orderwaarde', 'orderwaarde', SALES, PENDING, 'Alleen partners die de orderwaarde geven.'),
    commissiePerVerkoop: def('Commissie per verkoop', 'ratio', 'eur', 'verkoop', 'commissie', 'orders', SALES, PENDING, 'Kleine aantallen schommelen sterk.'),
    omzetPer1000: def('Omzet per 1.000 bezoeken', 'ratio', 'eur', 'gemengd', 'commissie x 1.000', 'bezoeken', SALES + '; ' + SESSIONS, 'Dezelfde maanden.', 'Twee databronnen.'),
    epc: def('Verdiensten per klik (EPC)', 'ratio', 'eur', 'verkoop', 'commissie van partners met kliks', 'geregistreerde affiliateklikken', SALES, 'Zonder Daka, Jumbo Sports en Decathlon.', 'Een order kan van een klik in een eerdere maand komen.'),
  };
  /*
   * One definition per KPI (opdracht 05): where the central register (src/kpi/registry.ts, generated as
   * kpi-registry.js) knows a KPI, its name, numerator, limits and definition version come from there. A test fails
   * when the static names above differ from the register, so the studio cannot drift away unnoticed.
   */
  const REGISTRY = window.JhsRegistry || null;
  if (REGISTRY) {
    for (const [id, key] of Object.entries(REGISTRY.studioKeys || {})) {
      const r = REGISTRY.kpis[id];
      if (!r || !DEFS[key]) continue;
      Object.assign(DEFS[key], { naam: r.name, teller: r.numerator, noemer: r.denominator === 'niet van toepassing' ? '' : r.denominator, beperkingen: r.limits, definitieversie: r.definitionVersion, registerId: id });
      DEFS[key].formule = DEFS[key].noemer ? DEFS[key].teller + ' / ' + DEFS[key].noemer : 'som van ' + DEFS[key].teller;
    }
  }
  const PRIMARY = ['googleKlikken', 'bezoeken', 'partnerCtr', 'verkopen', 'affiliateOmzet'];
  /* The KPIs a target can be set for, in the order of the form. */
  const TARGETABLE = ['googleKlikken', 'bezoeken', 'partnerCtr', 'verkopen', 'affiliateOmzet', 'vertoningen', 'googleCtr', 'top10', 'top3', 'vergelijker', 'wijzerStart', 'wijzerVoltooid', 'resultaatCtr', 'sessiesMetKlik', 'partnerConversie', 'orderwaarde', 'commissie', 'winkelomzet'];

  /* ---- dates (all YYYY-MM-DD, UTC arithmetic) ---- */
  const DAY = 86400000;
  const time = (d) => Date.parse(d + 'T00:00:00Z');
  const iso = (t) => new Date(t).toISOString().slice(0, 10);
  const addDays = (d, n) => iso(time(d) + n * DAY);
  const daysBetween = (a, b) => Math.round((time(b) - time(a)) / DAY) + 1;
  const monthStart = (y, m) => iso(Date.UTC(y, m, 1));
  const monthEnd = (y, m) => iso(Date.UTC(y, m + 1, 0));
  const parts = (d) => [Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1];
  const dim = (month) => { const [y, m] = parts(month + '-01'); return Number(monthEnd(y, m).slice(8)); };
  function monthsIn(from, to) {
    const out = [];
    let [y, m] = parts(from);
    for (let d = monthStart(y, m); d <= to; d = monthStart(y, ++m)) out.push(d.slice(0, 7));
    return out;
  }
  const minDate = (a, b) => (a < b ? a : b);

  const PERIODS = { d14: '14 dagen', d30: '30 dagen', d90: '90 dagen', maand: 'Deze maand', vorigeMaand: 'Vorige maand', kwartaal: 'Dit kwartaal', vorigKwartaal: 'Vorig kwartaal', jaar: 'Jaar tot nu' };

  /*
   * ONE period definition for the whole studio (acceptance test 2026-12-07). `ref` is the last full Amsterdam day.
   * A rolling period (14, 30, 90 days) ends at `ref`; a calendar period runs from its first day to `ref` at most.
   * Every figure, table, chart, target and comparison reads its stretch from here: nothing keeps its own range.
   */
  const ROLLING = { d14: 14, d30: 30, d90: 90 };
  function period(kind, ref) {
    if (ROLLING[kind]) {
      const n = ROLLING[kind];
      const start = addDays(ref, -(n - 1));
      return { key: kind, label: PERIODS[kind], start, fullEnd: ref, end: ref, months: monthsIn(start, ref), rolling: n };
    }
    const [y, m] = parts(ref);
    const q = Math.floor(m / 3) * 3;
    const ranges = {
      maand: [monthStart(y, m), monthEnd(y, m)],
      vorigeMaand: [monthStart(y, m - 1), monthEnd(y, m - 1)],
      kwartaal: [monthStart(y, q), monthEnd(y, q + 2)],
      vorigKwartaal: [monthStart(y, q - 3), monthEnd(y, q - 1)],
      jaar: [monthStart(y, 0), monthEnd(y, 11)],
    };
    const key = ranges[kind] ? kind : 'maand';
    const [start, fullEnd] = ranges[key];
    return { key, label: PERIODS[key], start, fullEnd, end: minDate(fullEnd, ref), months: monthsIn(start, fullEnd) };
  }

  /* The comparable earlier range for a range that ends at `through`; null when there is none. */
  function previous(p, through) {
    if (p.rolling) {
      const start = addDays(through, -(p.rolling - 1));
      return { start: addDays(start, -p.rolling), end: addDays(start, -1) };
    }
    const [y, m] = parts(p.start);
    if (p.key === 'maand' || p.key === 'vorigeMaand') {
      const start = monthStart(y, m - 1);
      const end = monthEnd(y, m - 1);
      return { start, end: through >= p.fullEnd ? end : minDate(addDays(start, daysBetween(p.start, through) - 1), end) };
    }
    if (p.key === 'kwartaal' || p.key === 'vorigKwartaal') {
      const start = monthStart(y, m - 3);
      const end = monthEnd(y, m - 1);
      return { start, end: through >= p.fullEnd ? end : minDate(addDays(start, daysBetween(p.start, through) - 1), end) };
    }
    return null;
  }

  /*
   * The stretch one source can show for a period: it ends at the source's last day (Search Console runs about three days
   * behind PostHog), never past the period, and a rolling period keeps its length. `prev` is the equally long stretch before.
   * Null when the source has nothing in the period. `verkort` is true when the source ends before the period does.
   */
  function windowFor(p, last) {
    if (!last) return null;
    const end = minDate(p.end, last);
    if (end < p.start) return null;
    const start = p.rolling ? addDays(end, -(p.rolling - 1)) : p.start;
    return { start, end, prev: previous(p, end), verkort: end < p.end };
  }
  /* Sales and the mixed KPIs exist per calendar month: a rolling period cannot be applied to them. */
  const isMonthly = (key) => DEFS[key] && (DEFS[key].source === 'verkoop' || DEFS[key].source === 'gemengd');

  /* ---- the data ---- */
  function model(cijfers, verkoop) {
    const k = cijfers && cijfers.kpi;
    const m = { tot: k ? k.tot : null, days: new Map(), google: new Map(), sales: new Map(), breakdown: null, errors: [], salesRead: null };
    if (k && k.sessies && k.sessies.ok) {
      for (const row of k.sessies.value.dagen) m.days.set(row[0], Object.fromEntries(DAY_COLUMNS.map((c, i) => [c, row[i]])));
      m.breakdown = k.sessies.value.uitsplitsing;
    } else if (k && k.sessies) m.errors.push({ bron: 'PostHog', reden: k.sessies.reden });
    if (k && k.google && k.google.ok) {
      /* A fourth value is the day's average position (newer files). Weighted by impressions when added up over a period. */
      for (const [date, klikken, vertoningen, positie] of k.google.value.dagen) {
        const has = typeof positie === 'number' && Number.isFinite(positie);
        m.google.set(date, { klikken, vertoningen, positieGewicht: has ? positie * vertoningen : 0, zonderPositie: has ? 0 : vertoningen });
      }
    } else if (k && k.google) m.errors.push({ bron: 'Google Search Console', reden: k.google.reden });
    if (verkoop) {
      m.salesRead = verkoop.gemaakt || null;
      for (const month of verkoop.maanden || []) m.sales.set(month.maand, month);
    }
    const last = (map) => [...map.keys()].sort().at(-1) || null;
    const first = (map) => [...map.keys()].sort()[0] || null;
    m.range = {
      sessies: { first: first(m.days), last: last(m.days) },
      google: { first: first(m.google), last: last(m.google) },
    };
    return m;
  }

  /* Sum of daily rows over a range. `compleet` is false when the data starts after the range does. */
  function daily(map, range, start, end) {
    if (!range.first || end < range.first || start > range.last) return null;
    const from = start > range.first ? start : range.first;
    const to = minDate(end, range.last);
    const total = {};
    for (let d = from; d <= to; d = addDays(d, 1)) {
      const row = map.get(d);
      if (!row) return null;
      for (const [k, v] of Object.entries(row)) if (typeof v === 'number') total[k] = (total[k] || 0) + v;
    }
    return { total, from, to, compleet: from === start };
  }

  /* Sales of whole months. Amounts a partner did not give stay out and are named. */
  function sales(m, months) {
    const t = { orders: 0, commissie: 0, commissieOnbekend: [], omzet: 0, ordersOmzet: 0, commissieOmzet: 0, zonderOmzet: [], kliks: 0, ordersKliks: 0, commissieKliks: 0, zonderKliks: [], fout: [], ontbreekt: [], tot: null };
    const name = (list, id) => { if (!list.includes(PARTNERS[id] || id)) list.push(PARTNERS[id] || id); };
    let any = false;
    for (const month of months) {
      const row = m.sales.get(month);
      if (!row) { t.ontbreekt.push(month); continue; }
      any = true;
      if (!t.tot || row.to > t.tot) t.tot = row.to;
      for (const [id, v] of Object.entries(row.partners || {})) {
        if (!v || 'fout' in v) { name(t.fout, id); continue; }
        t.orders += v.orders || 0;
        if (typeof v.commissie === 'number') t.commissie += v.commissie;
        else if (v.orders) name(t.commissieOnbekend, id);
        if (typeof v.omzet === 'number') {
          t.omzet += v.omzet;
          t.ordersOmzet += v.orders || 0;
          t.commissieOmzet += v.commissie || 0;
        } else if (v.orders) name(t.zonderOmzet, id);
        if (typeof v.kliks === 'number') {
          t.kliks += v.kliks;
          t.ordersKliks += v.orders || 0;
          t.commissieKliks += v.commissie || 0;
        } else name(t.zonderKliks, id);
      }
    }
    return any ? t : null;
  }

  const missing = (reden) => ({ waarde: null, teller: null, noemer: null, tot: null, compleet: false, onvolledig: false, orders: null, reden });
  const ratio = (teller, noemer, factor) => (noemer > 0 ? (teller / noemer) * factor : null);

  /* The value of a KPI over start..end, from the totals. Missing is null, never zero. UNGATED: only the technical validation view reads this. */
  function valueRaw(m, key, start, end) {
    const d = DEFS[key];
    if (!d || d.source === 'geen') return missing('Nog niet gemeten.');
    const out = (teller, noemer, data, extra) => ({
      waarde: noemer === null ? teller : ratio(teller, noemer, d.unit === 'pct' ? 100 : key === 'omzetPer1000' ? 1000 : 1),
      teller,
      noemer,
      tot: data.to,
      compleet: data.compleet,
      onvolledig: false,
      orders: null,
      reden: noemer === 0 ? 'Nog geen ' + d.noemer + '.' : '',
      ...extra,
    });
    if (d.source === 'google') {
      const g = daily(m.google, m.range.google, start, end);
      if (!g) return missing('Geen cijfers uit Google voor deze periode.');
      if (key === 'googleCtr') return out(g.total.klikken || 0, g.total.vertoningen || 0, g);
      if (key === 'googlePositie') {
        /* Impression-weighted over the whole period. A day without a position (older files) makes the period unknown, never a guess. */
        if (g.total.zonderPositie > 0) return { ...missing('De positie ontbreekt voor een deel van de dagen (oudere gegevens).'), tot: g.to };
        return out(g.total.positieGewicht || 0, g.total.vertoningen || 0, g);
      }
      return out(g.total[key === 'vertoningen' ? 'vertoningen' : 'klikken'] || 0, null, g);
    }
    if (d.source === 'sessies') {
      const s = daily(m.days, m.range.sessies, start, end);
      if (!s) return missing('Geen cijfers uit PostHog voor deze periode.');
      const t = (c) => s.total[c] || 0;
      const map = {
        bezoeken: [t('sessies'), null],
        sessiesMetKlik: [t('metKlik'), null],
        partnerKlikken: [t('klikken'), null],
        partnerCtr: [t('metKlik'), t('sessies')],
        vergelijker: [t('vergelijker'), t('sessies')],
        wijzerStart: [t('homepageStart'), t('homepage')],
        wijzerVoltooid: [t('wijzerKlaar'), t('wijzerStart')],
        resultaatCtr: [t('resultaatKlik'), t('resultaat')],
      };
      return out(map[key][0], map[key][1], s);
    }
    /* Sales come per calendar month: the range must start and end on one. */
    const months = monthsIn(start, end);
    const s = sales(m, months);
    if (!s) return missing(m.sales.size ? 'Geen verkoopcijfers voor deze maanden.' : 'Nog geen verkoopcijfers geopend (tabblad Verkoop).');
    const data = { to: s.tot, compleet: !s.ontbreekt.length };
    const warn = [];
    if (s.fout.length) warn.push(s.fout.join(', ') + ' niet gelezen');
    if (s.ontbreekt.length) warn.push('maanden zonder cijfers: ' + s.ontbreekt.join(', '));
    if (s.commissieOnbekend.length && /commissie|affiliateOmzet|epc|omzetPer1000/i.test(key)) warn.push(s.commissieOnbekend.join(', ') + ' zonder commissiebedrag');
    const extra = { orders: s.orders, onvolledig: warn.length > 0 };
    const result = (teller, noemer, notes) => {
      const r = out(teller, noemer, data, extra);
      r.reden = [r.reden, ...warn, ...(notes || [])].filter(Boolean).join('; ');
      return r;
    };
    const without = (list, what) => (list.length ? [list.join(', ') + ' ' + what] : []);
    if (d.source === 'gemengd') {
      const se = daily(m.days, m.range.sessies, start, s.tot);
      if (!se) return missing('Geen cijfers uit PostHog voor dezelfde maanden.');
      extra.onvolledig = extra.onvolledig || !se.compleet;
      const note = se.compleet ? [] : ['bezoeken pas gemeten vanaf ' + se.from];
      if (key === 'partnerConversie') return result(s.orders, se.total.metKlik || 0, note);
      if (key === 'websiteConversie') return result(s.orders, se.total.sessies || 0, note);
      return result(s.commissie, se.total.sessies || 0, note);
    }
    switch (key) {
      case 'verkopen': return result(s.orders, null);
      case 'affiliateOmzet': return result(s.commissie, null);
      case 'netwerkKlikken': return result(s.kliks, null, without(s.zonderKliks, 'geeft geen kliks'));
      case 'affiliateConversie': return result(s.ordersKliks, s.kliks, without(s.zonderKliks, 'geeft geen kliks'));
      case 'epc': return result(s.commissieKliks, s.kliks, without(s.zonderKliks, 'geeft geen kliks'));
      case 'winkelomzet': return result(s.omzet, null, without(s.zonderOmzet, 'geeft geen orderwaarde'));
      case 'orderwaarde': return result(s.omzet, s.ordersOmzet, without(s.zonderOmzet, 'geeft geen orderwaarde'));
      case 'commissie': return result(s.commissieOmzet, s.omzet, without(s.zonderOmzet, 'geeft geen orderwaarde'));
      case 'commissiePerVerkoop': return result(s.commissie, s.orders);
      default: return missing('Onbekende KPI.');
    }
  }

  /*
   * The validation gate (opdracht 05, final review): a KPI that is in the central register and not validated has no
   * management value: no number in the cards, the trend, the targets, the growth chart or the tables. `uitgevoerd` (ran, content
   * not checked) is blocked like `niet_gevalideerd`. Without the register (an older publication) nothing is blocked, as before.
   */
  const BLOCKED = { niet_gevalideerd: 'Nog niet gevalideerd: geen cijfer getoond.', uitgevoerd: 'Technisch uitgevoerd, inhoudelijk nog niet gecontroleerd: geen cijfer getoond.' };
  function gateOf(key) {
    const d = DEFS[key];
    if (!REGISTRY || !d) return 'bestaand';
    /* A studio figure that shares a register definition (sessiesMetKlik is the numerator of CON-01) shares its gate. */
    const id = d.registerId || (REGISTRY.gateAlias && REGISTRY.gateAlias[key]);
    if (!id) return 'bestaand';
    const r = REGISTRY.kpis[id];
    return r && r.validatie ? r.validatie.state : 'niet_gevalideerd';
  }
  function value(m, key, start, end) {
    const state = gateOf(key);
    if (BLOCKED[state]) return { ...missing(BLOCKED[state]), poort: state };
    return valueRaw(m, key, start, end);
  }

  /* ---- targets ---- */
  const FIELDS = ['vloer', 'primair', 'ambitie'];
  const amount = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);

  /* Targets are stored as versions that are never overwritten; the newest one counts. */
  function latestTargets(docs) {
    return (docs || []).filter((d) => d && d.versie === 1 && d.maanden && d.vastgelegd).sort((a, b) => String(a.vastgelegd).localeCompare(String(b.vastgelegd))).at(-1) || null;
  }

  /* A new version: the current one with one month replaced. Empty fields mean "no target". */
  function newVersion(current, month, values, now, toelichting) {
    const maanden = JSON.parse(JSON.stringify((current && current.maanden) || {}));
    const entry = {};
    for (const key of TARGETABLE) {
      const row = {};
      for (const f of FIELDS) {
        const v = amount(values && values[key] && values[key][f]);
        if (v !== null) row[f] = v;
      }
      if (Object.keys(row).length) entry[key] = row;
    }
    if (Object.keys(entry).length) maanden[month] = entry;
    else delete maanden[month];
    return { versie: 1, vastgelegd: now, toelichting: toelichting || '', maanden };
  }

  /* One field of a KPI over some months: sums need every month, a ratio needs the same value in every month. */
  function targetField(targets, key, months, field) {
    const values = months.map((mo) => amount(targets && targets.maanden[mo] && targets.maanden[mo][key] && targets.maanden[mo][key][field]));
    if (!values.length || values.includes(null)) return null;
    if (DEFS[key].kind === 'som') return values.reduce((a, b) => a + b, 0);
    return values.every((v) => v === values[0]) ? values[0] : null;
  }

  /* The target up to and including `through`: sums pro rata per day, ratios and positions in full. */
  function targetToDate(targets, key, months, through, field) {
    const passed = months.filter((mo) => mo <= through.slice(0, 7));
    if (!passed.length) return null;
    if (DEFS[key].kind !== 'som') return targetField(targets, key, passed, field);
    let total = 0;
    for (const mo of passed) {
      const full = amount(targets && targets.maanden[mo] && targets.maanden[mo][key] && targets.maanden[mo][key][field]);
      if (full === null) return null;
      total += mo < through.slice(0, 7) ? full : (full * Number(through.slice(8))) / dim(mo);
    }
    return total;
  }

  const firstTargetMonth = (targets, key, from) => Object.keys((targets && targets.maanden) || {}).sort().find((mo) => mo >= from && targets.maanden[mo][key] && amount(targets.maanden[mo][key].primair) !== null) || null;

  function status(pct) {
    return pct >= 1 ? 'groen' : pct >= 0.85 ? 'oranje' : 'rood';
  }

  /*
   * The target for any stretch, from the monthly targets (acceptance test 2026-12-07). The owner sets a target per month.
   * - A sum (clicks, orders, commission) is a month total: it counts pro rata per day for the days of the stretch that fall in
   *   that month, which is what the month total means. Every month it touches must have a target, otherwise there is none.
   * - A ratio or position (conversion, engagement, CTR) is a level, not a total: never pro rata, never lowered because the period is
   *   short. It counts only when every month it touches has the same value.
   */
  function targetRange(targets, key, start, end, field) {
    const months = monthsIn(start, end);
    if (!months.length || start > end) return null;
    const values = months.map((mo) => amount(targets && targets.maanden && targets.maanden[mo] && targets.maanden[mo][key] && targets.maanden[mo][key][field]));
    if (values.includes(null)) return null;
    if (DEFS[key].kind !== 'som') return values.every((v) => v === values[0]) ? values[0] : null;
    let total = 0;
    months.forEach((mo, i) => {
      const [y, mi] = parts(mo + '-01');
      const from = start > monthStart(y, mi) ? start : monthStart(y, mi);
      const to = end < monthEnd(y, mi) ? end : monthEnd(y, mi);
      total += (values[i] * daysBetween(from, to)) / dim(mo);
    });
    return total;
  }

  /* The next month, from `from` on, in which the owner set a target for this KPI. Shown when the period itself has none. */
  function nextTarget(targets, key, from) {
    const mo = firstTargetMonth(targets, key, from.slice(0, 7));
    if (!mo) return null;
    const row = targets.maanden[mo][key];
    return { maand: mo, primair: amount(row.primair), vloer: amount(row.vloer), ambitie: amount(row.ambitie) };
  }

  /* The change against the earlier stretch. A percentage point for a percentage, a percentage otherwise; never infinite growth from zero. */
  function development(key, now, before) {
    if (now === null || before === null || now === undefined || before === undefined) return null;
    if (DEFS[key].unit === 'pct') return { soort: 'punt', waarde: Math.round((now - before) * 10) / 10 };
    if (DEFS[key].unit === 'pos') return { soort: 'plaatsen', waarde: Math.round((now - before) * 10) / 10 };
    if (before === 0) return { soort: now === 0 ? 'gelijk' : 'nieuw', waarde: null };
    return { soort: 'pct', waarde: Math.round(((now - before) / before) * 100) };
  }

  /* Why a card has no colour. One cause per card, so "not judged" never has to cover several different reasons. */
  const OORDEEL = {
    beoordeeld: 'Beoordeeld',
    niet_beschikbaar: 'Niet beschikbaar',
    nog_niet_gemeten: 'Nog niet gemeten',
    niet_gevalideerd: 'Niet gevalideerd',
    uitgevoerd: 'Technisch uitgevoerd, niet gecontroleerd',
    geen_target: 'Geen target ingesteld',
    periode_niet_beschikbaar: 'Niet voor deze periode',
    onvolledig: 'Onvolledige gegevens',
    te_weinig: 'Te weinig waarnemingen',
  };

  /* Everything a card needs for one KPI over one period. */
  function evaluate(m, targets, key, p) {
    const d = DEFS[key];
    const out = { key, waarde: null, teller: null, noemer: null, tot: null, compleet: false, onvolledig: false, orders: null, reden: '', target: null, vloer: null, ambitie: null, targetNu: null, vloerNu: null, pct: null, realisatie: null, afwijking: null, ontwikkeling: null, status: 'grijs', oordeel: 'niet_beschikbaar', grijs: '', prognose: null, vorige: null, eersteTarget: null, volgendeTarget: null, periode: null, periodeNota: '' };

    /* The stretch this source can show for the chosen period. */
    let w;
    if (isMonthly(key)) {
      if (p.rolling) {
        /* Partner reports come per calendar month. The rolling choice is not applied silently: say so. */
        out.oordeel = 'periode_niet_beschikbaar';
        out.reden = 'Deze cijfers komen per kalendermaand uit de partnerrapporten en zijn niet voor ' + p.label.toLowerCase() + ' te berekenen. Kies een maand, kwartaal of het jaar.';
        out.grijs = out.reden;
        out.periodeNota = out.reden;
        return out;
      }
      w = { start: p.start, end: p.end, prev: null, verkort: false };
    } else {
      const last = d.source === 'geen' ? null : m.range[d.source] && m.range[d.source].last;
      w = windowFor(p, last);
      if (!w) w = { start: p.start, end: p.end, prev: null, verkort: false };
    }

    const now = value(m, key, w.start, w.end);
    Object.assign(out, now);
    const through = now.tot || w.end;
    out.periode = { start: w.start, end: through, verkort: w.verkort && !isMonthly(key) };
    if (out.periode.verkort) out.periodeNota = 'De bron loopt tot ' + through + '.';

    /* Targets are the owner's goals: shown whatever the validation says, never computed from a measured value. */
    /* The whole period's target: a calendar period to its last day, a rolling one for its own length. targetNu is the part up to the last day with data. */
    const fullEnd = p.rolling ? w.end : p.fullEnd;
    out.target = targetRange(targets, key, w.start, fullEnd, 'primair');
    out.vloer = targetRange(targets, key, w.start, fullEnd, 'vloer');
    out.ambitie = targetRange(targets, key, w.start, fullEnd, 'ambitie');
    out.targetNu = targetRange(targets, key, w.start, through, 'primair');
    out.vloerNu = targetRange(targets, key, w.start, through, 'vloer');
    if (out.targetNu === null) out.volgendeTarget = nextTarget(targets, key, w.start);
    if (out.targetNu === null) out.eersteTarget = firstTargetMonth(targets, key, w.start.slice(0, 7));

    if (now.waarde === null) {
      out.oordeel = now.poort || (d.source === 'geen' ? 'nog_niet_gemeten' : 'niet_beschikbaar');
      out.grijs = now.reden || 'Geen gegevens.';
    } else if (!targets) { out.oordeel = 'geen_target'; out.grijs = 'Nog geen targets ingevoerd.'; }
    else if (out.targetNu === null || out.targetNu <= 0) { out.oordeel = 'geen_target'; out.grijs = 'Geen target ingesteld voor deze periode.'; }
    else if (now.onvolledig) { out.oordeel = 'onvolledig'; out.grijs = 'Onvolledige cijfers.'; }
    else if (!now.compleet) { out.oordeel = 'onvolledig'; out.grijs = 'De meting dekt niet de hele periode.'; }
    else if ((key === 'verkopen' || key === 'affiliateOmzet') && now.orders < MIN_ORDERS) { out.oordeel = 'te_weinig'; out.grijs = 'Minder dan ' + MIN_ORDERS + ' orders: te weinig om te beoordelen.'; }
    else if (d.kind === 'ratio' && now.noemer < MIN_DENOMINATOR) { out.oordeel = 'te_weinig'; out.grijs = 'Minder dan ' + MIN_DENOMINATOR + ' ' + d.noemer + ': te weinig om te beoordelen.'; }
    else out.oordeel = 'beoordeeld';

    /* Target realisation and the deviation from the target: only for a figure that may be shown, against a target that exists. */
    if (now.waarde !== null && out.targetNu > 0) {
      out.pct = now.waarde / out.targetNu;
      out.realisatie = out.pct;
      out.afwijking = d.unit === 'pct' ? { soort: 'punt', waarde: Math.round((now.waarde - out.targetNu) * 10) / 10 } : { soort: 'pct', waarde: Math.round((now.waarde / out.targetNu - 1) * 100) };
    }
    if (out.oordeel === 'beoordeeld') out.status = status(out.pct);

    if (p.key === 'maand' && (key === 'googleKlikken' || key === 'bezoeken') && now.waarde !== null && now.compleet && Number(through.slice(8)) >= FORECAST_FROM_DAY) {
      out.prognose = Math.round((now.waarde / Number(through.slice(8))) * dim(through.slice(0, 7)));
    }

    /* Compare equal stretches only: sales exist per month, so only whole periods. */
    const before = now.waarde !== null && now.compleet && !now.onvolledig && (!isMonthly(key) || p.end >= p.fullEnd) ? (isMonthly(key) ? previous(p, through) : w.prev) : null;
    if (before) {
      const prev = value(m, key, before.start, before.end);
      if (prev.waarde !== null && prev.compleet && !prev.onvolledig) {
        out.vorige = { waarde: prev.waarde, start: before.start, end: before.end };
        out.ontwikkeling = development(key, now.waarde, prev.waarde);
      }
    }
    return out;
  }

  /* How many days a source is behind `today` (an Amsterdam date); null without data. */
  function behind(m, source, today) {
    const last = m.range[source] && m.range[source].last;
    return last ? daysBetween(last, today) - 1 : null;
  }

  /* How old the daily file and the Studio's copy are, in hours, and whether that is more than a normal gap between runs.
   * The file is made at about 04:17 and 14:17 and copied at 07:03 and 17:03 (Amsterdam); the longest normal wait is the night. */
  const FRESH = { fileHours: 20, copyHours: 16 };
  function freshness(made, copied, nowMs) {
    const age = (iso) => { const t = iso ? Date.parse(iso) : NaN; return Number.isFinite(t) && Number.isFinite(nowMs) ? Math.max(0, (nowMs - t) / 3600000) : null; };
    const file = age(made), copy = age(copied);
    const late = [];
    if (file === null) late.push('onbekend');
    else if (file > FRESH.fileHours) late.push('bestand');
    if (copy !== null && copy > FRESH.copyHours) late.push('kopie');
    return { fileHours: file, copyHours: copy, stale: late.length > 0, late };
  }

  /* The last 14 full days against the 14 before; daily sources only. */
  function trend14(m, key) {
    const source = DEFS[key].source;
    if (source !== 'sessies' && source !== 'google') return null;
    const last = m.range[source].last;
    if (!last) return null;
    const nu = value(m, key, addDays(last, -13), last);
    const ervoor = value(m, key, addDays(last, -27), addDays(last, -14));
    if (nu.waarde === null || ervoor.waarde === null || !nu.compleet || !ervoor.compleet) return null;
    return { nu: nu.waarde, ervoor: ervoor.waarde, tot: last };
  }

  const NO_CONCLUSION = 'Er is onvoldoende data beschikbaar om een betrouwbare conclusie te trekken.';

  /* Rules only: the largest shortfall and the largest overshoot among the cards that have a colour. */
  function analysis(cards) {
    const judged = cards.filter((c) => c.status !== 'grijs' && c.pct !== null);
    if (!judged.length) return { afwijking: null, positief: null, tekst: NO_CONCLUSION };
    const sorted = judged.slice().sort((a, b) => a.pct - b.pct);
    const low = sorted[0].pct < 1 ? sorted[0] : null;
    const top = sorted.at(-1);
    return { afwijking: low, positief: top.pct >= 1 ? top : null, tekst: '' };
  }

  /* Per month: the actual value and the targets, for the one growth chart. */
  function series(m, targets, key, months) {
    return months.map((mo) => {
      const [y, i] = parts(mo + '-01');
      const start = monthStart(y, i);
      const end = monthEnd(y, i);
      const v = m.tot && start <= m.tot ? value(m, key, start, minDate(end, m.tot)) : null;
      return {
        maand: mo,
        waarde: v ? v.waarde : null,
        deels: v ? v.waarde !== null && (!v.compleet || v.onvolledig || !v.tot || v.tot < end) : false,
        primair: targetField(targets, key, [mo], 'primair'),
        vloer: targetField(targets, key, [mo], 'vloer'),
        ambitie: targetField(targets, key, [mo], 'ambitie'),
      };
    });
  }

  window.JhsKpi = {
    DEFS, PRIMARY, TARGETABLE, PARTNERS, PERIODS, DAY_COLUMNS, NO_CONCLUSION, MIN_ORDERS, MIN_DENOMINATOR,
    period, previous, windowFor, isMonthly, monthsIn, addDays, model, value, valueRaw, gateOf, BLOCKED, evaluate, trend14, analysis, series, targetRange, nextTarget, development, behind, freshness, FRESH, OORDEEL, ROLLING,
    latestTargets, newVersion, targetField, targetToDate, status,
  };
})();
