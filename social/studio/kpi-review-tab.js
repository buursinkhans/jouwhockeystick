/*
 * Management review and action list inside the tab KPI, part Overzicht (opdracht 06). Draws what social/studio/kpi-review.js
 * calculates and stores reviews and actions in the studio database (collections `reviews` and `acties`, read admin, write owner).
 * It sends nothing anywhere: the owner copies the package by hand, and pastes the answer back. Every text from a review is
 * drawn escaped, never as markup.
 */
(() => {
  'use strict';
  const R = window.JhsReview;
  const K = window.JhsKpi;
  const O = window.JhsOverview;
  const box = document.getElementById('kp-review');
  if (!R || !K || !O || !box) return;

  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const nf = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 0 });
  const day = (iso) => (iso ? new Date(String(iso).slice(0, 10) + 'T12:00:00Z').toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '–');
  const range = (p) => (p ? day(p.start) + ' t/m ' + day(p.end) : '–');
  const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' });
  const TYPE_TEXT = { tweewekelijks: 'Tweewekelijkse review', maand: 'Maandreview', kwartaal: 'Kwartaalreview', vrij: 'Vrij gekozen periode' };
  /* The review types suggest a period of the central period choice; "vrij" leaves the choice as it is. */
  const PERIOD_FOR = { tweewekelijks: 'd14', maand: 'vorigeMaand', kwartaal: 'vorigKwartaal' };
  const AFFILIATE_TARGET = { 'AFF-01': 'verkopen', 'AFF-02': 'affiliateOmzet' };
  const SECTION = { open: ['voorgesteld', 'goedgekeurd', 'gepland', 'in_uitvoering'], evaluate: ['uitgevoerd', 'te_evalueren'], later: ['uitgesteld'], done: ['afgerond', 'afgewezen'] };

  let db = null;
  let isOwner = false;
  let reviews = [];
  let actions = [];
  let type = 'maand';
  let packet = null;
  let packetText = '';
  let packetBlocked = '';
  let importText = '';
  let importResult = null;
  let selected = null;
  let message = '';
  const notes = {};
  const evals = {};
  const openDetails = {};

  const view = () => window.JhsKpiView;
  const figures = () => { const f = window.jhsCijfers; return f && !f.locked ? f : null; };
  const visible = () => R.visibleActions(actions, reviews);
  const rowsFor = (kind) => { const f = figures(); return f ? O.overview(f.c, window.jhsVerkoop, kind, today()).rijen : []; };
  const rowOf = (kpiId, kind) => rowsFor(kind).find((r) => r.id === kpiId) || null;
  const kindForDays = (n, fallback) => (n === 14 ? 'd14' : n >= 29 && n <= 31 ? 'd30' : n >= 89 && n <= 92 ? 'd90' : fallback);
  const lengthOf = (p) => Math.round((Date.parse(p.end + 'T00:00:00Z') - Date.parse(p.start + 'T00:00:00Z')) / 86400000) + 1;

  /* ---- the analysis package ---- */
  function queryState(id) { const reg = window.JhsRegistry && window.JhsRegistry.queries && window.JhsRegistry.queries[id]; return reg && reg.validatie ? reg.validatie.state : 'niet_gevalideerd'; }
  function buildInput() {
    const f = figures();
    const v = window.jhsVerkoop;
    const kind = view().getPeriod();
    const targets = view().getTargets();
    const rows = rowsFor(kind);
    const reg = window.JhsRegistry || {};
    const keyOf = (id) => (reg.studioKeys && reg.studioKeys[id]) || AFFILIATE_TARGET[id] || null;
    const insight = f && f.c && f.c.inzicht && f.c.inzicht.ok ? f.c.inzicht.value : null;
    const z = insight && insight.zoektermen && insight.zoektermen.ok ? insight.zoektermen.waarde : null;
    const zoekToont = ['top3', 'top10', 'top20'].every((k) => O.SHOWS[K.gateOf(k)]);
    const paginas = insight && insight.paginas && insight.paginas.ok ? insight.paginas : null;
    const analyses = [];
    const nietVrijgegeven = [];
    Object.keys(reg.queries || {}).filter((id) => id !== 'GP').forEach((id) => {
      const q = insight && insight.queries ? insight.queries[id] : null;
      if (!O.SHOWS[queryState(id)] || !q || !q.ok) { nietVrijgegeven.push(id); return; }
      analyses.push({ id, titel: reg.queries[id].titel, eigenMeetperiode: q.periode, periode: q.periode, kolommen: q.tabel.kolommen, rijen: q.tabel.rijen.slice(0, 15) });
    });
    let kwaliteit = null;
    try { kwaliteit = O.quality(f.c, v, today()); } catch { kwaliteit = null; }
    return {
      now: new Date().toISOString(), type, periodLabel: K.PERIODS[kind] || kind, today: today(), rows,
      targetFor: (row) => { const key = keyOf(row.id); return key && targets && row.periode && row.periode.start ? K.targetRange(targets, key, row.periode.start, row.periode.end, 'primair') : null; },
      zoek: { z, toont: zoekToont },
      pagina: paginas ? { rijen: paginas.rijen, periode: insight.periode, toont: !!O.SHOWS[queryState('GP')] } : null,
      analyses, nietVrijgegeven, kwaliteit, reviews, actions: visible(),
      markt: f && f.c && f.c.markt && f.c.markt.ok ? f.c.markt.value : null,
      /* GEO over 14 or 90 days when that period is chosen, else over 30. */
      geo: window.JhsGeo ? window.JhsGeo.packet(f && f.c ? f.c.geo : null, kind === 'd14' ? 14 : kind === 'd90' ? 90 : 30, new Date().toISOString()) : null,
    };
  }
  function makePacket() {
    if (!figures()) { message = 'De cijfers zijn nog niet geopend.'; return; }
    packet = R.buildPacket(buildInput());
    packetText = JSON.stringify(packet, null, 1);
    const leaks = R.scanForLeaks(packetText);
    packetBlocked = leaks.length ? 'Het pakket is niet vrijgegeven: het lijkt ' + leaks.join(', ') + ' te bevatten. Meld dit; er is niets gekopieerd.' : '';
    if (packetBlocked) { packet = null; packetText = ''; }
  }

  /* ---- drawing ---- */
  const pill = (t, cls) => '<span class="pill' + (cls ? ' ' + cls : '') + '">' + esc(t) + '</span>';
  const list = (items, fn) => (items && items.length ? '<ul>' + items.map((x) => '<li>' + fn(x) + '</li>').join('') + '</ul>' : '<span class="sub">Geen.</span>');
  const ids = (x) => (x && x.length ? ' ' + x.map((i) => pill(i)).join(' ') : '');
  const textarea = (id, value, attrs) => '<textarea id="' + id + '" rows="8" spellcheck="false" ' + (attrs || '') + '>' + esc(value) + '</textarea>';
  const details = (key, title, inner, extra) => '<details class="td-card kp-wide" data-open="' + key + '"' + (openDetails[key] ? ' open' : '') + '><summary><b>' + esc(title) + '</b>' + (extra ? ' · ' + esc(extra) : '') + '</summary>' + inner + '</details>';

  function actionCard(a) {
    const owner = isOwner;
    const moves = (R.TRANSITIONS[a.status] || []).map((to) => '<button type="button" class="chip" data-act="move" data-id="' + esc(a.id) + '" data-to="' + to + '">' + esc(R.STATUS_TEXT[to]) + '</button>').join(' ');
    const needsNote = (R.TRANSITIONS[a.status] || []).some((to) => to === 'uitgesteld' || to === 'afgewezen');
    const dupe = a.mogelijkDubbelVan ? '<span class="sub">Mogelijk dubbel met ' + esc(a.mogelijkDubbelVan) + '. Er is niets samengevoegd of verwijderd.</span>' : '';
    const base = a.baseline ? '<span class="sub">Uitgangswaarde: ' + esc(nf.format(a.baseline.waarde)) + ' (' + esc(range(a.baseline.periode)) + ', ' + esc(a.baseline.bron || 'bron onbekend') + ', definitie ' + esc(a.baseline.definitieVersie || '?') + ')</span>' : (['goedgekeurd', 'gepland', 'in_uitvoering', 'uitgevoerd', 'te_evalueren'].includes(a.status) ? '<span class="sub">Geen uitgangswaarde vastgelegd: de KPI had bij het goedkeuren geen vrijgegeven waarde.</span>' : '');
    const result = a.resultaat ? '<span class="sub"><b>Uitkomst (bevestigd ' + esc(day(a.resultaat.bevestigdOp)) + '):</b> ' + esc(R.OUTCOME_TEXT[a.resultaat.uitkomst] || a.resultaat.uitkomst) + (a.resultaat.notitie ? ' · ' + esc(a.resultaat.notitie) : '') + '</span>' : '';
    const history = (a.historie || []).length > 1 ? '<details><summary class="sub">Geschiedenis</summary>' + list(a.historie, (h) => esc(R.STATUS_TEXT[h.status] || h.status) + ' · ' + esc(day(h.op)) + (h.notitie ? ' · ' + esc(h.notitie) : '')) + '</details>' : '';
    const copy = ['goedgekeurd', 'gepland', 'in_uitvoering'].includes(a.status) ? '<button type="button" class="chip" data-act="copy-action" data-id="' + esc(a.id) + '">Kopieer als opdracht</button>' : '';
    return '<div class="td-card kp-act" data-action="' + esc(a.id) + '"><div><b>' + esc(a.titel) + '</b> ' + pill(R.STATUS_TEXT[a.status], a.status === 'voorgesteld' ? '' : 'up') + (a.categorie ? ' ' + pill(a.categorie) : '') + '</div>' +
      '<span class="sub">' + esc(a.omschrijving) + '</span>' +
      '<span class="sub">Impact: ' + esc(a.impact) + ' · Inspanning: ' + esc(a.inspanning) + ' · Kosten: ' + esc(a.kosten) + ' · KPI: ' + esc(a.kpiId) + ' · Beoogd resultaat: ' + esc(a.beoogdResultaat) + ' · Evaluatie: ' + esc(day(a.evaluatieDatum)) + '</span>' +
      '<span class="sub">' + esc(a.id) + ' · uit review ' + esc(a.reviewId) + ' · toegevoegd ' + esc(day(a.toegevoegd)) + '</span>' + dupe + base + result +
      (a.notities ? '<span class="sub">Notitie: ' + esc(a.notities) + '</span>' : '') +
      (owner && R.TRANSITIONS[a.status].length ? '<div class="kp-moves">' + (needsNote ? '<input type="text" maxlength="400" placeholder="Reden of notitie (verplicht bij uitstellen en afwijzen)" data-note="' + esc(a.id) + '" value="' + esc(notes[a.id] || '') + '" aria-label="Reden of notitie bij ' + esc(a.titel) + '">' : '') + moves + '</div>' : '') +
      (owner && SECTION.evaluate.includes(a.status) ? evaluationBlock(a) : '') + copy + history + '</div>';
  }

  function evaluationBlock(a) {
    const baseKind = a.baseline ? kindForDays(lengthOf(a.baseline.periode), view().getPeriod()) : view().getPeriod();
    const row = rowOf(a.kpiId, baseKind);
    const goal = evals[a.id] && evals[a.id].doel !== '' && evals[a.id].doel !== undefined ? Number(evals[a.id].doel) : undefined;
    const proposal = R.evaluateAction(a, row, { doelwaarde: Number.isFinite(goal) ? goal : undefined });
    const state = evals[a.id] || {};
    const chosen = state.uitkomst || proposal.uitkomst;
    return '<div class="kp-eval"><span class="sub"><b>Voorstel van de Studio:</b> ' + esc(R.OUTCOME_TEXT[proposal.uitkomst]) + ' (' + esc(proposal.redenen.join(' ')) + ')' + (proposal.verschil ? ' · verschil ' + esc(proposal.verschil.relatief) + '%' : '') + ' Vergeleken met de periode ' + esc(row ? range(row.periode) : 'onbekend') + '.</span>' +
      '<span class="sub">' + esc(proposal.let_op) + ' Jij bevestigt de uitkomst.</span>' +
      '<label class="sub">Doelwaarde (optioneel) <input type="number" step="any" data-eval-doel="' + esc(a.id) + '" value="' + esc(state.doel ?? '') + '"></label> ' +
      '<label class="sub">Uitkomst <select data-eval-uitkomst="' + esc(a.id) + '">' + R.OUTCOMES.map((o) => '<option value="' + o + '"' + (o === chosen ? ' selected' : '') + '>' + esc(R.OUTCOME_TEXT[o]) + '</option>').join('') + '</select></label> ' +
      '<input type="text" maxlength="400" placeholder="Toelichting bij de uitkomst" data-eval-note="' + esc(a.id) + '" value="' + esc(state.notitie || '') + '" aria-label="Toelichting bij de uitkomst"> ' +
      '<button type="button" class="chip" data-act="finish" data-id="' + esc(a.id) + '" data-voorstel="' + esc(proposal.uitkomst) + '">Bevestig en rond af</button></div>';
  }

  function reviewBody(r) {
    const fact = (x) => esc(x.text) + ids(x.kpiIds);
    return '<span class="sub">Reviewdatum ' + esc(day(r.reportDate)) + ' · analyseperiode ' + esc(range(r.analysisPeriod)) + ' · vergelijking ' + esc(range(r.comparisonPeriod)) + ' · auteur ' + esc(r.author ? r.author.name + (r.author.model ? ' (' + r.author.model + ')' : '') : '') + ' · ' + esc(r.reviewId) + (r.corrects ? ' · correctie op ' + esc(r.corrects) : '') + '</span>' +
      '<span class="sub">Gebruikte bronnen: ' + (r.dataSources.length ? r.dataSources.map((s) => esc(s.kpiId + (s.definitionVersion ? ' ' + s.definitionVersion : '') + (s.snapshot ? ' (stand ' + day(s.snapshot) + ')' : ''))).join(', ') : 'niet opgegeven') + '. Beperkingen: ' + esc((r.dataQuality.limitations.concat(r.dataQuality.missing)).join('; ') || 'geen opgegeven') + '</span>' +
      '<h4>Managementsamenvatting</h4><p>' + esc(r.summary) + '</p>' +
      '<h4>Feiten</h4>' + list(r.facts, fact) +
      '<h4>Hypotheses (nog te toetsen)</h4>' + list(r.hypotheses, (h) => esc(h.text) + ' ' + pill('betrouwbaarheid ' + h.confidence) + (h.basis ? '<br><span class="sub">Onderbouwing: ' + esc(h.basis) + '</span>' : '') + '<br><span class="sub">Toetsen: ' + esc(h.howToTest) + '</span>') +
      '<h4>Risico\'s</h4>' + list(r.risks, (x) => pill(x.type) + ' ' + fact(x)) +
      '<h4>Aanbevelingen</h4>' + list(r.recommendations, (x) => fact(x) + (x.why ? '<br><span class="sub">Waarom: ' + esc(x.why) + '</span>' : '') + (x.successMeasure ? '<br><span class="sub">Succes: ' + esc(x.successMeasure) + (x.evaluateWhen ? ' · evaluatie: ' + esc(x.evaluateWhen) : '') + '</span>' : '')) +
      '<h4>Prioriteitsacties (door AI voorgesteld)</h4>' + list(r.priorityActions, (a) => '<b>' + esc(a.priority + '. ' + a.title) + '</b> ' + pill(a.category || 'zonder categorie') + '<br><span class="sub">' + esc(a.reason) + ' · Impact: ' + esc(a.expectedImpact) + ' · Inspanning: ' + esc(a.effort) + ' · Kosten: ' + esc(a.cost) + ' · KPI: ' + esc(a.kpiId) + ' · Evaluatie: ' + esc(day(a.evaluateOn)) + '</span>') +
      (r.previousActionsReview.length ? '<h4>Eerdere acties volgens deze review</h4>' + list(r.previousActionsReview, (p) => esc(p.actionId) + ': ' + esc(R.OUTCOME_TEXT[p.outcome]) + ' · ' + esc(p.note)) : '');
  }

  function summaryCard() {
    const s = R.schedule(reviews, visible(), today());
    const top = visible().filter((a) => R.OPEN_STATUSES.includes(a.status) && a.status !== 'uitgesteld').sort((x, y) => (x.prioriteit - y.prioriteit) || (x.toegevoegd < y.toegevoegd ? 1 : -1)).slice(0, 3);
    const last = s.laatste;
    return '<div class="td-card kp-wide"><h3>Managementcyclus</h3>' +
      '<span class="sub">Laatste review: ' + (last ? esc(TYPE_TEXT[last.type] || 'Review') + ' van ' + esc(day(last.reportDate)) + ' (analyseperiode ' + esc(range(last.analysisPeriod)) + ')' : 'nog geen') + ' · Volgende: ' + (s.volgende ? esc(day(s.volgende)) + (s.volgendeAchterstallig ? ' (achterstallig)' : '') : 'bereid de eerste voor') + '</span>' +
      '<div>' + pill(s.wachtOpBesluit.length + ' wachten op jouw besluit') + ' ' + pill(s.teEvalueren.length + ' te evalueren', s.teEvalueren.length ? 'down' : '') + ' ' + pill(s.achterstallig.length + ' achterstallig', s.achterstallig.length ? 'down' : '') + '</div>' +
      (top.length ? '<h4>Prioriteiten nu</h4>' + top.map(actionCard).join('') : '<span class="sub">Geen openstaande prioriteitsacties.</span>') + '</div>';
  }

  function preparePanel() {
    const chips = Object.keys(TYPE_TEXT).map((t) => '<button type="button" class="chip" data-act="type" data-type="' + t + '" aria-pressed="' + (t === type) + '">' + esc(TYPE_TEXT[t]) + '</button>').join(' ');
    const kind = view().getPeriod();
    const rows = rowsFor(kind);
    const periods = rows.length ? '<table class="td-table"><thead><tr><th>KPI</th><th>Periode</th><th>Vergeleken met</th><th>Stand</th></tr></thead><tbody>' + rows.map((r) => '<tr><td class="q">' + esc(r.naam) + '</td><td>' + esc(r.periode && r.periode.start ? range(r.periode) : '–') + '</td><td>' + esc(r.waarde !== null && r.vorigePeriode ? range(r.vorigePeriode) : '–') + '</td><td>' + esc(r.waarde !== null ? 'vrijgegeven' : 'niet vrijgegeven') + '</td></tr>').join('') + '</tbody></table>' : '';
    const stats = packetText ? '<span class="sub">Pakket van ' + nf.format(new Blob([packetText]).size / 1024) + ' KB, samengesteld ' + esc(day(packet.gemaakt)) + '. Controleer de tekst hieronder voordat je hem kopieert.</span>' : '';
    return '<span class="sub">Kies het type review; de periodekeuze hierboven volgt. Het pakket bevat alleen vrijgegeven, geaggregeerde cijfers en wordt nergens automatisch naartoe gestuurd. Wekelijkse analyses staan er met hun eigen meetperiode in.</span>' +
      '<div class="kp-chips">' + chips + '</div>' +
      '<span class="sub"><b>Gebruikt:</b> ' + esc(K.PERIODS[kind] || kind) + (rows.length ? ' (zie per KPI hieronder; bronnen lopen niet even ver)' : '') + '</span>' + periods +
      '<div><button type="button" class="chip" data-act="packet">Pakket samenstellen</button> ' +
      (packetText ? '<button type="button" class="chip" data-act="copy-packet">Kopieer pakket</button> <button type="button" class="chip" data-act="copy-prompt">Kopieer ChatGPT-prompt</button>' : '<button type="button" class="chip" data-act="copy-prompt">Kopieer ChatGPT-prompt</button>') + '</div>' +
      (packetBlocked ? '<p class="vk-err" role="alert">' + esc(packetBlocked) + '</p>' : '') + stats +
      (packetText ? textarea('kp-packet', packetText, 'readonly aria-label="Analysepakket"') : '') +
      '<span class="sub">Werkwijze: kopieer eerst de prompt en dan het pakket naar ChatGPT, vraag om de review, en plak het JSON-antwoord bij "Managementreview importeren".</span>';
  }

  function importPanel() {
    let result = '';
    if (importResult) {
      if (!importResult.ok) {
        result = '<div role="alert"><b>De review is niet geïmporteerd. Er is niets opgeslagen.</b>' + list(importResult.errors, (e) => (e.pad ? '<code>' + esc(e.pad) + '</code>: ' : '') + esc(e.melding)) + '</div>';
      } else {
        const rv = importResult.review;
        const dupes = importResult.duplicates;
        result = '<div><b>Preview: nog niets opgeslagen.</b>' + (importResult.warnings.length ? '<p class="sub">' + esc(importResult.warnings.join(' ')) + '</p>' : '') +
          (Object.keys(dupes).length ? '<p class="sub">Mogelijke dubbele acties: ' + esc(Object.entries(dupes).map(([n, o]) => n + ' lijkt op ' + o).join('; ')) + '. Ze worden wel toegevoegd, met een markering; er wordt niets samengevoegd.</p>' : '') +
          reviewBody(rv) +
          (isOwner ? '<div><button type="button" class="chip" data-act="confirm-import">Bevestigen en opslaan</button> <button type="button" class="chip" data-act="cancel-import">Annuleren</button></div>' : '<span class="sub">Alleen de eigenaar kan importeren.</span>') + '</div>';
      }
    }
    return '<span class="sub">Plak het JSON-antwoord van ChatGPT of kies een bestand (hoogstens 64 KB). De Studio controleert het en toont eerst een preview. De inhoud wordt nooit uitgevoerd en bevat geen cijfers die de bronnen overschrijven.</span>' +
      textarea('kp-import', importText, 'aria-label="Managementreview als JSON" placeholder="Plak hier de JSON"') +
      '<div><input type="file" id="kp-importfile" accept=".json,application/json" aria-label="JSON-bestand kiezen"> <button type="button" class="chip" data-act="check-import">Controleer</button> <button type="button" class="chip" data-act="cancel-import">Leegmaken</button></div>' + result;
  }

  function historyPanel() {
    if (!reviews.length) return '<span class="sub">Er zijn nog geen reviews opgeslagen.</span>';
    const chosen = reviews.find((r) => r.reviewId === selected) || reviews[0];
    const json = JSON.stringify(chosen, null, 1);
    return '<label class="sub">Review <select id="kp-pick">' + reviews.map((r) => '<option value="' + esc(r.reviewId) + '"' + (r.reviewId === chosen.reviewId ? ' selected' : '') + '>' + esc(day(r.reportDate) + ' · ' + (TYPE_TEXT[r.type] || r.type)) + '</option>').join('') + '</select></label>' +
      reviewBody(chosen) +
      (chosen.pakket ? '<span class="sub">Gebaseerd op het pakket van ' + esc(day(chosen.pakket.gemaakt)) + ' (' + esc(chosen.pakket.gekozenPeriode) + '). Een latere wijziging van een KPI verandert deze review niet.</span>' : '') +
      '<details><summary class="sub">JSON van deze review (export)</summary><button type="button" class="chip" data-act="copy-review" data-id="' + esc(chosen.reviewId) + '">Kopieer JSON</button>' + textarea('kp-export', json, 'readonly aria-label="JSON van de review"') + '</details>';
  }

  function actionsPanel() {
    const all = visible();
    const part = (title, statuses) => {
      const items = all.filter((a) => statuses.includes(a.status));
      return items.length ? '<h4>' + esc(title) + ' (' + items.length + ')</h4>' + items.map(actionCard).join('') : '';
    };
    return all.length ? part('Lopend', SECTION.open) + part('Te evalueren of uitgevoerd', SECTION.evaluate) + part('Uitgesteld', SECTION.later) + part('Afgerond of afgewezen', SECTION.done) : '<span class="sub">Er zijn nog geen acties. Ze ontstaan uit een geïmporteerde review en beginnen als voorgesteld.</span>';
  }

  function render() {
    const v = view();
    const show = v && v.getTab() === 'overzicht' && figures();
    box.hidden = !show;
    if (!show) return;
    const active = document.activeElement;
    if (active && box.contains(active) && /^(kp-import|kp-packet|kp-export)$/.test(active.id || '') ) return; // do not disturb typing or selecting
    box.innerHTML = summaryCard() +
      details('prepare', 'Managementreview voorbereiden', preparePanel()) +
      details('import', 'Managementreview importeren', importPanel(), importResult && importResult.ok ? 'preview' : '') +
      details('actions', 'Acties', actionsPanel(), visible().length ? String(visible().length) : '') +
      details('history', 'Eerdere reviews', historyPanel(), reviews.length ? String(reviews.length) : '') +
      (message ? '<p class="td-status" role="status">' + esc(message) + '</p>' : '') +
      (db ? '' : '<p class="sub">De database is niet beschikbaar: reviews en acties worden niet getoond of opgeslagen.</p>');
  }

  /* ---- actions of the owner ---- */
  async function copy(text, what) {
    try { await navigator.clipboard.writeText(text); message = what + ' gekopieerd.'; } catch { message = 'Kopiëren is niet gelukt: selecteer de tekst en kopieer met Ctrl+C.'; }
    render();
  }
  function actionText(a) {
    return ['Opdracht uit de managementreview (' + a.reviewId + ')', 'Actie ' + a.id + ': ' + a.titel, 'Omschrijving: ' + a.omschrijving, 'Reden: ' + a.aanbeveling.reden, 'KPI: ' + a.kpiId + ' · beoogd resultaat: ' + a.beoogdResultaat,
      'Randvoorwaarden: geen deployment, geen wijziging aan winkelrangschikking op basis van commissie, geen cijfers of strategie in openbare bestanden.', 'Laat het weten voordat je iets uitvoert dat niet in deze opdracht staat.'].join('\n');
  }
  function checkImport() {
    const f = figures();
    importResult = null;
    message = '';
    const check = R.validateReview(importText, { kpiIds: Object.keys((window.JhsRegistry && window.JhsRegistry.kpis) || {}), knownActionIds: visible().map((a) => a.id), existingReviewIds: reviews.map((r) => r.reviewId), today: today() });
    if (check.ok) {
      const proposed = R.actionsFromReview(check.review, new Date().toISOString(), visible());
      check.duplicates = Object.fromEntries(proposed.filter((a) => a.mogelijkDubbelVan).map((a) => [a.id, a.mogelijkDubbelVan]));
      check.actions = proposed;
    }
    importResult = check;
    openDetails.import = true;
    void f;
    render();
  }
  async function confirmImport() {
    if (!db || !isOwner || !importResult || !importResult.ok) return;
    const now = new Date().toISOString();
    const snapshot = packet ? { gemaakt: packet.gemaakt, gekozenPeriode: packet.gekozenPeriode, kpis: packet.kpis.map((k) => ({ kpiId: k.kpiId, vrijgegeven: k.waardeVrijgegeven, validatiestatus: k.validatiestatus, meetperiode: k.meetperiode })) } : null;
    try {
      await R.commitImport(db, importResult.review, importResult.actions, now, snapshot);
      message = 'Review opgeslagen met ' + importResult.actions.length + ' voorgestelde actie(s). Er is niets automatisch uitgevoerd.';
      importResult = null; importText = ''; selected = null;
    } catch (e) {
      message = 'Opslaan is niet gelukt (' + (e && e.message ? e.message : 'onbekende fout') + '). Er is niets zichtbaar opgeslagen; je kunt opnieuw proberen.';
    }
    render();
  }
  async function saveAction(next) {
    try { await db.collection('acties').doc(next.id).set(next); message = 'Bijgewerkt: ' + R.STATUS_TEXT[next.status] + '.'; } catch { message = 'Opslaan is niet gelukt.'; }
    render();
  }
  async function move(id, to, extra) {
    const a = visible().find((x) => x.id === id);
    if (!a || !db || !isOwner) return;
    const ctx = { now: new Date().toISOString(), notitie: (extra && extra.notitie) || notes[id] || '', ...(extra || {}) };
    if (to === 'goedgekeurd') ctx.baseline = R.baselineFrom(rowOf(a.kpiId, view().getPeriod()), ctx.now);
    const r = R.moveAction(a, to, ctx);
    if (!r.ok) { message = r.melding; render(); return; }
    delete notes[id];
    await saveAction(r.action);
  }

  box.addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'type') { type = b.dataset.type; if (PERIOD_FOR[type]) view().setPeriod(PERIOD_FOR[type]); packet = null; packetText = ''; render(); }
    else if (act === 'packet') { openDetails.prepare = true; message = ''; makePacket(); render(); }
    else if (act === 'copy-packet') copy(packetText, 'Pakket');
    else if (act === 'copy-prompt') copy(R.MANAGEMENT_PROMPT, 'Prompt');
    else if (act === 'check-import') checkImport();
    else if (act === 'cancel-import') { importResult = null; importText = ''; message = ''; render(); }
    else if (act === 'confirm-import') confirmImport();
    else if (act === 'move') move(b.dataset.id, b.dataset.to);
    else if (act === 'copy-action') { const a = visible().find((x) => x.id === b.dataset.id); if (a) copy(actionText(a), 'Opdracht'); }
    else if (act === 'copy-review') { const r = reviews.find((x) => x.reviewId === b.dataset.id); if (r) copy(JSON.stringify(r, null, 1), 'JSON'); }
    else if (act === 'finish') {
      const id = b.dataset.id;
      const s = evals[id] || {};
      const a = visible().find((x) => x.id === id);
      const kindA = a && a.baseline ? kindForDays(lengthOf(a.baseline.periode), view().getPeriod()) : view().getPeriod();
      const proposal = a ? R.evaluateAction(a, rowOf(a.kpiId, kindA), { doelwaarde: s.doel !== undefined && s.doel !== '' ? Number(s.doel) : undefined }) : null;
      move(id, 'afgerond', { resultaat: { uitkomst: s.uitkomst || (proposal && proposal.uitkomst), notitie: s.notitie || '', voorstel: proposal ? proposal.uitkomst : b.dataset.voorstel } });
    }
  });
  box.addEventListener('input', (ev) => {
    const t = ev.target;
    if (t.id === 'kp-import') importText = t.value;
    else if (t.dataset.note) notes[t.dataset.note] = t.value;
    else if (t.dataset.evalNote) (evals[t.dataset.evalNote] = evals[t.dataset.evalNote] || {}).notitie = t.value;
    else if (t.dataset.evalDoel) (evals[t.dataset.evalDoel] = evals[t.dataset.evalDoel] || {}).doel = t.value;
  });
  box.addEventListener('change', (ev) => {
    const t = ev.target;
    if (t.id === 'kp-pick') { selected = t.value; render(); }
    else if (t.dataset.evalUitkomst) { (evals[t.dataset.evalUitkomst] = evals[t.dataset.evalUitkomst] || {}).uitkomst = t.value; }
    else if (t.dataset.evalDoel) render();
    else if (t.id === 'kp-importfile' && t.files && t.files[0]) {
      const file = t.files[0];
      if (file.size > R.MAX_BYTES) { importText = ''; importResult = { ok: false, errors: [{ pad: '', melding: 'Het bestand is groter dan 64 KB.' }] }; openDetails.import = true; render(); return; }
      file.text().then((txt) => { importText = txt; checkImport(); });
    }
  });
  box.addEventListener('toggle', (ev) => { const el = ev.target; if (el && el.dataset && el.dataset.open) { if (el.open) openDetails[el.dataset.open] = true; else delete openDetails[el.dataset.open]; } }, true);

  window.addEventListener('jhs-cijfers', render);
  window.addEventListener('jhs-verkoop', render);
  window.addEventListener('jhs-kpi-view', render);
  window.addEventListener('hashchange', () => { if (location.hash === '#kpi') render(); });
  render();

  (async () => {
    if (!window.claude || !window.claude.use) return;
    const [d, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!d) return;
    db = d;
    isOwner = u ? await u.isOwner().catch(() => false) : false;
    db.collection('reviews').orderBy('reportDate', 'desc').limit(60).onSnapshot((snap) => { reviews = snap.docs.map((x) => x.data()).filter((x) => x && x.reviewId); render(); }, () => { message = 'Reviews niet gelezen.'; render(); });
    db.collection('acties').limit(300).onSnapshot((snap) => { actions = snap.docs.map((x) => x.data()).filter((x) => x && x.id); render(); }, () => { message = 'Acties niet gelezen.'; render(); });
  })();
})();
