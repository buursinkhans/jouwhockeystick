/*
 * Markt & Trends in the Marketingstudio: draws the sealed monthly report (scripts/market-trends.ts, src/market/) in the tab SEO and a
 * compact summary in KPI, Overzicht. The figures are the `markt` part of the daily figures (window.jhsCijfers); this file only draws
 * them: no calculation of its own, no database, no network call. Every text from the report is escaped when drawn.
 * Published with the studio as the file markt.js. Tested by src/market/studioMarkt.test.ts. Docs: docs/markt-trends.md.
 *
 * Rules shown to the owner: Trends is a relative index (no search volume, no revenue potential); a signal is a possible
 * explanation, never a proven cause; every conclusion has a confidence; the validation gate and the KPI figures stay leading.
 */
(() => {
  'use strict';

  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const MONTH_SHORT = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  const MONTH_LONG = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const monthName = (ym) => { const m = Number(String(ym).slice(5, 7)); return MONTH_LONG[m - 1] ? MONTH_LONG[m - 1] + ' ' + String(ym).slice(0, 4) : String(ym); };
  const day = (iso) => { try { return new Date(String(iso).slice(0, 10) + 'T12:00:00Z').toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); } catch { return String(iso); } };
  const nf = new Intl.NumberFormat('nl-NL');
  const change = (r) => (typeof r === 'number' ? (r >= 1 ? '+' : '') + Math.round((r - 1) * 100) + '%' : '–');
  const ARROW = { stijgt: '▲ stijgt', daalt: '▼ daalt', stabiel: '● stabiel', onbekend: '– onbekend' };
  const CONF_CLASS = { hoog: 'up', middel: '', laag: '', 'onvoldoende data': 'down' };
  const pill = (t, cls) => '<span class="pill' + (cls ? ' ' + cls : '') + '">' + esc(t) + '</span>';
  const confPill = (c) => pill(c === 'onvoldoende data' ? 'onvoldoende data' : 'betrouwbaarheid ' + c, CONF_CLASS[c] || '');

  /* The part of the daily figures, or null. Returns { part } when it has a usable report. */
  function read(c) {
    const p = c && c.markt;
    if (!p) return { state: 'geen', reden: 'Nog geen Markt & Trends-rapport. Het verschijnt na de eerste maandelijkse run (de 5e van de maand, of met de hand gestart in GitHub bij Actions, Markt & Trends) en de eerstvolgende run van de dagcijfers.' };
    if (!p.ok) return { state: 'fout', reden: p.reden || 'Het bestand kon niet worden gelezen.' };
    return { state: 'ok', r: p.value };
  }

  /* ---- small pieces ---- */
  function spark(series) {
    if (!series || series.length < 3) return '<span class="sub">Te weinig punten.</span>';
    const w = 220, h = 44;
    const vals = series.map((p) => p[1]);
    const max = Math.max(...vals, 1);
    const pts = series.map((p, i) => (i / (series.length - 1) * w).toFixed(1) + ',' + (h - 3 - (p[1] / max) * (h - 8)).toFixed(1)).join(' ');
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" role="img" aria-label="Zoekinteresse per maand, ' + esc(series[0][0].slice(0, 7)) + ' tot ' + esc(series[series.length - 1][0].slice(0, 7)) + '"><polyline fill="none" stroke="currentColor" stroke-width="1.6" points="' + pts + '"/></svg>';
  }
  function heat(profile, peaks) {
    if (!profile) return '<span class="sub">Nog geen seizoenspatroon (minstens twee volledige jaren nodig).</span>';
    return '<div class="mt-heat" role="img" aria-label="Seizoenspatroon per maand">' + profile.map((v, i) => {
      const peak = peaks.includes(i + 1);
      const level = Math.min(1, v / 200);
      return '<span class="mt-cell' + (peak ? ' peak' : '') + '" style="--l:' + level.toFixed(2) + '" title="' + esc(MONTH_LONG[i]) + ': ' + esc(v) + ' (gemiddelde maand = 100)"><b>' + esc(MONTH_SHORT[i]) + '</b></span>';
    }).join('') + '</div>';
  }
  const cmpCell = (c) => c && c.verhouding !== null ? '<td class="n">' + esc(change(c.verhouding)) + '</td><td>' + esc(ARROW[c.richting] || '') + '</td><td>' + confPill(c.betrouwbaarheid) + '</td>' : '<td class="n">–</td><td>–</td><td>' + confPill('onvoldoende data') + '</td>';
  const nameOf = (r, id) => { const c = r.clusters.find((x) => x.id === id); return c ? c.naam : id; };

  /* ---- sections of the tab SEO ---- */
  function summary(r) {
    const list = (items) => items.length ? '<ul>' + items.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '<span class="sub">Geen.</span>';
    return '<div class="td-card seo-wide"><h3>Samenvatting van de markt</h3>' +
      '<span class="sub">Analyse over ' + esc(monthName(r.analyseMaand)) + '. Trends meet relatieve zoekinteresse in Nederland, geen aantallen zoekopdrachten.</span>' +
      '<h4>Feiten (uit de gegevens)</h4>' + list(r.samenvatting.feiten) +
      '<h4>Interpretaties (mogelijke verklaringen)</h4>' + list(r.samenvatting.interpretaties) +
      '<h4>Hypotheses (nog te toetsen)</h4>' + list(r.samenvatting.hypotheses) +
      '<details><summary class="sub">Aannames achter deze analyse</summary>' + list(r.samenvatting.aannames) + '</details></div>';
  }
  function advice(r) {
    const a = r.advies;
    if (!a.acties.length) return '<div class="td-card seo-wide"><h3>Advies deze maand</h3><p><b>Niets wijzigen.</b> ' + esc(a.nietsWijzigen || '') + '</p><span class="sub">Dit is een voorstel uit vaste regels, geen AI. De uitgebreide managementreview staat bij KPI, Overzicht.</span></div>';
    return '<div class="td-card seo-wide"><h3>Advies deze maand (hooguit drie acties)</h3><span class="sub">Voorstellen uit vaste regels, geen AI. Goedkeuren doe je via de managementreview bij KPI, Overzicht; hier gebeurt niets automatisch.</span>' + a.acties.map((x) =>
      '<div class="seo-rec"><div><span class="seo-tag">' + esc(x.prioriteit) + '</span><b>' + esc(x.titel) + '</b> ' + confPill(x.betrouwbaarheid) + '</div>' +
      '<div class="why"><b>Aanleiding:</b> ' + esc(x.aanleiding) + '</div>' +
      '<div class="why"><b>Onderliggende gegevens:</b> ' + esc(x.gegevens.join(' ')) + '</div>' +
      '<div class="why"><b>Interpretatie:</b> ' + esc(x.interpretatie) + '</div>' +
      '<div class="why"><b>Actie:</b> ' + esc(x.actie) + '</div>' +
      '<div class="why"><b>Verwachte impact:</b> ' + esc(x.verwachteImpact) + ' · <b>Inspanning:</b> ' + esc(x.inspanning) + '</div>' +
      '<div class="why"><b>Meetbaar:</b> ' + esc(x.succesindicator) + ' (' + esc(x.kpiId) + ') · <b>Evalueren op:</b> ' + esc(day(x.evaluatieDatum)) + '</div></div>').join('') + '</div>';
  }
  function categories(r) {
    const rows = r.clusters.map((c) => '<tr><td class="q">' + esc(c.naam) + '<span class="sub"> ' + esc(c.leesbareTermen) + ' van ' + esc(c.termen) + ' termen leesbaar</span></td>' + cmpCell(c.maand) + cmpCell(c.dagen90Jaar) + '</tr>').join('');
    return '<div class="td-card seo-wide"><h3>Ontwikkeling per productcategorie</h3><span class="sub">Verandering van de zoekinteresse (mediaan van de termen). Links: laatste volledige maand tegen de maand ervoor. Rechts: laatste 90 dagen tegen dezelfde periode vorig jaar. Clusters vergelijken we alleen op verandering, nooit op grootte.</span>' +
      '<div class="vk-scroll"><table class="td-table"><thead><tr><th>Cluster</th><th class="n" colspan="3">Maand</th><th class="n" colspan="3">90 dagen, jaar op jaar</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }
  function compare(r) {
    const rows = r.clusters.map((c) => '<tr><td class="q">' + esc(c.naam) + '</td>' + cmpCell(c.maand) + cmpCell(c.maandZonderSeizoen) + cmpCell(c.jaar) + '</tr>').join('');
    return '<div class="td-card seo-wide"><h3>Maand- en jaarvergelijking</h3><span class="sub">Maand op maand, dezelfde maand zonder het seizoen (gedeeld door wat een gemiddeld jaar zou doen) en dezelfde maand vorig jaar.</span>' +
      '<div class="vk-scroll"><table class="td-table"><thead><tr><th>Cluster</th><th class="n" colspan="3">Maand op maand</th><th class="n" colspan="3">Zonder seizoen</th><th class="n" colspan="3">Jaar op jaar</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }
  function history(r) {
    return '<div class="td-card seo-wide"><h3>Historische zoektrends (vijf jaar)</h3><span class="sub">Per cluster het gemiddelde van de termen, elke term ten opzichte van zijn eigen gemiddelde (gemiddelde = 100). Alleen de vorm telt, de hoogte niet.</span><div class="mt-sparks">' +
      r.clusters.map((c) => '<div><b>' + esc(c.naam) + '</b>' + spark(c.reeks) + '</div>').join('') + '</div></div>';
  }
  function calendar(r) {
    const rows = r.clusters.map((c) => '<div class="mt-row"><b>' + esc(c.naam) + '</b>' + heat(c.seizoen.profiel, c.seizoen.piekmaanden) +
      (c.seizoen.volgendeGolf ? '<span class="sub">Volgende stijging: <b>' + esc(monthName(c.seizoen.volgendeGolf.maand)) + '</b> (' + esc(c.seizoen.volgendeGolf.wekenTot) + ' weken). Voorbereiden tussen ' + esc(day(c.seizoen.volgendeGolf.voorbereidenVanaf)) + ' en ' + esc(day(c.seizoen.volgendeGolf.voorbereidenTot)) + ': ' + esc(c.seizoen.volgendeGolf.fase) + '.</span>' : '') + '</div>').join('');
    return '<div class="td-card seo-wide"><h3>Seizoenskalender</h3><span class="sub">Gemiddeld jaarpatroon uit vijf jaar. Donkerder is meer interesse; een omlijnde maand is een piek. Dit is een historische seizoensverwachting, geen zekere voorspelling. Het voorbereidingsvenster van 8 tot 4 weken is een hypothese.</span>' + rows + '</div>';
  }
  function outlook(r) {
    const rows = r.clusters.filter((c) => c.seizoen.verwachting.length).map((c) => '<tr><td class="q">' + esc(c.naam) + '</td>' + c.seizoen.verwachting.map((v) => '<td class="n">' + esc(change(v.verhouding)) + '<span class="sub"> (' + esc(change(v.laagste)) + ' tot ' + esc(change(v.hoogste)) + ')</span></td>').join('') + '<td>' + confPill(c.seizoen.jaren >= 4 ? 'middel' : 'laag') + '</td></tr>').join('');
    const months = r.clusters.find((c) => c.seizoen.verwachting.length);
    return '<div class="td-card seo-wide"><h3>Verwachting komende 90 dagen</h3><span class="sub">Wat een gemiddeld jaar deed in de komende drie maanden, ten opzichte van de analysemaand. Tussen haakjes de laagste en hoogste van de afgelopen jaren. Een historische verwachting, geen voorspelling.</span>' +
      (rows ? '<div class="vk-scroll"><table class="td-table"><thead><tr><th>Cluster</th>' + (months ? months.seizoen.verwachting.map((v) => '<th class="n">' + esc(monthName(v.maand)) + '</th>').join('') : '') + '<th>Zekerheid</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<p class="td-empty">Nog te weinig historie voor een verwachting.</p>') + '</div>';
  }
  function rising(r) {
    const hits = r.termen.filter((t) => t.betrouwbaarheid !== 'te klein').map((t) => ({ t, c: [t.dagen90Jaar, t.maand, t.dagen90].find((x) => x.richting === 'stijgt' && x.betrouwbaarheid !== 'onvoldoende data') })).filter((x) => x.c).sort((a, b) => (b.c.verhouding || 0) - (a.c.verhouding || 0)).slice(0, 10);
    return '<div class="td-card"><h3>Snel stijgende zoekwoorden</h3><span class="sub">Termen met een leesbaar patroon waarvan de interesse duidelijk stijgt. Een stijging van een kleine term zegt weinig: let op de betrouwbaarheid.</span>' +
      (hits.length ? '<table class="td-table"><thead><tr><th>Term</th><th class="n">Verandering</th><th>Zekerheid</th></tr></thead><tbody>' + hits.map((x) => '<tr><td class="q">' + esc(x.t.term) + '<span class="sub"> ' + esc(nameOf(r, x.t.cluster)) + '</span></td><td class="n">' + esc(change(x.c.verhouding)) + '</td><td>' + confPill(x.c.betrouwbaarheid) + '</td></tr>').join('') + '</tbody></table>' : '<p class="td-empty">Geen term stijgt deze maand duidelijk én betrouwbaar.</p>') + '</div>';
  }
  function proposals(r) {
    return '<div class="td-card"><h3>Nieuwe zoekwoordkansen</h3><span class="sub">Voorstellen uit de gerelateerde zoekopdrachten van Google. Ze zijn niet automatisch gevolgd. Wil je er een volgen, voeg hem dan toe in <code>data/markt-trends/zoekwoorden.json</code> (zie docs/markt-trends.md).</span>' +
      (r.voorstellen.length ? '<table class="td-table"><thead><tr><th>Zoekopdracht</th><th>Soort</th><th>Past bij</th></tr></thead><tbody>' + r.voorstellen.map((p) => '<tr><td class="q">' + esc(p.query) + '<span class="sub"> bij "' + esc(p.bron) + '"</span></td><td>' + esc(p.soort === 'stijgend' ? (p.doorbraak ? 'stijgend (doorbraak)' : 'stijgend') : 'top') + '</td><td>' + esc(p.cluster ? nameOf(r, p.cluster) : 'geen cluster') + '</td></tr>').join('') + '</tbody></table>' : '<p class="td-empty">Geen nieuwe voorstellen. Ze komen uit de gerelateerde zoekopdrachten van de volledige run.</p>') + '</div>';
  }
  function versusOwn(r) {
    const own = r.eigen;
    const sig = r.signalen.filter((s) => !['geen-landingspagina', 'beperkt-aanbod'].includes(s.code));
    let h = '<div class="td-card seo-wide"><h3>Markt tegenover onze eigen SEO-prestaties</h3>';
    if (!own) return h + '<span class="sub">Search Console is deze maand niet gelezen: geen vergelijking met onze eigen prestaties.</span></div>';
    const rows = own.clusters.map((o) => {
      const c = r.clusters.find((x) => x.id === o.cluster);
      const ratio = o.nu && o.vorige && o.vorige.vertoningen > 0 ? o.nu.vertoningen / o.vorige.vertoningen : null;
      return '<tr><td class="q">' + esc(c ? c.naam : o.cluster) + '</td><td>' + (c ? esc(ARROW[c.maand.richting]) : '') + '</td><td class="n">' + (o.nu ? nf.format(o.nu.vertoningen) : '–') + '</td><td class="n">' + esc(change(ratio)) + '</td><td class="n">' + (o.nu && o.nu.positie !== null ? esc(String(o.nu.positie).replace('.', ',')) : '–') + '</td></tr>';
    }).join('');
    h += '<span class="sub">Markt: verandering van de zoekinteresse in ' + esc(monthName(r.analyseMaand)) + '. Wij: Google-vertoningen van dezelfde zoekvragen (' + esc(own.opmerking) + ')</span>' +
      '<div class="vk-scroll"><table class="td-table"><thead><tr><th>Cluster</th><th>Markt</th><th class="n">Onze vertoningen</th><th class="n">Ten opzichte van vorige maand</th><th class="n">Positie</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    h += '<h4>Signalen (mogelijke verklaringen, geen bewezen oorzaken)</h4>' + (sig.length ? sig.map((s) => '<div class="seo-rec"><div><b>' + esc(s.titel) + '</b> <span class="sub">' + esc(nameOf(r, s.cluster)) + '</span> ' + confPill(s.betrouwbaarheid) + '</div><div class="why">' + esc(s.feiten.join(' ')) + '</div><div class="why">' + esc(s.interpretatie) + '</div></div>').join('') : '<p class="td-empty">Geen afwijking tussen markt en eigen prestaties die betrouwbaar genoeg is om te melden.</p>');
    return h + '</div>';
  }
  function opportunities(r) {
    const sig = r.signalen.filter((s) => ['geen-landingspagina', 'beperkt-aanbod'].includes(s.code));
    return '<div class="td-card"><h3>Mogelijke content- en assortimentskansen</h3><span class="sub">Zoekvraag zonder eigen pagina, of toenemende vraag bij een klein productaanbod.</span>' +
      (sig.length ? sig.map((s) => '<div class="seo-rec"><div><b>' + esc(s.titel) + '</b>' + (s.term ? ' "' + esc(s.term) + '"' : '') + ' ' + confPill(s.betrouwbaarheid) + '</div><div class="why">' + esc(s.feiten.join(' ')) + '</div><div class="why">' + esc(s.interpretatie) + '</div></div>').join('') : '<p class="td-empty">Geen kansen gesignaleerd.</p>') + '</div>';
  }
  function quality(r) {
    const k = r.kwaliteit;
    const list = (items) => items.length ? items.map(esc).join(', ') : 'geen';
    return '<div class="td-card"><h3>Datakwaliteit en betrouwbaarheid</h3>' +
      '<table class="td-table"><tbody><tr><td class="q">Termen gevolgd</td><td class="n">' + esc(k.termenTotaal) + '</td></tr><tr><td class="q">Termen met een leesbaar patroon</td><td class="n">' + esc(k.leesbaar) + '</td></tr></tbody></table>' +
      '<span class="sub"><b>Te klein of patroon herhaalt zich niet</b> (tellen niet mee): ' + list(k.teKlein) + '</span>' +
      '<span class="sub"><b>Gedomineerd door een veel grotere term in dezelfde aanvraag</b> (afrondingsfout groot): ' + list(k.verdronken) + '</span>' +
      '<span class="sub"><b>Mogelijke incidentele piek deze maand</b> (lagere betrouwbaarheid): ' + list(k.pieken) + '</span>' +
      (k.opmerkingen.length ? '<ul>' + k.opmerkingen.map((x) => '<li class="sub">' + esc(x) + '</li>').join('') + '</ul>' : '') +
      '<span class="sub">Een 0 betekent "onder de drempel van Google", niet "niemand zoekt". Betrouwbaarheid: hoog = groot en stabiel patroon; middel = leesbaar maar kleiner; laag = klein of onrustig; onvoldoende data = niet gelezen.</span></div>';
  }
  function usage(r) {
    const run = r.run;
    const used = run.verbruiktDezeMaand;
    return '<div class="td-card"><h3>API-gebruik en kosten</h3>' +
      '<table class="td-table"><tbody>' +
      '<tr><td class="q">Bron</td><td class="n">' + esc(run.bronNaam) + '</td></tr>' +
      '<tr><td class="q">Abonnement</td><td class="n">' + esc(r.kosten.abonnement) + '</td></tr>' +
      '<tr><td class="q">Kosten per maand</td><td class="n">€' + esc(String(r.kosten.eurPerMaand).replace('.', ',')) + '</td></tr>' +
      '<tr><td class="q">Aanvragen deze run</td><td class="n">' + esc(run.aanvragenDezeRun) + '</td></tr>' +
      '<tr><td class="q">Verbruikt deze maand</td><td class="n">' + esc(used) + ' van ' + esc(run.maandLimiet) + '</td></tr>' +
      '<tr><td class="q">Eigen budget over</td><td class="n">' + esc(run.budgetOver) + '</td></tr>' +
      '<tr><td class="q">Volgens SerpApi nog over (plan)</td><td class="n">' + (run.providerOver === null ? 'onbekend' : esc(run.providerOver)) + '</td></tr>' +
      '<tr><td class="q">Verwacht per maand (volledige run)</td><td class="n">' + esc(run.verwachtPerMaand) + '</td></tr></tbody></table>' +
      '<span class="sub">' + esc(r.kosten.opmerking) + '</span></div>';
  }
  function status(r) {
    const run = r.run;
    const tone = run.status === 'geslaagd' ? '' : run.status === 'overgeslagen' ? '' : 'down';
    const w = run.waarschuwingen.concat(run.fouten);
    return '<div class="td-card"><h3>Status van de laatste automatische update</h3>' +
      '<div>' + pill('Run ' + run.status, tone) + ' ' + pill(run.provider) + '</div>' +
      '<table class="td-table"><tbody>' +
      '<tr><td class="q">Rapport gemaakt</td><td class="n">' + esc(day(r.gemaakt)) + '</td></tr>' +
      '<tr><td class="q">Laatste geslaagde update</td><td class="n">' + (run.laatsteSucces ? esc(day(run.laatsteSucces)) : 'nog geen') + '</td></tr>' +
      '<tr><td class="q">Analysemaand</td><td class="n">' + esc(monthName(r.analyseMaand)) + '</td></tr>' +
      '<tr><td class="q">Volledigheid</td><td class="n">' + esc(run.volledigheid.groepen.binnen) + ' van ' + esc(run.volledigheid.groepen.totaal) + ' groepen · ' + esc(run.volledigheid.gerelateerd.binnen) + ' van ' + esc(run.volledigheid.gerelateerd.totaal) + ' gerelateerd</td></tr>' +
      '<tr><td class="q">Configuratie en analyse</td><td class="n">' + esc(r.configVersie) + ' · ' + esc(r.analyseVersie) + '</td></tr></tbody></table>' +
      (run.overgenomen.length ? '<span class="sub"><b>Overgenomen uit een eerdere run</b> (deze maand niet opgehaald): ' + esc(run.overgenomen.join(', ')) + '</span>' : '') +
      (w.length ? '<ul>' + w.map((x) => '<li class="sub">' + esc(x) + '</li>').join('') + '</ul>' : '') +
      (run.recenteRuns.length ? '<details><summary class="sub">Recente runs</summary><table class="td-table"><thead><tr><th>Tijdstip</th><th>Aanleiding</th><th>Status</th><th class="n">Aanvragen</th></tr></thead><tbody>' + run.recenteRuns.slice().reverse().map((x) => '<tr><td>' + esc(day(x.eind)) + '</td><td>' + esc(x.aanleiding) + '</td><td>' + esc(x.status) + '</td><td class="n">' + esc(x.aanvragen) + '</td></tr>').join('') + '</tbody></table></details>' : '') + '</div>';
  }

  /* The whole part for the tab SEO. */
  function section(c) {
    const s = read(c);
    if (s.state !== 'ok') return '<div class="td-card"><h3>Markt &amp; Trends</h3><span class="sub">' + esc(s.reden) + '</span></div>';
    const r = s.r;
    const warn = r.run.waarschuwingen.length || r.run.status === 'mislukt' || r.run.status === 'gedeeltelijk'
      ? '<div class="td-card kp-warn seo-wide"><h3>Let op</h3><span class="sub">' + esc((r.run.status === 'mislukt' ? 'De laatste run is mislukt: deze cijfers zijn de laatste geldige dataset (laatste succes ' + (r.run.laatsteSucces ? day(r.run.laatsteSucces) : 'onbekend') + '). ' : '') + r.run.waarschuwingen.join(' ')) + '</span></div>'
      : '';
    return '<h3 class="mt-title">Markt &amp; Trends</h3><div class="td-grid mt-grid">' + warn + summary(r) + advice(r) + categories(r) + compare(r) + history(r) + calendar(r) + outlook(r) + rising(r) + proposals(r) + versusOwn(r) + opportunities(r) + quality(r) + usage(r) + status(r) + '</div>' +
      '<p class="note">Google Trends geeft relatieve interesse (0 tot 100 binnen één aanvraag), geen zoekvolume, omzetpotentieel of marktaandeel. Signalen zijn mogelijke verklaringen, geen bewezen oorzaken. Aanbevelingen komen uit vaste regels (' + esc(r.analyseVersie) + '), niet uit een model.</p>';
  }

  /* The compact summary for KPI, Overzicht. */
  function compact(c) {
    const s = read(c);
    if (s.state !== 'ok') return '<div class="td-card kp-wide"><h3>Markt &amp; Trends</h3><span class="sub">' + esc(s.state === 'fout' ? s.reden : 'Nog geen rapport.') + '</span></div>';
    const r = s.r;
    const top = r.advies.acties[0];
    const up = r.clusters.filter((x) => x.dagen90Jaar.richting === 'stijgt' && x.dagen90Jaar.betrouwbaarheid !== 'onvoldoende data').map((x) => x.naam);
    const down = r.clusters.filter((x) => x.dagen90Jaar.richting === 'daalt' && x.dagen90Jaar.betrouwbaarheid !== 'onvoldoende data').map((x) => x.naam);
    const wave = r.clusters.map((x) => x.seizoen.volgendeGolf && x.seizoen.volgendeGolf.fase === 'nu voorbereiden' ? x.naam : null).filter(Boolean);
    return '<div class="td-card kp-wide"><h3>Markt &amp; Trends</h3><span class="sub">' + esc(monthName(r.analyseMaand)) + ' · laatste update ' + (r.run.laatsteSucces ? esc(day(r.run.laatsteSucces)) : 'onbekend') + ' · ' + esc(r.run.verbruiktDezeMaand) + ' van ' + esc(r.run.maandLimiet) + ' API-aanvragen deze maand' + (r.run.status === 'mislukt' ? ' · <b>laatste run mislukt, oude gegevens</b>' : '') + '</span>' +
      '<ul><li>Zoekinteresse jaar op jaar (90 dagen): ' + (up.length ? 'stijgt bij ' + esc(up.join(', ')) : 'geen cluster stijgt betrouwbaar') + (down.length ? '; daalt bij ' + esc(down.join(', ')) : '') + '.</li>' +
      (wave.length ? '<li>Voorbereidingsvenster seizoensgolf is open voor ' + esc(wave.join(', ')) + ' (historische verwachting).</li>' : '') +
      '<li>' + (top ? 'Eerste voorstel: ' + esc(top.titel) + ' ' + confPill(top.betrouwbaarheid) : esc(r.advies.nietsWijzigen || 'Geen actie voorgesteld.')) + '</li></ul>' +
      '<span class="sub">Volledig overzicht: tabblad <a href="#seo">SEO</a>, onderdeel Markt &amp; Trends. De gegevens zitten ook in het analysepakket voor ChatGPT.</span></div>';
  }

  const API = { read, section, compact, monthName };
  if (typeof window !== 'undefined') window.JhsMarkt = API;

  /* ---- the page: draw into the tab SEO and KPI Overzicht when the figures are open ---- */
  if (typeof document === 'undefined') return;
  const seoBox = document.getElementById('markt-body');
  const kpiBox = document.getElementById('kp-markt');
  const figures = () => { const f = window.jhsCijfers; return f && !f.locked ? f : null; };
  function render() {
    const f = figures();
    if (seoBox) seoBox.innerHTML = f ? section(f.c) : '';
    if (kpiBox) {
      const v = window.JhsKpiView;
      const show = !!f && !!v && v.getTab() === 'overzicht';
      kpiBox.hidden = !show;
      kpiBox.innerHTML = show ? compact(f.c) : '';
    }
  }
  window.addEventListener('jhs-cijfers', render);
  window.addEventListener('jhs-kpi-view', render);
  window.addEventListener('hashchange', render);
  render();
})();
