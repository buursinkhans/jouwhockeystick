/*
 * Tab "KPI" of the Marketingstudio (decision log 2026-11-27): draws what
 * social/studio/kpi.js calculates. It opens nothing itself: the daily figures
 * come from the tab Vandaag (window.jhsCijfers) and the sales figures from the
 * tab Verkoop (window.jhsVerkoop). The only thing it stores is a new version of
 * the targets, and only when the owner presses save.
 */
(() => {
  'use strict';
  const K = window.JhsKpi;
  const O = window.JhsOverview;
  const statusEl = document.getElementById('kp-status');
  const bar = document.getElementById('kp-bar');
  const body = document.getElementById('kp-body');
  const targetBox = document.getElementById('kp-targets');
  if (!K || !statusEl || !body) return;

  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const nf = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 1 });
  const eur = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR' });
  const day = (iso) => (iso ? new Date(iso + 'T12:00:00Z').toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : '–');
  const monthName = (mo, long) => new Date(mo + '-15T12:00:00Z').toLocaleDateString('nl-NL', { month: long ? 'long' : 'short', year: long ? 'numeric' : undefined, timeZone: 'UTC' });
  const show = (key, v) => {
    if (v === null || v === undefined) return '–';
    const unit = K.DEFS[key].unit;
    return unit === 'eur' ? eur.format(v) : unit === 'pct' ? nf1.format(v) + '%' : unit === 'pos' ? nf1.format(v) : nf.format(v);
  };

  const TABS = { overzicht: 'Overzicht', traffic: 'Traffic', engagement: 'Engagement', conversie: 'Conversie', omzet: 'Omzet' };
  const ROWS = {
    traffic: ['googleKlikken', 'vertoningen', 'googleCtr', 'googlePositie', 'bezoeken', 'top10', 'top3', 'top20'],
    engagement: ['vergelijker', 'wijzerStart', 'wijzerVoltooid', 'resultaatCtr'],
    conversie: ['partnerCtr', 'sessiesMetKlik', 'partnerKlikken', 'netwerkKlikken', 'verkopen', 'partnerConversie', 'affiliateConversie', 'websiteConversie'],
    omzet: ['affiliateOmzet', 'winkelomzet', 'orderwaarde', 'commissie', 'commissiePerVerkoop', 'omzetPer1000', 'epc'],
  };
  const STATUS = { groen: 'Op schema', oranje: 'Net onder target', rood: 'Achter op target' };
  const PLACES = { stickwijzer: 'Stickwijzer', productpagina: 'Productpagina', catalogus: 'Catalogus', vergelijk: 'Vergelijken', zaalkeuze: 'Zaalkeuze', schoenpagina: 'Schoenpagina', schoenencatalogus: 'Schoenencatalogus', schoenwijzer: 'Schoenenwijzer', blackfriday: 'Black Friday', versus: 'Reeksvergelijking', artikel: 'Artikel', compare_table: 'Stickpagina: vergelijkingsblok', card_chips: 'Productkaart: winkelknop', actie_link: 'Actiepagina van een winkel' };
  const SHOPS = { bolcom: 'bol.com', passasports: 'PassaHockey', plutosport: 'Plutosport', hockeycity: 'HockeyCity', daka: 'Daka', jumbosports: 'Jumbo Sports', decathlon: 'Decathlon' };

  let tab = 'overzicht';
  let periodKind = 'maand';
  let chartKey = 'googleKlikken';
  let targets = null;
  let versions = [];
  let targetNote = 'Targets laden…';
  let db = null;
  let isOwner = false;
  let formMonth = null;
  let formOpen = false;
  let formMessage = '';

  /* The view state for the review section (kpi-review-tab.js): it follows the tab and the central period choice, and can set the period. */
  window.JhsKpiView = { getTab: () => tab, getPeriod: () => periodKind, getTargets: () => targets, setPeriod: (kind) => { if (K.PERIODS[kind]) { periodKind = kind; render(); } } };

  const yesterday = () => K.addDays(new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' }), -1);

  const chips = (name, options, current) =>
    '<div class="chips" role="group" aria-label="' + esc(name) + '">' +
    Object.entries(options).map(([k, v]) => '<button type="button" class="chip" data-' + (name === 'Onderdeel' ? 'tab' : name === 'Periode' ? 'period' : 'chart') + '="' + esc(k) + '" aria-pressed="' + (k === current) + '">' + esc(v) + '</button>').join('') +
    '</div>';

  /* Three different things, never mixed up: development against the previous period, achievement of the target, deviation from the target. */
  const signed = (v) => (v > 0 ? '+' : '') + nf1.format(v);
  function developmentText(o) {
    if (!o) return '–';
    if (o.soort === 'gelijk') return 'gelijk';
    if (o.soort === 'nieuw') return 'nieuw (vorige periode 0)';
    if (o.soort === 'punt') return signed(o.waarde) + ' procentpunt';
    if (o.soort === 'plaatsen') return signed(o.waarde) + ' plaatsen';
    return signed(o.waarde) + '%';
  }
  const deviationText = (o) => (o ? (o.soort === 'punt' ? signed(o.waarde) + ' procentpunt' : signed(o.waarde) + '%') : '–');
  const realisationText = (c) => (c.realisatie === null ? '–' : Math.round(c.realisatie * 100) + '%');
  const range = (r) => (r ? day(r.start) + ' t/m ' + day(r.end) : '');

  const badge = (c) => (c.oordeel === 'beoordeeld'
    ? '<span class="pill st-' + c.status + '">' + STATUS[c.status] + '</span>'
    : '<span class="pill st-grijs" title="' + esc(c.grijs) + '">' + esc(K.OORDEEL[c.oordeel] || c.oordeel) + '</span>');

  /* The target as the owner set it: shown whatever the validation says, and never invented. */
  function targetLine(c) {
    if (c.targetNu === null) {
      const n = c.volgendeTarget;
      return 'Geen target ingesteld voor deze periode.' + (n && n.primair !== null ? ' Eerstvolgende target: ' + monthName(n.maand, true) + ', ' + show(c.key, n.primair) + '.' : '');
    }
    const sum = K.DEFS[c.key].kind === 'som';
    let t = sum ? 'Target t/m ' + day(c.tot) + ': ' + show(c.key, c.targetNu) + (c.target !== null && c.target !== c.targetNu ? ' van ' + show(c.key, c.target) : '') + ' (tijdsevenredig deel van het maandtarget)' : 'Target: ' + show(c.key, c.targetNu) + ' (niveau, niet tijdsevenredig)';
    if (c.vloerNu !== null) t += ' · ondergrens ' + show(c.key, c.vloerNu);
    return t;
  }

  function card(m, p, key) {
    const c = K.evaluate(m, targets, key, p);
    const trend = K.trend14(m, key);
    const lines = [targetLine(c)];
    if (c.realisatie !== null) lines.push('Targetrealisatie ' + realisationText(c) + ' · afwijking van het target ' + deviationText(c.afwijking));
    if (c.waarde === null) lines.push(c.grijs || c.reden);
    else if (c.oordeel !== 'beoordeeld' && c.targetNu !== null) lines.push(c.grijs);
    if (c.waarde !== null && c.reden) lines.push(c.reden);
    if (c.vorige) lines.push('Ontwikkeling tegen ' + range(c.vorige) + ' (' + show(key, c.vorige.waarde) + '): ' + developmentText(c.ontwikkeling));
    if (trend) lines.push('Laatste 14 dagen ' + show(key, trend.nu) + ', de 14 ervoor ' + show(key, trend.ervoor));
    if (c.prognose !== null) lines.push('Prognose maandeinde, rechtgetrokken: ' + show(key, c.prognose));
    return {
      c,
      html: '<div class="kpi kp-card"><span class="k-lbl">' + esc(K.DEFS[key].naam) + '</span><span class="k-val">' + esc(show(key, c.waarde)) + '</span><span>' + badge(c) + '</span>' +
        lines.filter(Boolean).map((l) => '<span class="k-cmp">' + esc(l) + '</span>').join('') +
        '<span class="kp-src">' + esc(K.DEFS[key].source === 'verkoop' ? 'Partnerrapporten, voorlopig' : K.DEFS[key].source === 'google' ? 'Google' : 'PostHog') + (c.periode ? ' · ' + esc(range(c.periode)) : '') + '</span></div>',
    };
  }

  function chart(m) {
    const months = K.monthsIn('2026-10-01', '2027-12-31');
    const s = K.series(m, targets, chartKey, months);
    const max = Math.max(1, ...s.flatMap((x) => [x.waarde || 0, x.primair || 0, x.vloer || 0, x.ambitie || 0]));
    /* Drawn at the width it gets, so the labels keep their size on a phone and on a wide screen. */
    const W = Math.max(300, (body.clientWidth || 600) - 34), H = 220, base = H - 24, slot = W / months.length;
    const every = slot >= 36 ? 1 : slot >= 22 ? 2 : 3;
    const y = (v) => base - (v / max) * (base - 14);
    const mark = (x, v, cls) => (v === null ? '' : '<line class="' + cls + '" x1="' + (x + 3) + '" x2="' + (x + slot - 3) + '" y1="' + y(v) + '" y2="' + y(v) + '"/>');
    const svg = s.map((r, i) => {
      const x = i * slot;
      const title = monthName(r.maand, true) + ': ' + (r.waarde === null ? 'geen cijfers' : show(chartKey, r.waarde) + (r.deels ? ' (nog niet de hele maand)' : '')) + (r.primair === null ? '' : ', target ' + show(chartKey, r.primair));
      return '<g><title>' + esc(title) + '</title><rect class="hit" x="' + x + '" y="0" width="' + slot + '" height="' + base + '"/>' +
        (r.waarde === null ? '' : '<rect class="act' + (r.deels ? ' part' : '') + '" x="' + (x + slot * 0.22) + '" y="' + y(r.waarde) + '" width="' + slot * 0.56 + '" height="' + Math.max(0, base - y(r.waarde)) + '"/>') +
        mark(x, r.ambitie, 'amb') + mark(x, r.vloer, 'low') + mark(x, r.primair, 'aim') +
        (i % every === 0 ? '<text x="' + (x + slot / 2) + '" y="' + (H - 8) + '">' + esc(monthName(r.maand).replace('.', '')) + '</text>' : '') + '</g>';
    }).join('');
    const options = Object.fromEntries(K.PRIMARY.map((k) => [k, K.DEFS[k].naam]));
    return '<div class="td-card kp-wide"><h3>Groei tegen plan</h3>' + chips('Grafiek', options, chartKey) +
      '<svg class="kp-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(K.DEFS[chartKey].naam + ' per maand, werkelijk en target') + '"><text class="max" x="0" y="11">' + esc(show(chartKey, max)) + '</text><line class="axis" x1="0" x2="' + W + '" y1="' + base + '" y2="' + base + '"/>' + svg + '</svg>' +
      '<span class="sub">Balk: werkelijk (licht: maand nog niet compleet). Doorgetrokken streep: target. Gestreept: ondergrens. Gestippeld: ambitie.</span>' +
      '<details><summary>Als tabel</summary><table class="td-table"><thead><tr><th>Maand</th><th class="n">Werkelijk</th><th class="n">Ondergrens</th><th class="n">Target</th><th class="n">Ambitie</th></tr></thead><tbody>' +
      s.map((r) => '<tr><td>' + esc(monthName(r.maand, true)) + '</td><td class="n">' + esc(show(chartKey, r.waarde)) + (r.deels ? ' *' : '') + '</td><td class="n">' + esc(show(chartKey, r.vloer)) + '</td><td class="n">' + esc(show(chartKey, r.primair)) + '</td><td class="n">' + esc(show(chartKey, r.ambitie)) + '</td></tr>').join('') +
      '</tbody></table></details></div>';
  }

  function analysisCard(cards) {
    const a = K.analysis(cards);
    const say = (c) => K.DEFS[c.key].naam + ': ' + show(c.key, c.waarde) + ' tegen ' + show(c.key, c.targetNu) + ' (' + Math.round(c.pct * 100) + '% van het target, t/m ' + day(c.tot) + ').';
    let h = '<div class="td-card"><h3>Analyse</h3><span class="sub">Vaste rekenregels, alleen over beoordeelde kaarten</span>';
    if (a.tekst) h += '<p>' + esc(a.tekst) + '</p>';
    if (a.afwijking) h += '<p><b>Grootste afwijking.</b> ' + esc(say(a.afwijking)) + '</p>';
    if (a.positief) h += '<p><b>Sterkste punt.</b> ' + esc(say(a.positief)) + '</p>';
    if (!a.tekst && !a.afwijking) h += '<p>Alle beoordeelde KPI\'s liggen op of boven het target.</p>';
    return h + '</div>';
  }

  /*
   * Freshness per source (acceptance test 2026-12-07). A successful workflow does not mean the Studio is up to date: the
   * figures travel from the source to the daily file, from there to a copy in the Studio, and only then are drawn.
   * Four things per source: the last measuring day, when the file was made, when the Studio's copy was made, and what is behind.
   */
  const stamp = (iso) => (iso ? new Date(iso).toLocaleString('nl-NL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' }) : 'onbekend');
  /* A clear warning when the daily file or the Studio's copy is older than a normal gap between runs (2026-12-07). */
  function staleNotice(f) {
    const fr = K.freshness(f.c && f.c.gemaakt, f.kopie, Date.now());
    if (!fr.stale) return '';
    const hours = (n) => (n === null ? 'onbekend' : n < 1.5 ? 'minder dan 2 uur' : 'ongeveer ' + Math.round(n) + ' uur');
    return '<div class="td-card kp-warn" role="status"><h3>Let op: deze cijfers zijn niet van vandaag</h3><span class="sub">' +
      'Het bestand met de cijfers is gemaakt op ' + esc(stamp(f.c && f.c.gemaakt)) + ' (' + esc(hours(fr.fileHours)) + ' geleden)' +
      (f.kopie ? ' en de kopie in de Studio op ' + esc(stamp(f.kopie)) + '.' : '.') +
      ' Normaal komt er twee keer per dag een nieuwe kopie. Een of meer dagen kunnen dus ontbreken, vooral de laatste. ' +
      'Een run die u zelf start, staat pas na de eerstvolgende kopie (07:03 of 17:03) in de Studio.</span></div>';
  }

  function dataCard(m, p, f) {
    let technisch = 0, buiten = 0;
    for (const [date, row] of m.days) {
      if (date >= p.start && date <= p.end) { technisch += row.technisch; buiten += row.buitenEuropa; }
    }
    const today = K.addDays(yesterday(), 1);
    const gemaakt = f && f.c && f.c.gemaakt;
    const late = (src) => { const n = K.behind(m, src, today); return n === null ? 'ontbreekt' : n <= 1 ? 'actueel' : n + ' dagen achter'; };
    const copy = f && f.kopie ? stamp(f.kopie) : 'onbekend';
    const inz = f && f.c && f.c.inzicht && f.c.inzicht.ok ? f.c.inzicht.value : null;
    const rows = [
      ['PostHog', m.range.sessies.last ? day(m.range.sessies.last) : 'ontbreekt', stamp(gemaakt), copy, late('sessies')],
      ['Google Search Console', m.range.google.last ? day(m.range.google.last) : 'ontbreekt', stamp(gemaakt), copy, late('google') + ' (loopt van zichzelf ongeveer drie dagen achter)'],
      ['Wekelijkse analyses', inz && inz.periode ? day(inz.periode.end) : 'niet opgehaald', inz ? stamp(inz.gemaakt) : 'onbekend', copy, 'eigen analyseperiode, niet die van de periodeknop'],
      ['Partnerrapporten', m.salesRead ? 'per kalendermaand' : 'niet geopend', m.salesRead ? stamp(m.salesRead) : 'onbekend', 'onbekend', 'drie keer per dag'],
    ];
    return '<div class="td-card"><h3>Stand van de data</h3><table class="td-table"><thead><tr><th>Bron</th><th>Laatste meetdag</th><th>Bestand gemaakt</th><th>Kopie in de Studio</th><th>Stand</th></tr></thead><tbody>' +
      rows.map((r) => '<tr>' + r.map((v) => '<td>' + esc(v) + '</td>').join('') + '</tr>').join('') + '</tbody></table>' +
      m.errors.map((e) => '<p class="vk-err">' + esc(e.bron + ' niet gelezen: ' + e.reden) + '</p>').join('') +
      '<span class="sub">De geplande taak Dagbericht zet het bestand twee keer per dag (07:03 en 17:03) in de Studio. Een workflow die u zelf start, staat pas na de eerstvolgende kopie in de Studio.</span>' +
      (m.days.size ? '<span class="sub">Niet meegeteld in deze periode: ' + nf.format(technisch) + ' bezoeken met kenmerken van een bot, ' + nf.format(buiten) + ' van buiten Europa.</span>' : '') +
      '</div>';
  }

  function kpiTable(m, p, keys, title) {
    const rows = keys.map((key) => {
      const c = K.evaluate(m, targets, key, p);
      const targetable = K.TARGETABLE.includes(key);
      const differs = c.periode && (c.periode.start !== p.start || c.periode.end !== p.end);
      const note = [c.waarde === null ? c.grijs || c.reden : c.reden, c.waarde !== null && c.oordeel !== 'beoordeeld' && c.targetNu !== null ? c.grijs : '', differs ? 'Gerekend over ' + range(c.periode) : '', c.periodeNota && c.waarde !== null ? c.periodeNota : ''].filter(Boolean).map((t) => t.replace(/\.$/, '')).filter((t, i, all) => all.indexOf(t) === i).join('. ');
      const targetCell = !targetable ? '<span class="sub">geen target mogelijk</span>' : c.targetNu === null ? '<span class="sub">Geen target ingesteld</span>' + (c.volgendeTarget && c.volgendeTarget.primair !== null ? '<span class="sub">Volgend: ' + esc(monthName(c.volgendeTarget.maand, false) + ' ' + c.volgendeTarget.maand.slice(0, 4) + ': ' + show(key, c.volgendeTarget.primair)) + '</span>' : '') : esc(show(key, c.targetNu));
      return '<tr><td class="q">' + esc(K.DEFS[key].naam) + (note ? '<br><span class="sub">' + esc(note) + '</span>' : '') + '</td>' +
        '<td class="n">' + esc(show(key, c.waarde)) + '</td><td class="n">' + targetCell + '</td>' +
        '<td class="n">' + esc(c.vorige ? show(key, c.vorige.waarde) : '–') + '</td>' +
        '<td class="n">' + esc(c.vorige ? developmentText(c.ontwikkeling) : '–') + '</td>' +
        '<td class="n">' + esc(realisationText(c)) + '</td>' +
        '<td>' + badge(c) + '</td></tr>';
    }).join('');
    return '<div class="td-card kp-wide"><h3>' + esc(title) + '</h3><span class="sub">Periode ' + esc(p.label.toLowerCase()) + ': ' + esc(range(p)) + '. Ontwikkeling is het verschil met de vorige vergelijkbare periode; targetrealisatie is werkelijk gedeeld door het target. Dat zijn twee verschillende berekeningen.</span><table class="td-table"><thead><tr><th>KPI</th><th class="n">Werkelijk</th><th class="n">Target</th><th class="n">Vorige periode</th><th class="n">Ontwikkeling</th><th class="n">Realisatie</th><th>Status</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  const definitions = (keys) =>
    '<details class="td-card kp-wide"><summary>Definities</summary>' +
    keys.map((k) => {
      const d = K.DEFS[k];
      return '<p><b>' + esc(d.naam) + '.</b> ' + esc('Formule: ' + d.formule + '. Bron: ' + d.bron + '. Ververst: ' + d.frequentie + ' door ' + d.eigenaar + '. ' + d.aannames + ' Beperking: ' + d.beperkingen) + '</p>';
    }).join('') + '</details>';

  function groupCard(title, sub, rows, name) {
    if (!rows || !rows.length) return '<div class="td-card"><h3>' + esc(title) + '</h3><span class="sub">Nog niets.</span></div>';
    const clicks = 'klikken' in rows[0];
    return '<div class="td-card"><h3>' + esc(title) + '</h3><span class="sub">' + esc(sub) + '</span><table class="td-table"><thead><tr><th></th>' +
      (clicks ? '<th class="n">Klikken</th>' : '<th class="n">Bezoeken</th><th class="n">Met klik</th>') + '</tr></thead><tbody>' +
      rows.map((r) => '<tr><td class="q">' + esc(name ? name(r.key) : r.key) + '</td>' +
        (clicks ? '<td class="n">' + nf.format(r.klikken) + '</td>' : '<td class="n">' + nf.format(r.sessies) + '</td><td class="n">' + nf.format(r.metKlik) + '</td>') + '</tr>').join('') +
      '</tbody></table></div>';
  }

  function partnerCard(m, p) {
    if (p.rolling) return '<div class="td-card kp-wide"><h3>Per partner en maand</h3><span class="sub">De partnerrapporten komen per kalendermaand. De periodeknop "' + esc(p.label.toLowerCase()) + '" geldt hier niet: kies een maand, kwartaal of Jaar tot nu.</span></div>';
    const months = p.months.filter((mo) => m.sales.has(mo));
    if (!months.length) {
      return '<div class="td-card kp-wide"><h3>Per partner en maand</h3><span class="sub">' + (m.sales.size ? 'Geen verkoopcijfers in deze periode.' : 'Open de verkoopcijfers op het tabblad <a href="#verkoop">Verkoop</a>.') + '</span></div>';
    }
    const cell = (v, f) => '<td class="n">' + (typeof v === 'number' ? esc(f.format(v)) : '–') + '</td>';
    const rows = months.flatMap((mo) =>
      Object.entries(m.sales.get(mo).partners).map(([id, v]) =>
        '<tr><td class="q">' + esc(monthName(mo, true)) + '</td><td class="q">' + esc(K.PARTNERS[id] || id) + '</td>' +
        (v && !('fout' in v) ? cell(v.kliks, nf) + cell(v.orders, nf) + cell(v.omzet, eur) + cell(v.commissie, eur) : '<td colspan="4" class="na">niet gelezen</td>') + '</tr>'));
    return '<div class="td-card kp-wide"><h3>Per partner en maand</h3><span class="sub">Voorlopig: goedgekeurd en nog te beoordelen samen, afgewezen orders niet.</span><table class="td-table"><thead><tr><th>Maand</th><th>Partner</th><th class="n">Kliks</th><th class="n">Orders</th><th class="n">Orderwaarde</th><th class="n">Commissie</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
  }

  /* ---- Management Overview (opdracht 05) ---- */
  const openRows = {};
  const BRON = { posthog: 'PostHog', 'search-console': 'Google Search Console', bing: 'Bing', 'affiliate-netwerken': 'Affiliatenetwerken', metricool: 'Metricool', 'simple-analytics': 'Simple Analytics' };
  const fmt = (r, v) => {
    if (v === null || v === undefined) return '–';
    return r.eenheid === 'eur' ? eur.format(v) : r.eenheid === 'pct' ? nf1.format(v) + '%' : nf.format(v);
  };
  const changeText = (r) => {
    if (!r.verschil) return r.waarde === null ? '' : 'geen vergelijking';
    if (r.verschil.soort === 'nieuw') return 'nieuw';
    const sign = r.verschil.waarde > 0 ? '+' : '';
    return r.verschil.soort === 'punt' ? sign + nf1.format(r.verschil.waarde) + ' punt' : sign + r.verschil.waarde + '%';
  };
  function spark(points) {
    const real = points.filter((x) => x !== null);
    if (real.length < 2) return '<svg class="ov-spark" aria-hidden="true"></svg>';
    const min = Math.min(...real);
    const max = Math.max(...real);
    const x = (i) => (i / (points.length - 1)) * 86 + 1;
    const y = (v) => (max === min ? 12 : 22 - ((v - min) / (max - min)) * 20);
    const segments = [];
    let cur = [];
    points.forEach((v, i) => { if (v === null) { if (cur.length) segments.push(cur); cur = []; } else cur.push(x(i).toFixed(1) + ',' + y(v).toFixed(1)); });
    if (cur.length) segments.push(cur);
    return '<svg class="ov-spark" viewBox="0 0 88 24" aria-hidden="true">' + segments.map((s) => '<polyline points="' + s.join(' ') + '"/>').join('') + '</svg>';
  }
  function overviewRow(r) {
    const hidden = r.waarde === null;
    const value = hidden ? '<span class="ov-val na">' + esc(r.poort || r.reden || 'Geen gegevens') + '</span>' : '<span class="ov-val">' + esc(fmt(r, r.waarde)) + (r.noemer !== null && r.teller !== null ? '<span class="sub">' + esc(nf.format(r.teller) + ' van ' + nf.format(r.noemer)) + '</span>' : '') + '</span>';
    const source = r.definitie ? (BRON[r.definitie.bron] || r.definitie.bron) : '';
    const sub = [source, r.peildatum ? 'stand ' + day(r.peildatum) : ''].filter(Boolean).join(' · ');
    const cover = r.dekking ? '<span class="pill">' + r.dekking.winkelsMet + ' van ' + r.dekking.winkelsTotaal + ' winkels met status</span>' + ((r.actualiteit || []).length && hidden ? '<span class="pill">Niet volledig actueel</span>' : '') : '';
    const labels = r.labels.map((l) => '<span class="pill">' + esc(l) + '</span>').join('') + cover;
    const d = r.definitie;
    const detail = '<div class="ov-detail">' +
      (r.reden ? '<span>' + esc(r.reden) + '</span>' : '') +
      (r.periode ? '<span><b>Periode:</b> ' + esc(range(r.periode)) + (r.vorigePeriode && r.vorige !== null ? ' · <b>Vergeleken met:</b> ' + esc(range(r.vorigePeriode)) : '') + '</span>' : '') +
      (r.vorige !== null ? '<span><b>Vorige periode:</b> ' + esc(fmt(r, r.vorige)) + (r.verschil ? ' · <b>Ontwikkeling:</b> ' + esc(changeText(r)) + ' (verschil met de vorige periode, geen vergelijking met een target)' : '') + '</span>' : '') +
      (d ? '<span><b>Teller:</b> ' + esc(d.teller) + '</span><span><b>Noemer:</b> ' + esc(d.noemer) + '</span><span><b>Beperkingen:</b> ' + esc(d.beperkingen) + '</span><span><b>Definitie:</b> ' + esc(d.versie) + ' · ' + esc(r.id) + ' · bijgewerkt ' + esc(d.frequentie) + '</span>' : '') +
      (r.opmerking ? '<span><b>Validatie:</b> ' + esc(r.opmerking) + '</span>' : '') +
      (r.dekking && r.dekking.zonder.length ? '<span><b>Zonder status:</b> ' + esc(r.dekking.zonder.join(', ')) + '</span>' : '') +
      ((r.actualiteit || []).length ? '<span><b>Niet volledig actueel:</b> ' + esc(r.actualiteit.map((x) => x.naam + ' (laatste succes ' + (x.laatsteSucces || 'onbekend') + ')').join('; ')) + '. De vorige betrouwbare gegevens blijven staan, maar zijn niet volledig actueel.</span>' : '') +
      '</div>';
    return '<details class="ov-item" data-row="' + esc(r.id) + '"' + (openRows[r.id] ? ' open' : '') + '><summary><span class="ov-name"><b>' + esc(r.naam) + '</b><span class="sub">' + esc(sub) + '</span></span>' + value + '<span class="ov-delta">' + esc(changeText(r)) + '</span>' + spark(r.trend) + '<span class="ov-labels">' + labels + '</span></summary>' + detail + '</details>';
  }
  function overviewBlock(c, v) {
    const today = K.addDays(yesterday(), 1);
    const o = O.overview(c, v, periodKind, today);
    return '<div class="ov">' + o.groepen.map((g) => '<h3>' + esc(g.naam) + '</h3>' + g.rijen.map(overviewRow).join('')).join('') + '</div>';
  }
  function qualityBlock(c, v) {
    const q = O.quality(c, v, K.addDays(yesterday(), 1));
    const mm = (q.meetmomenten || []).map((x) => '<tr><td class="q">Fase ' + esc(x.fase) + ': ' + esc(x.onderdeel) + '</td><td>' + esc(x.livegang || 'nog niet vastgesteld') + '</td><td>' + esc(x.eersteEvent || 'nog niet vastgesteld') + '</td><td>' + esc(x.eersteVolleDag || 'nog niet vastgesteld') + '</td></tr>').join('');
    const verkeer = q.verkeer ? nf.format(q.verkeer.relevant) + ' relevante sessies; buiten het filter: ' + nf.format(q.verkeer.technisch) + ' technisch, ' + nf.format(q.verkeer.buitenEuropa) + ' buiten Europa (' + nf1.format(q.verkeer.aandeelUitgesloten * 100) + '%). Gefilterde sessies zijn geen bewezen menselijke bezoekers.' : 'Geen verkeerscijfers.';
    const val = (o) => nf.format(o.gevalideerd) + ' gevalideerd, ' + nf.format(o.bestaand) + ' bestaand, ' + nf.format(o.uitgevoerd) + ' uitgevoerd, ' + nf.format(o.niet_gevalideerd) + ' niet gevalideerd';
    return '<details class="td-card kp-wide"><summary><b>Datakwaliteit</b> · ' + esc(q.bronnen.filter((b) => b.status === 'mislukt' || b.status === 'verouderd').length ? 'aandacht nodig' : 'geen meldingen') + '</summary>' +
      '<table class="td-table"><thead><tr><th>Bron</th><th>Stand</th><th>Toelichting</th></tr></thead><tbody>' + q.bronnen.map((b) => '<tr><td class="q">' + esc(b.bron) + '</td><td>' + esc(b.status) + '</td><td>' + esc(b.detail) + '</td></tr>').join('') + '</tbody></table>' +
      '<span class="sub">' + esc(verkeer) + '</span>' +
      '<span class="sub">KPI\'s: ' + esc(val(q.validatie.kpis)) + '. Queries: ' + esc(val(q.validatie.queries)) + '. Een dag zonder winkelklikken of vertoningen is niet automatisch een meetfout; een gemeten nul, geen gegevens, nog niet opgehaald, niet gevalideerd en onvoldoende waarnemingen worden apart genoemd.</span>' +
      '<table class="td-table"><thead><tr><th>Wijziging</th><th>Livegang</th><th>Eerste waargenomen event</th><th>Eerste volledige meetdag</th></tr></thead><tbody>' + mm + '</tbody></table>' +
      '<span class="sub">' + esc(q.volume) + '</span></details>';
  }
  /* The status table of the transaction register. Used by the technical view, and by the Omzet tab only when AFF-01 may be shown. */
  function statusTableHtml(p) {
    const row = (label, t) => '<tr><td class="q">' + esc(label) + '</td><td class="n">' + nf.format(t.aantal) + '</td><td class="n">' + nf.format(t.bestellingen) + '</td><td class="n">' + (t.commissie === null ? '–' : eur.format(t.commissie)) + '</td><td class="n">' + (t.commissieOnbekend ? nf.format(t.commissieOnbekend) + ' zonder bedrag' : '') + '</td></tr>';
    const n = p.now;
    return '<table class="td-table"><thead><tr><th>Status</th><th class="n">Transacties (regels)</th><th class="n">Bestellingen</th><th class="n">Commissie</th><th class="n"></th></tr></thead><tbody>' +
      row('Geregistreerd', n.geregistreerd) + row('In afwachting', n.in_afwachting) + row('Goedgekeurd', n.goedgekeurd) + row('Afgekeurd', n.afgekeurd) + row('Onbekende status', n.onbekend) +
      row('Uitbetaald (alleen waar het netwerk meldt dat het is betaald)', n.uitbetaald) + row('Betaalproces gestart, nog niet uitbetaald (bol.com: goedgekeurd voor uitbetaling)', n.betaalprocesGestart || { aantal: 0, bestellingen: 0, commissie: null, commissieOnbekend: 0 }) +
      row('Negatieve correcties (geen verkoop; het bedrag zit in de status)', n.correcties || { aantal: 0, bestellingen: 0, commissie: null, commissieOnbekend: 0 }) +
      '</tbody></table>';
  }
  function coverageLine(p, v) {
    const dk = p.dekking;
    const stale = O.networkFreshness(v, K.addDays(yesterday(), 1));
    return '<span class="sub">Dekking: ' + dk.winkels.met.length + ' van ' + dk.winkels.totaal + ' winkels met status per transactie' + (dk.winkels.zonder.length ? ' (zonder: ' + esc(dk.winkels.zonder.join(', ')) + ')' : '') + '; ' + (dk.transacties.aandeel === null ? 'geen transacties' : nf1.format(dk.transacties.aandeel * 100) + '% van de transacties met bekende status') + '. ' + (dk.volledig ? '' : 'Gedeeltelijke netwerkdekking: dit is niet het volledige resultaat. ') +
      (stale.length ? 'Niet volledig actueel: ' + esc(stale.map((x) => x.naam + ' (laatste succes ' + (x.laatsteSucces || 'onbekend') + ')').join('; ')) + '; de vorige betrouwbare gegevens blijven staan. ' : '') +
      'Een verkoop is een bestelling; een bestelling kan uit meer regels bestaan. Winkelomzet, affiliatecommissie en eigen omzet zijn drie verschillende zaken: de affiliatecommissie is onze eigen omzet; eigen productverkopen zijn er niet.</span>';
  }
  function affiliateCard(v) {
    const head = '<h3>Affiliate: transacties en commissie per status</h3>';
    if (!v) return '<div class="td-card kp-wide">' + head + '<span class="sub">Open de verkoopcijfers op het tabblad <a href="#verkoop">Verkoop</a>.</span></div>';
    const p = O.affiliatePeriods(v, periodKind);
    if (!p) return '<div class="td-card kp-wide">' + head + '<span class="sub">Nog geen transactieregister voor deze periode.</span></div>';
    const g = O.gate('AFF-01');
    const stand = '<span class="sub">Stand van ' + esc((v.affiliate.gemaakt || '').slice(0, 10)) + ', transacties geregistreerd van ' + esc(day(p.van)) + ' t/m ' + esc(day(p.tot)) + '. Goedgekeurd is niet hetzelfde als uitbetaald.</span>';
    if (!g.toont) return '<div class="td-card kp-wide">' + head + stand + '<span class="sub">' + esc(O.GATE_TEXT[g.state]) + ' De aantallen en bedragen staan alleen in de technische validatie onderaan het Overzicht.</span>' + coverageLine(p, v) + '</div>';
    return '<div class="td-card kp-wide">' + head + stand + statusTableHtml(p) + coverageLine(p, v) + '</div>';
  }

  /* ---- the weekly analyses (opdracht 05): tables from the sealed part `inzicht`, behind the validation gate ---- */
  const QUERY_TABS = {
    traffic: ['Q02'],
    engagement: ['Q05', 'Q06', 'F2', 'F3', 'Q03', 'Q04', 'Q07', 'Q08', 'Q09'],
    conversie: ['F1', 'F4', 'F5', 'F6', 'F7'],
    omzet: ['C02', 'C01', 'C03', 'C04', 'C05', 'C06', 'C09', 'C08', 'C07'],
  };
  const heading = (name) => String(name).replace(/_/g, ' ');
  const cellText = (v) => (v === null || v === undefined ? '–' : typeof v === 'number' ? (Number.isInteger(v) ? nf.format(v) : nf1.format(v)) : esc(v));
  const queryState = (id) => { const R = window.JhsRegistry; const reg = R && R.queries && R.queries[id]; return reg && reg.validatie ? reg.validatie.state : 'niet_gevalideerd'; };
  function queryTable(q, part, limit) {
    const rows = q.tabel.rijen.slice(0, limit);
    return '<table class="td-table"><thead><tr>' + q.tabel.kolommen.map((k) => '<th>' + esc(heading(k)) + '</th>').join('') + '</tr></thead><tbody>' + rows.map((r) => '<tr>' + r.map((v) => '<td>' + cellText(v) + '</td>').join('') + '</tr>').join('') + '</tbody></table>' +
      (q.tabel.rijen.length > rows.length ? '<span class="sub">Eerste ' + rows.length + ' van ' + q.tabel.rijen.length + ' rijen.</span>' : '');
  }
  /* A management table: only for a validated analysis. Anything else shows why it is empty and nothing numeric. */
  function insightPanel(c, id) {
    const R = window.JhsRegistry;
    const reg = R && R.queries && R.queries[id];
    if (!reg) return '';
    const state = queryState(id);
    const part = c && c.inzicht;
    const head = '<h3>' + esc(reg.titel) + '</h3><span class="sub">' + esc(reg.let_op) + '</span>';
    const wrap = (inner) => '<div class="td-card kp-wide">' + head + inner + '</div>';
    if (!part) return wrap('<span class="sub">Nog niet opgehaald: de wekelijkse analyse heeft nog niet gedraaid.</span>');
    if (!part.ok) return wrap('<span class="sub">Mislukt: ' + esc(part.reden) + '</span>');
    const q = part.value.queries[id];
    if (!q) return wrap('<span class="sub">Niet in de laatste wekelijkse run.</span>');
    if (!q.ok) return wrap('<span class="sub">Mislukt in de laatste run: ' + esc(q.reden) + '</span>');
    if (!O.SHOWS[state]) return wrap('<span class="sub">' + esc(O.GATE_TEXT[state]) + ' ' + esc(reg.validatie && reg.validatie.opmerking || '') + ' Het resultaat staat in de technische validatie onderaan het Overzicht.</span>');
    return wrap('<span class="sub">' + esc(day(q.periode.start)) + ' t/m ' + esc(day(q.periode.end)) + ' · gemaakt ' + esc(day((part.value.gemaakt || '').slice(0, 10))) + '</span>' + queryTable(q, part, 15));
  }
  const panels = (c, tab) => (QUERY_TABS[tab] || []).map((id) => insightPanel(c, id)).join('');

  /* Search terms in the top 3, 10 and 20 (weekly analysis, definition zoekterm-v1). Counts only once SEO-09..11 are validated; the unknown-term list is shown always, it is what the owner reviews. */
  function termsCard(c) {
    const part = c && c.inzicht;
    const head = '<h3>Zoektermen in de top</h3><span class="sub">Bron: Search Console, per zoekterm. Alleen termen die aantoonbaar over hockey of onze producten gaan; een algemeen merk of dubbelzinnige plaatsnaam telt niet zonder hockeycontext. Elke term telt één keer; de top is cumulatief (de top 10 omvat de top 3). Het eigen merk staat apart.</span>';
    const box = (inner) => '<div class="td-card kp-wide">' + head + inner + '</div>';
    if (!part) return box('<span class="sub">Nog niet opgehaald: de wekelijkse analyse heeft nog niet gedraaid.</span>');
    if (!part.ok) return box('<span class="sub">Mislukt: ' + esc(part.reden) + '</span>');
    const z = part.value.zoektermen;
    if (!z) return box('<span class="sub">Niet in de laatste wekelijkse run (de analyse bestond nog niet).</span>');
    if (!z.ok) return box('<span class="sub">Mislukt in de laatste run: ' + esc(z.reden) + '</span>');
    const w = z.waarde;
    const shown = ['top3', 'top10', 'top20'].every((k) => O.SHOWS[K.gateOf(k)]);
    const g = w.gemeten;
    const cov = w.dekking;
    const pct = cov.vertoningenTotaal ? nf1.format((cov.vertoningenTermen / cov.vertoningenTotaal) * 100) + '% van alle vertoningen' : 'totaal onbekend';
    const info = '<span class="sub">' + esc(day(w.van)) + ' t/m ' + esc(day(w.tot)) + ' (de laatste ' + 28 + ' beschikbare dagen, Google loopt ongeveer drie dagen achter) · drempel: minimaal ' + esc(w.drempel) + ' vertoningen · definitie ' + esc(w.definitie) + '</span>' +
      '<span class="sub">Dekking: ' + nf.format(cov.termen) + ' zoektermen gelezen (' + nf.format(cov.metDrempel) + ' boven de drempel), samen ' + esc(pct) + '. Het deel dat ontbreekt heeft drie aparte oorzaken: ' + (cov.afgekapt ? '<b>de lijst is afgekapt door de limiet van de API</b>' : 'de lijst is niet afgekapt door de API') + '; ' + (cov.vertoningenGeanonimiseerd === null || cov.vertoningenGeanonimiseerd === undefined ? 'geanonimiseerde zoektermen (onbekend hoeveel)' : nf.format(cov.vertoningenGeanonimiseerd) + ' vertoningen van geanonimiseerde zoektermen die Google niet per term geeft') + '; ' + (cov.vertoningenOnderDrempel === undefined ? 'termen onder de drempel' : nf.format(cov.vertoningenOnderDrempel) + ' vertoningen van termen onder de drempel (wel gelezen, niet meegeteld)') + '.</span>';
    const history = (w.historie || []).filter((h) => h.definitie === w.definitie && h.drempel === w.drempel);
    const other = (w.historie || []).length - history.length;
    const trend = (other > 0 ? '<span class="sub">' + other + ' eerdere week(en) met een andere definitie of drempel zijn niet in de trend opgenomen.</span>' : '') + (history.length > 1 ?'<span class="sub">Trend (alleen weken met dezelfde definitie en drempel): ' + history.slice(-8).map((h) => esc(day(h.tot)) + ' top 10: ' + nf.format(h.top10)).join(' · ') + '</span>' : '<span class="sub">Nog geen trend: er zijn minder dan twee weken met dezelfde definitie en drempel.</span>');
    const counts = '<table class="td-table"><thead><tr><th>Groep</th><th class="n">Top 3</th><th class="n">Top 10</th><th class="n">Top 20</th><th class="n">Alle termen</th></tr></thead><tbody>' +
      '<tr><td class="q">Relevante zoektermen</td><td class="n">' + nf.format(g.top3) + '</td><td class="n">' + nf.format(g.top10) + '</td><td class="n">' + nf.format(g.top20) + '</td><td class="n">' + nf.format(g.aantal) + '</td></tr>' +
      '<tr><td class="q">Eigen merk (apart, niet in het totaal)</td><td class="n">' + nf.format(w.eigenMerk.top3) + '</td><td class="n">' + nf.format(w.eigenMerk.top10) + '</td><td class="n">' + nf.format(w.eigenMerk.top20) + '</td><td class="n">' + nf.format(w.eigenMerk.aantal) + '</td></tr></tbody></table>' +
      '<table class="td-table"><thead><tr><th>Positiegroep</th><th class="n">1 t/m 3</th><th class="n">4 t/m 10</th><th class="n">11 t/m 20</th><th class="n">21 t/m 40</th><th class="n">Boven 40</th></tr></thead><tbody><tr><td class="q">Aantal zoektermen</td><td class="n">' + [g.banden.b1_3, g.banden.b4_10, g.banden.b11_20, g.banden.b21_40, g.banden.b41].map((v) => nf.format(v)).join('</td><td class="n">') + '</td></tr></tbody></table>' +
      '<details><summary>Per cluster (een term kan in meer clusters vallen: de clustertotalen tellen niet op)</summary><table class="td-table"><thead><tr><th>Cluster</th><th class="n">Top 3</th><th class="n">Top 10</th><th class="n">Top 20</th><th class="n">Alle</th></tr></thead><tbody>' +
      w.clusters.map((k) => '<tr><td class="q">' + esc(k.label) + '</td><td class="n">' + nf.format(k.top3) + '</td><td class="n">' + nf.format(k.top10) + '</td><td class="n">' + nf.format(k.top20) + '</td><td class="n">' + nf.format(k.aantal) + '</td></tr>').join('') + '</tbody></table></details>';
    const gate = shown ? counts : '<details><summary>Technisch, niet gecontroleerd · SEO-09 t/m SEO-11 zijn nog niet gevalideerd</summary>' + counts + '</details><span class="sub">Deze aantallen zijn nog geen managementcijfers: controleer eerst of de herkende termen kloppen met de lijst hieronder en met Search Console.</span>';
    const review = w.nietBeoordeeld.length ? '<details><summary>Termen die we niet herkennen en niet meetellen (' + w.nietBeoordeeld.length + ', ter beoordeling)</summary><table class="td-table"><thead><tr><th>Zoekterm</th><th class="n">Vertoningen</th><th class="n">Positie</th></tr></thead><tbody>' + w.nietBeoordeeld.map((t) => '<tr><td class="q">' + esc(t.term) + '</td><td class="n">' + nf.format(t.vertoningen) + '</td><td class="n">' + nf1.format(t.positie) + '</td></tr>').join('') + '</tbody></table><span class="sub">Hoogste vertoningen eerst, maximaal 25. Hoort een term erbij, geef hem door: dan komt hij in de herkenning (merk of model) of in de lijst van dubbelzinnige merken.</span></details>' : '<span class="sub">Geen onbekende termen boven de drempel.</span>';
    const limits = '<span class="sub">Beperkingen: een gemiddelde positie over 28 dagen is geen dagelijkse ranking; een term met weinig vertoningen heeft een onzekere positie; het aantal hangt af van wat we als hockeyterm herkennen.</span>';
    return box(info + gate + trend + review + limits);
  }

  /* Growth chances per landing page: Google figures and, once Q01 may be shown, the organic figures, joined on path only. */
  /* Engaged sessions and organic landings per first page (GRO-02). Shown as figures only once validated. */
  function engagedTable(v) {
    const rows = v.paginas.map((r) => '<tr><td class="q">' + esc(r.key) + '</td>' + [r.sessies, r.betrokken, r.organisch, r.organischBetrokken].map((x) => '<td class="n">' + nf.format(x) + '</td>').join('') + '</tr>').join('');
    return '<span class="sub">Eerste pagina van de sessie, ' + esc(day(v.periode.start)) + ' t/m ' + esc(day(v.periode.end)) + '. Na het bezoekersfilter.</span><table class="td-table"><thead><tr><th>Pagina</th><th class="n">Sessies</th><th class="n">Betrokken</th><th class="n">Organisch</th><th class="n">Organisch betrokken</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }
  function engagedCard(c) {
    const box = (inner) => '<div class="td-card kp-wide"><h3>Betrokken sessies en organische landingen</h3>' + inner + '</div>';
    const part = c && c.kpi && c.kpi.betrokken;
    if (!part) return box('<span class="sub">Nog niet opgehaald: dit deel staat nog niet in de dagcijfers.</span>');
    if (!part.ok) return box('<span class="sub">Update mislukt: ' + esc(part.reden) + '</span>');
    if (!O.gate('GRO-02').toont) return box('<span class="sub">Nieuwe meting, nog niet gecontroleerd. De cijfers staan in de technische validatie onderaan het Overzicht.</span>');
    return box(engagedTable(part.value));
  }

  function pagesCard(c) {
    const part = c && c.inzicht;
    const head = '<h3>Groeikansen per landingspagina</h3><span class="sub">Google-klikken zijn geen sessies in PostHog. Samengevoegd op pagina en periode, nooit op personen. Een AI-referral bewijst geen vermelding in een AI-antwoord; AI-agentverkeer is geen reguliere commerciële sessie.</span>';
    const box = (inner) => '<div class="td-card kp-wide">' + head + inner + '</div>';
    if (!part) return box('<span class="sub">Nog niet opgehaald: de wekelijkse analyse heeft nog niet gedraaid.</span>');
    if (!part.ok) return box('<span class="sub">Mislukt: ' + esc(part.reden) + '</span>');
    const p = part.value.paginas;
    if (!p.ok) return box('<span class="sub">Mislukt: ' + esc(p.reden || '') + '</span>');
    const gp = queryState('GP');
    if (!O.SHOWS[gp]) return box('<span class="sub">' + esc(O.GATE_TEXT[gp]) + ' Ook de kanslabels staan er nog niet. Het resultaat staat in de technische validatie onderaan het Overzicht.</span>');
    const organic = !!O.SHOWS[queryState('Q01')];
    return box(pagesTable(part, p, organic, true));
  }
  /* The page table, for the management view (only when validated) and for the technical view. */
  function pagesTable(part, p, organic, withCriteria) {
    const rows = p.rijen.slice(0, 25).map((r) => {
      const g = r.google;
      const o = organic ? r.organisch : null;
      return '<tr><td class="q">' + esc(r.pagina) + '</td>' +
        '<td class="n">' + (g ? nf.format(g.vertoningen) : '–') + '</td><td class="n">' + (g ? nf.format(g.klikken) : '–') + '</td><td class="n">' + (g && g.ctr !== null ? nf1.format(g.ctr * 100) + '%' : '–') + '</td><td class="n">' + (g ? nf1.format(g.positie) : '–') + '</td>' +
        (organic ? '<td class="n">' + (o ? nf.format(o.sessies) : '–') + '</td><td class="n">' + (o ? nf.format(o.productInteresse) : '–') + '</td><td class="n">' + (o && o.winkelVertoning !== null ? nf.format(o.winkelVertoning) : '–') + '</td><td class="n">' + (o ? nf.format(o.winkelklik) : '–') + '</td><td class="n">' + (o && o.conversie !== null ? nf1.format(o.conversie * 100) + '%' : '–') + '</td>' : '') +
        '<td>' + (r.categorieen.length ? r.categorieen.map((x) => '<span class="pill">' + esc(x) + '</span>').join(' ') : '<span class="sub">' + esc(r.oordeel === 'onvoldoende data' ? 'Onvoldoende data' : 'Geen categorie') + '</span>') + (r.noten.length ? '<span class="sub">' + esc(r.noten.join(' ')) + '</span>' : '') + '</td></tr>';
    }).join('');
    const crit = withCriteria && p.criteria ? '<details><summary>Criteria van de categorieën en drempels</summary><div class="ov-detail">' + Object.entries(p.criteria).map(([k, v]) => '<span><b>' + esc(k) + ':</b> ' + esc(v) + '</span>').join('') + '<span>De drempels zijn startwaarden en worden na één maand beoordeeld. Seizoensmaanden (aanname): ' + esc(JSON.stringify(p.drempels && p.drempels.seizoensmaanden || {})) + '.</span></div></details>' : '';
    return '<span class="sub">' + esc(day(part.value.periode.start)) + ' t/m ' + esc(day(part.value.periode.end)) + ' (Google loopt ongeveer drie dagen achter) · gemaakt ' + esc(day((part.value.gemaakt || '').slice(0, 10))) + (organic ? '' : ' · organische kolommen volgen zodra analyse Q01 is gevalideerd') + '</span>' +
      '<table class="td-table"><thead><tr><th>Pagina</th><th class="n">Vertoningen</th><th class="n">Klikken</th><th class="n">CTR</th><th class="n">Positie</th>' + (organic ? '<th class="n">Org. sessies</th><th class="n">Interesse</th><th class="n">Winkelvertoning</th><th class="n">Winkelklik</th><th class="n">Conversie</th>' : '') + '<th>Kans</th></tr></thead><tbody>' + rows + '</tbody></table>' + crit;
  }

  /*
   * The technical validation view (final review of 2026-12-07): everything that was calculated but may not be shown as a
   * management figure, clearly apart, for comparing with the source. These numbers are not management figures and appear
   * nowhere else in the studio.
   */
  function technicalBlock(c, v) {
    const today = K.addDays(yesterday(), 1);
    const R = window.JhsRegistry;
    const rows = O.technical(c, v, periodKind, today);
    const kpiRows = rows.map((r) => '<tr><td class="q">' + esc(r.naam) + '<span class="sub">' + esc(r.id) + '</span></td><td>' + esc(r.state === 'uitgevoerd' ? 'uitgevoerd, niet gecontroleerd' : 'niet gevalideerd') + '</td><td class="n">' + (r.technisch.waarde === null ? '–' : (r.id === 'AFF-02' ? eur.format(r.technisch.waarde) : nf.format(r.technisch.waarde))) + '</td><td class="n">' + (r.technisch.teller !== null && r.technisch.noemer !== null ? esc(nf.format(r.technisch.teller) + ' van ' + nf.format(r.technisch.noemer)) : '') + '</td><td class="n">' + (r.technisch.vorige === null ? '–' : (r.id === 'AFF-02' ? eur.format(r.technisch.vorige) : nf.format(r.technisch.vorige))) + '</td><td>' + esc(r.peildatum ? day(r.peildatum) : '–') + '</td><td>' + esc(r.technisch.compleet ? '' : 'onvolledige periode') + '</td></tr>').join('');
    const part = c && c.inzicht;
    let tables = '';
    if (part && part.ok && R && R.queries) {
      for (const [id, reg] of Object.entries(R.queries)) {
        const state = queryState(id);
        const q = part.value.queries[id];
        if (O.SHOWS[state] || !q || !q.ok || id === 'GP') continue;
        tables += '<details><summary>' + esc(id + ' ' + reg.titel) + ' · ' + esc(state === 'uitgevoerd' ? 'uitgevoerd, niet gecontroleerd' : 'niet gevalideerd') + '</summary>' + queryTable(q, part, 8) + '</details>';
      }
      const p = part.value.paginas;
      if (p && p.ok && !O.SHOWS[queryState('GP')]) tables += '<details><summary>GP Groeikansen per landingspagina · niet gevalideerd</summary>' + pagesTable(part, p, !!O.SHOWS[queryState('Q01')], false) + '</details>';
    }
    /* The other figures of the tabs that are not validated either: calculated, but only for comparing with the source. */
    const overviewIds = new Set(rows.map((r) => r.id));
    const m = K.model(c, v);
    const p = K.period(periodKind, m.tot || yesterday());
    const extra = [...new Set(Object.values(ROWS).flat())].filter((key) => {
      const d = K.DEFS[key];
      const id = d && (d.registerId || (R && R.gateAlias && R.gateAlias[key]));
      return id && !overviewIds.has(id) && ['niet_gevalideerd', 'uitgevoerd'].includes(K.gateOf(key));
    });
    const extraRows = extra.map((key) => {
      const d = K.DEFS[key];
      const w = d.source === 'google' || d.source === 'sessies' ? K.windowFor(p, m.range[d.source].last) : null;
      const raw = w ? K.valueRaw(m, key, w.start, w.end) : null;
      const prev = raw && raw.waarde !== null && w.prev ? K.valueRaw(m, key, w.prev.start, w.prev.end) : null;
      return '<tr><td class="q">' + esc(d.naam) + '<span class="sub">' + esc(d.registerId || (R.gateAlias && R.gateAlias[key]) || '') + '</span></td><td>' + esc(K.gateOf(key) === 'uitgevoerd' ? 'uitgevoerd, niet gecontroleerd' : 'niet gevalideerd') + '</td><td class="n">' + (raw && raw.waarde !== null ? esc(show(key, raw.waarde)) : '–') + '</td><td class="n">' + (raw && raw.teller !== null && raw.noemer !== null ? esc(nf.format(raw.teller) + ' van ' + nf.format(raw.noemer)) : '') + '</td><td class="n">' + (prev && prev.waarde !== null ? esc(show(key, prev.waarde)) : '–') + '</td><td>' + esc(w ? range({ start: w.start, end: raw && raw.tot ? raw.tot : w.end }) : '–') + '</td><td>' + esc(raw && raw.waarde === null ? raw.reden : '') + '</td></tr>';
    }).join('');
    const eng = c && c.kpi && c.kpi.betrokken;
    if (eng && eng.ok && !O.gate('GRO-02').toont) {
      const total = eng.value.dagen.filter((d) => d[0] >= eng.value.periode.start).reduce((t, d) => [t[0] + d[1], t[1] + d[2]], [0, 0]);
      tables += '<details><summary>GRO-02 Betrokken sessies · niet gevalideerd</summary><span class="sub">Betrokken in deze periode: ' + nf.format(total[0]) + ', waarvan organisch ' + nf.format(total[1]) + '.</span>' + engagedTable(eng.value) + '</details>';
    }
    let affiliate = '';
    if (v && !O.gate('AFF-01').toont) {
      const p = O.affiliatePeriods(v, periodKind);
      if (p) affiliate = '<details><summary>Affiliate: transacties en commissie per status · niet gevalideerd</summary>' + statusTableHtml(p) + coverageLine(p, v) + '</details>';
    }
    return '<details class="td-card kp-wide kp-tech"><summary><b>Technische validatie</b> · geen managementcijfers</summary>' +
      '<span class="sub">Alleen om te controleren of een bron werkt en klopt: leg een getal naast het portaal of PostHog. Deze getallen zijn geen managementcijfers en staan nergens anders in de Studio. Een status verandert alleen in een gecontroleerde commit (docs/audits/posthog-2027-phase05-handover.md).</span>' +
      (kpiRows || extraRows ? '<table class="td-table"><thead><tr><th>KPI</th><th>Status</th><th class="n">Waarde</th><th class="n">Teller en noemer</th><th class="n">Vorige periode</th><th>Peildatum of periode</th><th></th></tr></thead><tbody>' + kpiRows + extraRows + '</tbody></table>' : '<span class="sub">Alle KPI\'s zijn gevalideerd.</span>') +
      affiliate + tables + '</details>';
  }

  function render() {
    const f = window.jhsCijfers;
    if (!f) { statusEl.textContent = 'Cijfers laden…'; return; }
    if (f.locked) {
      statusEl.textContent = 'De cijfers zijn versleuteld.';
      bar.innerHTML = '';
      body.innerHTML = '<div class="td-card"><h3>De cijfers zijn versleuteld</h3><span class="sub">Ze openen met dezelfde sleutel als het tabblad <a href="#verkoop">Verkoop</a>: typ die daar één keer.</span></div>';
      return;
    }
    const m = K.model(f.c, window.jhsVerkoop);
    const p = K.period(periodKind, m.tot || yesterday());
    const gl = m.range.google.last;
    statusEl.innerHTML = '<b>' + esc(p.label) + '</b>: ' + esc(day(p.start)) + ' t/m ' + esc(day(p.end)) + ' · gegevens: PostHog t/m ' + esc(day(m.range.sessies.last)) + (gl ? ', Google t/m ' + esc(day(gl)) : '') + (targets ? ' · targets van ' + esc(new Date(targets.vastgelegd).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' })) : ' · ' + esc(targetNote));
    bar.innerHTML = chips('Onderdeel', TABS, tab) + chips('Periode', K.PERIODS, periodKind);

    let h = staleNotice(f);
    if (!f.c || !f.c.kpi) {
      h += '<p class="td-empty">De KPI-cijfers komen bij de eerstvolgende run van de dagcijfers. Oudere dagcijfers hebben dit deel nog niet.</p>';
    }
    const b = m.breakdown;
    const span = b ? 'Laatste 28 dagen, ' + day(b.periode.start) + ' t/m ' + day(b.periode.end) : '';
    if (tab === 'overzicht') {
      if (O) { h += overviewBlock(f.c, window.jhsVerkoop); h += qualityBlock(f.c, window.jhsVerkoop); h += technicalBlock(f.c, window.jhsVerkoop); h += '<h3 class="kp-sub">Voortgang tegen targets</h3>'; }
      const cards = K.PRIMARY.map((k) => card(m, p, k));
      h += '<div class="td-kpis kp-cards">' + cards.map((c) => c.html).join('') + '</div>';
      h += chart(m);
      h += '<div class="td-grid">' + analysisCard(cards.map((c) => c.c)) + dataCard(m, p, f) + '</div>';
      h += definitions(K.PRIMARY);
    } else {
      h += kpiTable(m, p, ROWS[tab], TABS[tab]);
      if (tab === 'traffic') h += (O ? engagedCard(f.c) : '') + termsCard(f.c) + pagesCard(f.c);
      h += panels(f.c, tab);
      if (tab === 'traffic') {
        h += '<div class="td-grid">' + groupCard('Herkomst', span, b && b.bronnen) + groupCard('Apparaat', span, b && b.apparaten) + groupCard('Eerste pagina', span, b && b.paginagroepen) + '</div>';
      } else if (tab === 'conversie') {
        h += '<div class="td-grid">' + groupCard('Klikken per winkel', span, b && b.winkels, (k) => SHOPS[k] || k) + groupCard('Klikken per plek', span, b && b.plaatsingen, (k) => PLACES[k] || k) + groupCard('Pagina\'s met een partnerklik', span, b && b.paginas) + '</div>';
      } else if (tab === 'omzet') {
        h += affiliateCard(window.jhsVerkoop);
        h += partnerCard(m, p);
      }
      h += definitions(ROWS[tab]);
    }
    body.innerHTML = h;
    window.dispatchEvent(new Event('jhs-kpi-view'));
  }

  /* ---- targets: shown and edited apart from the figures, so a data refresh never wipes what is being typed ---- */
  function targetMonths() {
    const set = new Set(K.monthsIn('2026-12-01', '2027-12-31'));
    Object.keys((targets && targets.maanden) || {}).forEach((mo) => set.add(mo));
    return [...set].sort();
  }

  function renderTargets() {
    if (!targetBox) return;
    targetBox.hidden = tab !== 'overzicht' || !db || !isOwner;
    if (targetBox.hidden) return;
    const months = targetMonths();
    if (!months.includes(formMonth)) formMonth = months[0];
    const entry = (targets && targets.maanden[formMonth]) || {};
    const input = (key, field, label) =>
      '<input type="number" min="0" step="any" inputmode="decimal" data-key="' + key + '" data-field="' + field + '" aria-label="' + esc(K.DEFS[key].naam + ', ' + label) + '" value="' + esc(entry[key] && entry[key][field] !== undefined ? entry[key][field] : '') + '">';
    targetBox.innerHTML = '<details class="td-card kp-form"' + (formOpen ? ' open' : '') + '><summary>Targets beheren</summary>' +
      '<span class="sub">Targets per maand, alleen zichtbaar voor beheerders van deze studio. Opslaan maakt een nieuwe versie; oude versies blijven staan. Percentages als getal (10 betekent 10%). Leeg betekent: geen target.</span>' +
      (targets && targets.toelichting ? '<span class="sub">' + esc(targets.toelichting) + '</span>' : '') +
      '<label>Maand <select id="kp-month">' + months.map((mo) => '<option value="' + mo + '"' + (mo === formMonth ? ' selected' : '') + '>' + esc(monthName(mo, true)) + '</option>').join('') + '</select></label>' +
      '<form id="kp-targetform"><table class="td-table"><thead><tr><th>KPI</th><th>Ondergrens</th><th>Target</th><th>Ambitie</th></tr></thead><tbody>' +
      K.TARGETABLE.map((key) => '<tr><td class="q">' + esc(K.DEFS[key].naam) + '</td><td>' + input(key, 'vloer', 'ondergrens') + '</td><td>' + input(key, 'primair', 'target') + '</td><td>' + input(key, 'ambitie', 'ambitie') + '</td></tr>').join('') +
      '</tbody></table><button type="submit" class="chip">Nieuwe versie opslaan</button> <span role="status">' + esc(formMessage) + '</span></form>' +
      (versions.length ? '<span class="sub">Versies: ' + versions.map((v) => esc(new Date(v.vastgelegd).toLocaleString('nl-NL', { dateStyle: 'medium', timeStyle: 'short' }))).join(' · ') + '</span>' : '') +
      '</details>';
    const details = targetBox.querySelector('details');
    details.addEventListener('toggle', () => { formOpen = details.open; });
    document.getElementById('kp-month').addEventListener('change', (ev) => { formMonth = ev.target.value; formMessage = ''; renderTargets(); });
    document.getElementById('kp-targetform').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const values = {};
      ev.currentTarget.querySelectorAll('input[data-key]').forEach((el) => {
        if (el.value === '') return;
        (values[el.dataset.key] = values[el.dataset.key] || {})[el.dataset.field] = Number(el.value);
      });
      const next = K.newVersion(targets, formMonth, values, new Date().toISOString(), targets ? targets.toelichting : '');
      try {
        await db.collection('targets').doc('t' + Date.now()).set(next);
        formMessage = 'Opgeslagen.';
      } catch {
        formMessage = 'Opslaan is niet gelukt.';
      }
      renderTargets();
    });
  }

  bar.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.tab) { tab = b.dataset.tab; renderTargets(); }
    if (b.dataset.period) periodKind = b.dataset.period;
    render();
  });
  body.addEventListener('toggle', (ev) => {
    const el = ev.target;
    if (el && el.dataset && el.dataset.row) { if (el.open) openRows[el.dataset.row] = true; else delete openRows[el.dataset.row]; }
  }, true);
  body.addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-chart]');
    if (!b) return;
    chartKey = b.dataset.chart;
    render();
  });
  window.addEventListener('jhs-cijfers', render);
  window.addEventListener('jhs-verkoop', render);
  /* The tab is drawn while hidden too: draw again when it is opened, so the chart gets its real width. */
  window.addEventListener('hashchange', () => { if (location.hash === '#kpi') render(); });
  render();
  setTimeout(() => {
    if (!window.jhsCijfers) { statusEl.textContent = 'Alleen voor de eigenaar.'; body.innerHTML = '<p class="td-empty">De KPI-cijfers zijn alleen zichtbaar voor de eigenaar, ingelogd op claude.ai.</p>'; }
  }, 12000);

  (async () => {
    if (!window.claude || !window.claude.use) return;
    const [d, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!d) return;
    db = d;
    isOwner = u ? await u.isOwner().catch(() => false) : false;
    db.collection('targets').orderBy('vastgelegd', 'desc').limit(20).onSnapshot(
      (snap) => {
        versions = snap.docs.map((x) => x.data()).filter((x) => x && x.vastgelegd);
        targets = K.latestTargets(versions);
        targetNote = targets ? '' : 'nog geen targets ingevoerd';
        render();
        renderTargets();
      },
      () => { targetNote = 'targets niet gelezen'; render(); },
    );
  })();
})();
