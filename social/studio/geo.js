/*
 * GEO in the tab SEO of the Marketingstudio: visibility in Google's generative AI features (AI Overviews, AI
 * Mode). Reads the `geo` part of the opened daily figures (src/seo/geo.ts) and draws it in #geo-body. The
 * calculations are pure functions (window.JhsGeo), tested by src/seo/geoStudio.test.ts, and also feed the
 * management review package.
 *
 * Rules:
 * - AI clicks and impressions are a subset of the Google totals: they are divided by them, never added.
 * - A ratio comes from the totals of the period, never from an average of daily percentages; no denominator, no ratio.
 * - A period is only compared with the one before when both have AI figures for every day.
 * - Under MIN (30) cases a change is shown as counts, without a percentage.
 */
(() => {
  'use strict';

  const DAY = 86400000;
  const MIN = 30;
  const STALE_DATA_DAYS = 6;
  const STALE_READ_HOURS = 36;
  const PERIODS = [14, 30, 90];
  const CATEGORIES = { veld: 'Veldsticks', zaal: 'Zaalsticks', schoen: 'Hockeyschoenen', kennis: 'Kennisartikelen', vergelijker: 'Vergelijker', wijzer: 'Stickwijzer', merk: 'Merken', overig: 'Overig' };
  const COMMERCIAL = ['veld', 'zaal', 'schoen', 'vergelijker', 'wijzer', 'merk'];

  const time = (d) => Date.parse(d + 'T00:00:00Z');
  const addDays = (d, n) => new Date(time(d) + n * DAY).toISOString().slice(0, 10);
  const ratio = (a, b) => (b > 0 ? a / b : null);

  /* The period of n days that ends at the last day with AI figures, and the n days before it. */
  function windows(data, days) {
    const ends = [data.laatsteAi, data.laatsteTotaal].filter(Boolean).sort();
    if (!data.laatsteAi || !ends.length) return null;
    const end = ends[0];
    const start = addDays(end, -(days - 1));
    return { days, current: { start, end }, previous: { start: addDays(start, -days), end: addDays(start, -1) } };
  }

  /* Totals over the days of the range that have AI figures, so every share compares the same days. */
  function totals(data, range) {
    const t = { days: 0, clicks: 0, impressions: 0, aiClicks: 0, aiImpressions: 0 };
    for (const [date, clicks, impressions, aiClicks, aiImpressions] of data.dagen) {
      if (date < range.start || date > range.end || aiClicks === null || aiImpressions === null) continue;
      t.days += 1;
      t.clicks += clicks;
      t.impressions += impressions;
      t.aiClicks += aiClicks;
      t.aiImpressions += aiImpressions;
    }
    t.ctr = ratio(t.aiClicks, t.aiImpressions);
    t.shareClicks = ratio(t.aiClicks, t.clicks);
    t.shareImpressions = ratio(t.aiImpressions, t.impressions);
    return t;
  }

  /* Per page, over one range: path, category, product page, clicks and impressions. */
  function pages(data, range) {
    const sum = new Map();
    for (const [date, i, clicks, impressions] of data.paginaDagen) {
      if (date < range.start || date > range.end) continue;
      const s = sum.get(i) || { clicks: 0, impressions: 0 };
      s.clicks += clicks;
      s.impressions += impressions;
      sum.set(i, s);
    }
    return [...sum].map(([i, s]) => {
      const [path, category, product] = data.paginas[i];
      return { path, category, product: product === 1, clicks: s.clicks, impressions: s.impressions, ctr: ratio(s.clicks, s.impressions) };
    }).sort((a, b) => b.impressions - a.impressions || b.clicks - a.clicks || a.path.localeCompare(b.path));
  }

  const matches = (page, filter) => filter === 'alle' || (filter === 'product' ? page.product : page.category === filter);

  function report(data, days) {
    const w = windows(data, days);
    if (!w) return null;
    const current = totals(data, w.current);
    const previous = totals(data, w.previous);
    const comparable = current.days === days && previous.days === days;
    const rows = pages(data, w.current);
    const before = new Map(pages(data, w.previous).map((p) => [p.path, p]));
    rows.forEach((p) => { p.previous = comparable ? before.get(p.path) || { clicks: 0, impressions: 0, ctr: null } : null; });
    current.urls = rows.filter((p) => p.impressions > 0).length;
    previous.urls = [...before.values()].filter((p) => p.impressions > 0).length;
    const group = (list) => {
      const g = { urls: 0, clicks: 0, impressions: 0, previousImpressions: comparable ? 0 : null, previousClicks: comparable ? 0 : null };
      for (const p of list.now) { g.urls += 1; g.clicks += p.clicks; g.impressions += p.impressions; }
      if (comparable) for (const p of list.before) { g.previousImpressions += p.impressions; g.previousClicks += p.clicks; }
      g.ctr = ratio(g.clicks, g.impressions);
      return g;
    };
    const of = (test) => group({ now: rows.filter(test), before: [...before.values()].filter(test) });
    return {
      ...w,
      comparable,
      totals: current,
      previousTotals: comparable ? previous : null,
      pages: rows,
      categories: Object.keys(CATEGORIES).map((key) => ({ key, name: CATEGORIES[key], ...of((p) => p.category === key) })),
      productPages: of((p) => p.product),
      commercial: of((p) => COMMERCIAL.includes(p.category)),
      informational: of((p) => p.category === 'kennis'),
    };
  }

  /* One value per day of the range; a rolling ratio uses the totals of the last seven days. */
  function series(data, range, kind) {
    const byDate = new Map(data.dagen.map((r) => [r[0], r]));
    const out = [];
    for (let d = range.start; d <= range.end; d = addDays(d, 1)) {
      const r = byDate.get(d);
      if (kind === 'impressions' || kind === 'clicks') {
        out.push({ date: d, value: r ? r[kind === 'clicks' ? 3 : 4] : null });
        continue;
      }
      const t = totals(data, { start: addDays(d, -6), end: d });
      out.push({ date: d, value: r && r[3] !== null && t.days === 7 ? (kind === 'ctr' ? t.ctr : t.shareClicks) : null });
    }
    return out;
  }

  /* 'ok', 'no-data' (Google reports no AI impressions), with flags for a failed or old read. */
  function status(data, now) {
    const today = new Date(now).toISOString().slice(0, 10);
    return {
      noData: !data.laatsteAi,
      failed: data.fout || null,
      oldData: !!data.laatsteAi && (time(today) - time(data.laatsteAi)) / DAY > STALE_DATA_DAYS,
      oldRead: (Date.parse(now) - Date.parse(data.opgehaald)) / 3600000 > STALE_READ_HOURS,
    };
  }

  const nf = new Intl.NumberFormat('nl-NL');
  const count = (v) => (v === null || v === undefined ? '–' : nf.format(v));
  const percent = (v, digits = 1) => (v === null || v === undefined ? '–' : (v * 100).toFixed(digits).replace('.', ',') + '%');
  const signed = (v) => (v > 0 ? '+' : '') + nf.format(v);
  function countChange(now, before) {
    if (before === null || before === undefined) return 'geen vergelijking';
    if (now === before) return 'gelijk (' + count(before) + ')';
    if (before === 0) return 'nieuw (was 0)';
    if (before < MIN) return signed(now - before) + ' (was ' + count(before) + ')';
    return signed(Math.round(((now - before) / before) * 100)) + '% (was ' + count(before) + ')';
  }
  function rateChange(now, before, nowBase, beforeBase, digits = 1) {
    if (now === null || before === null || before === undefined) return 'geen vergelijking';
    if (nowBase < MIN || beforeBase < MIN) return 'te weinig om te vergelijken';
    const points = (now - before) * 100;
    return (points > 0 ? '+' : '') + points.toFixed(digits).replace('.', ',') + ' procentpunt (was ' + percent(before, digits) + ')';
  }

  /* The GEO part of the management review package: compact, with its own limits spelled out. */
  function packet(part, days, now) {
    if (!part || !part.ok) return { beschikbaar: false, reden: part ? String(part.reden).slice(0, 200) : 'Nog geen GEO-gegevens in de dagcijfers.' };
    const data = part.value;
    const r = report(data, days);
    if (!r) return { beschikbaar: false, reden: 'Google meldt nog geen vertoningen in generatieve AI-functies.' };
    const s = status(data, now);
    const t = r.totals;
    const p = r.previousTotals;
    const page = (x) => ({ pagina: x.path.slice(0, 120), categorie: CATEGORIES[x.category], vertoningen: x.impressions, klikken: x.clicks, vorigeVertoningen: x.previous ? x.previous.impressions : null, vorigeKlikken: x.previous ? x.previous.clicks : null });
    const changed = r.comparable
      ? r.pages.filter((x) => Math.max(x.impressions, x.previous.impressions) >= MIN && Math.abs(x.impressions - x.previous.impressions) >= x.previous.impressions * 0.5)
      : [];
    const chances = r.pages.filter((x) => x.impressions >= MIN && (x.ctr === 0 || (t.ctr !== null && x.ctr < t.ctr / 2)));
    const figures = (x) => ({ aiVertoningen: x.aiImpressions, aiKlikken: x.aiClicks, aiCtr: x.ctr, aandeelInGoogleVertoningen: x.shareImpressions, aandeelInGoogleKlikken: x.shareClicks, googleVertoningen: x.impressions, googleKlikken: x.clicks, urlsMetAiVertoningen: x.urls });
    return {
      beschikbaar: true,
      soortGegevens: 'Search Console, generatieve AI-functies van Google (AI Overviews en AI Mode), alle landen. Deze cijfers zitten al in de Google-totalen: tel ze nooit op. Geen zoektermen en geen posities beschikbaar.',
      meetperiode: r.current,
      vergelijkingsperiode: r.comparable ? r.previous : null,
      dagenMetCijfers: t.days + ' van ' + r.days,
      laatsteMeetdag: data.laatsteAi,
      verouderd: s.oldData || s.oldRead || !!s.failed,
      nu: figures(t),
      vorige: p ? figures(p) : null,
      commercieel: { vertoningen: r.commercial.impressions, klikken: r.commercial.clicks, vorigeVertoningen: r.commercial.previousImpressions, urls: r.commercial.urls },
      informatief: { vertoningen: r.informational.impressions, klikken: r.informational.clicks, vorigeVertoningen: r.informational.previousImpressions, urls: r.informational.urls },
      bestePaginas: r.pages.slice(0, 10).map(page),
      opvallendeVeranderingen: changed.slice(0, 5).map(page),
      mogelijkeKansen: chances.slice(0, 5).map((x) => ({ ...page(x), aanleiding: 'Minstens ' + MIN + ' AI-vertoningen en een AI-CTR onder de helft van het gemiddelde.' })),
      let_op: 'Kleine aantallen: onder ' + MIN + ' vertoningen of klikken geen conclusie trekken. Een verschil is geen bewezen oorzaak. Sommen per pagina wijken af van de totalen van de property.' + (t.aiClicks < MIN ? ' Er zijn in deze periode minder dan ' + MIN + ' AI-klikken: noem klik-aandelen en CTR alleen als indicatie.' : ''),
    };
  }

  window.JhsGeo = { PERIODS, CATEGORIES, MIN, windows, totals, pages, matches, report, series, status, countChange, rateChange, percent, packet };

  /* ---- drawing ---- */
  if (typeof document === 'undefined') return;
  const body = document.getElementById('geo-body');
  if (!body) return;
  let days = 30;
  let filter = 'alle';
  let all = false;
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const dayName = (iso) => { try { return new Date(iso.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', timeZone: 'UTC' }); } catch { return iso; } };
  const moment = (iso) => { try { return new Date(iso).toLocaleString('nl-NL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' }); } catch { return iso; } };
  const head = '<h3 class="geo-title">GEO: zichtbaarheid in AI van Google</h3>';
  const note = (text) => head + '<p class="td-empty">' + esc(text) + '</p>';
  const tile = (label, value, change) => '<div class="kpi"><span class="k-lbl" title="' + esc(label) + '">' + esc(label) + '</span><span class="k-val">' + esc(value) + '</span><span class="k-cmp">' + esc(change) + '</span></div>';

  /* One series per chart: bars for counts, a line with gaps for rolling ratios. */
  function chart(title, points, kind) {
    const show = kind === 'bar' ? count : (v) => percent(v);
    const real = points.filter((p) => p.value !== null);
    if (!real.length) return '<figure class="td-card geo-chart"><figcaption>' + esc(title) + '</figcaption><p class="sub">Geen cijfers in deze periode.</p></figure>';
    const max = Math.max(...real.map((p) => p.value)) || (kind === 'bar' ? 1 : 0.01);
    const W = 320, H = 96, base = H - 2, slot = W / points.length;
    const x = (i) => i * slot + slot / 2;
    const y = (v) => base - (v / max) * (base - 6);
    let marks = '';
    if (kind === 'bar') {
      marks = points.map((p, i) => {
        if (!p.value) return '';
        const width = Math.max(1.5, slot - 2), height = base - y(p.value), r = Math.min(4, width / 2, height);
        const left = x(i) - width / 2, top = base - height;
        return '<path class="geo-bar" d="M' + left + ' ' + base + 'V' + (top + r) + 'Q' + left + ' ' + top + ' ' + (left + r) + ' ' + top + 'H' + (left + width - r) + 'Q' + (left + width) + ' ' + top + ' ' + (left + width) + ' ' + (top + r) + 'V' + base + 'Z"/>';
      }).join('');
    } else {
      let path = '', pen = false;
      points.forEach((p, i) => { if (p.value === null) { pen = false; return; } path += (pen ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.value).toFixed(1); pen = true; });
      marks = '<path class="geo-line" d="' + path + '"/>';
    }
    const hits = points.map((p, i) => '<rect class="geo-hit" x="' + i * slot + '" y="0" width="' + slot + '" height="' + H + '"><title>' + esc(dayName(p.date) + ': ' + (p.value === null ? 'geen cijfers' : show(p.value))) + '</title></rect>').join('');
    return '<figure class="td-card geo-chart"><figcaption>' + esc(title) + ' <span class="sub">hoogste: ' + esc(show(max)) + '</span></figcaption>' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + esc(title + ', ' + dayName(points[0].date) + ' tot en met ' + dayName(points.at(-1).date)) + '"><line class="geo-axis" x1="0" x2="' + W + '" y1="' + base + '" y2="' + base + '"/>' + marks + hits + '</svg>' +
      '<span class="geo-range"><span>' + esc(dayName(points[0].date)) + '</span><span>' + esc(dayName(points.at(-1).date)) + '</span></span></figure>';
  }

  const num = (v) => '<td class="n">' + esc(v) + '</td>';
  const table = (heads, rows) => '<div class="geo-scroll"><table class="td-table"><thead><tr>' + heads.map((h, i) => '<th' + (i ? ' class="n"' : '') + '>' + h + '</th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';

  function draw() {
    const f = window.jhsCijfers;
    if (!f) { body.innerHTML = ''; return; }
    if (f.locked) { body.innerHTML = ''; return; }
    const part = f.c && f.c.geo;
    if (!part) { body.innerHTML = note('Nog geen GEO-gegevens. Ze verschijnen na de eerstvolgende run van de dagcijfers.'); return; }
    if (!part.ok) { body.innerHTML = note('Google gaf geen GEO-gegevens (API-fout). ' + part.reden); return; }
    const data = part.value;
    const s = status(data, new Date().toISOString());
    let h = head + '<p class="td-status">Laatste succesvolle update <b>' + esc(moment(data.opgehaald)) + '</b>, meetdata tot en met <b>' + esc(data.laatsteAi ? dayName(data.laatsteAi) : 'onbekend') + '</b>.</p>';
    if (s.failed) h += '<p class="geo-warn">De laatste ophaalpoging mislukte; dit zijn de cijfers van de vorige keer. ' + esc(s.failed) + '</p>';
    else if (s.oldRead || s.oldData) h += '<p class="geo-warn">Verouderd: ' + esc(s.oldData ? 'de laatste meetdag ligt meer dan ' + STALE_DATA_DAYS + ' dagen terug.' : 'de cijfers zijn langer dan ' + STALE_READ_HOURS + ' uur niet opgehaald.') + '</p>';
    const r = report(data, days);
    if (s.noData || !r) { body.innerHTML = h + '<p class="td-empty">De aanroep is gelukt, maar Google meldt nog geen vertoningen in AI-functies.</p>'; return; }
    const t = r.totals, p = r.previousTotals;
    h += '<div class="geo-chips" role="group" aria-label="Periode">' + PERIODS.map((n) => '<button type="button" class="chip" data-geo-days="' + n + '" aria-pressed="' + (n === days) + '">' + n + ' dagen</button>').join('') + '</div>';
    h += '<p class="note">' + esc(dayName(r.current.start)) + ' tot en met ' + esc(dayName(r.current.end)) +
      (r.comparable ? ', tegen ' + esc(dayName(r.previous.start)) + ' tot en met ' + esc(dayName(r.previous.end)) + '.' : '. Geen vergelijking: de periode of de periode ervoor heeft niet voor elke dag AI-cijfers.') +
      (t.days < days ? ' Onvolledig: ' + t.days + ' van ' + days + ' dagen.' : '') + '</p>';
    h += '<div class="td-kpis">' +
      tile('AI-vertoningen', count(t.aiImpressions), countChange(t.aiImpressions, p && p.aiImpressions)) +
      tile('AI-klikken', count(t.aiClicks), countChange(t.aiClicks, p && p.aiClicks)) +
      tile('AI-CTR', percent(t.ctr, 2), rateChange(t.ctr, p && p.ctr, t.aiImpressions, p && p.aiImpressions, 2)) +
      tile('Aandeel vertoningen', percent(t.shareImpressions), rateChange(t.shareImpressions, p && p.shareImpressions, t.impressions, p && p.impressions)) +
      tile('Aandeel klikken', percent(t.shareClicks), rateChange(t.shareClicks, p && p.shareClicks, t.clicks, p && p.clicks)) +
      tile('URL’s met AI-vertoningen', count(t.urls), countChange(t.urls, p && p.urls)) + '</div>';
    h += '<p class="note">Google totaal over dezelfde dagen: ' + esc(count(t.impressions)) + ' vertoningen en ' + esc(count(t.clicks)) + ' klikken.</p>';
    h += '<div class="geo-charts">' +
      chart('AI-vertoningen per dag', series(data, r.current, 'impressions'), 'bar') +
      chart('AI-klikken per dag', series(data, r.current, 'clicks'), 'bar') +
      chart('AI-CTR, laatste 7 dagen', series(data, r.current, 'ctr'), 'line') +
      chart('Aandeel AI in klikken, laatste 7 dagen', series(data, r.current, 'share'), 'line') + '</div>';

    const chips = [['alle', 'Alle'], ...Object.entries(CATEGORIES).slice(0, 3), ['product', 'Productpagina’s'], ...Object.entries(CATEGORIES).slice(3)];
    const selected = r.pages.filter((x) => matches(x, filter));
    const shown = all ? selected : selected.slice(0, 10);
    h += '<div class="td-card geo-pages"><h3>Best presterende pagina’s</h3><div class="geo-chips" role="group" aria-label="Soort pagina">' +
      chips.map(([key, label]) => '<button type="button" class="chip" data-geo-filter="' + key + '" aria-pressed="' + (key === filter) + '">' + esc(label) + '</button>').join('') + '</div>' +
      (shown.length
        ? table(['Pagina', 'AI-vertoningen', 'AI-klikken', 'AI-CTR', 'Verandering vertoningen'], shown.map((x) => '<tr><td class="q">' + esc(x.path) + '</td>' + num(count(x.impressions)) + num(count(x.clicks)) + num(percent(x.ctr)) + num(countChange(x.impressions, x.previous && x.previous.impressions)) + '</tr>'))
        : '<p class="td-empty">Geen pagina’s van dit soort met AI-vertoningen in deze periode.</p>') +
      (selected.length > 10 ? '<button type="button" class="chip" data-geo-all>' + (all ? 'Toon de beste 10' : 'Toon alle ' + selected.length) + '</button>' : '') +
      '</div>';
    const line = (name, g) => '<tr><td class="q">' + esc(name) + '</td>' + num(count(g.urls)) + num(count(g.impressions)) + num(count(g.clicks)) + num(percent(g.ctr)) + num(countChange(g.impressions, g.previousImpressions)) + '</tr>';
    h += '<details class="td-card"><summary><b>Per soort pagina, commercieel tegen informatief</b></summary>' +
      table(['Soort', 'URL’s', 'AI-vertoningen', 'AI-klikken', 'AI-CTR', 'Verandering vertoningen'], [line('Commercieel', r.commercial), line('Informatief (kennis en blog)', r.informational), line('Productpagina’s', r.productPages), ...r.categories.map((c) => line(c.name, c))]) +
      '<span class="sub">Commercieel: sticks, schoenen, vergelijker, stickwijzer en merken. Productpagina’s tellen ook mee bij veld, zaal of schoenen.</span></details>';
    h += '<p class="note">AI-klikken en AI-vertoningen zitten al in de Google-totalen en worden er nooit bij opgeteld. Alle landen, soort zoeken "web". Google geeft hiervoor geen zoektermen en geen posities. Sommen per pagina wijken af van de totalen. Kleine aantallen: lees dit als richting.</p>';
    body.innerHTML = h;
  }

  body.addEventListener('click', (event) => {
    const b = event.target.closest('button');
    if (!b) return;
    if (b.dataset.geoDays) days = Number(b.dataset.geoDays);
    else if (b.dataset.geoFilter) { filter = b.dataset.geoFilter; all = false; }
    else if (b.hasAttribute('data-geo-all')) all = !all;
    else return;
    const again = b.dataset.geoDays ? '[data-geo-days="' + days + '"]' : b.dataset.geoFilter ? '[data-geo-filter="' + filter + '"]' : '[data-geo-all]';
    draw();
    body.querySelector(again)?.focus({ preventScroll: true });
  });
  window.addEventListener('jhs-cijfers', draw);
  draw();
})();
