import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { afterCreate, channelsFor, createResult, decide, findMatches, fingerprint, joinFouten, verschillen } from './social-guard.mjs';
import { applyPatch, emptyState, plannedPosts, SLOT_MINUTES } from './social-state.mjs';

const NU = '2026-12-15T10:00:00';
const MOMENT = '2026-12-16T19:30:00';
const TEXT = 'Kies je stick op lengte, niet op leeftijd. #hockey';
const post = (o = {}) => ({ id: 'm1', uuid: 'u1', text: TEXT, providers: [{ network: 'instagram' }, { network: 'facebook' }], publicationDate: { dateTime: MOMENT }, ...o });
const want = { datum: '2026-12-16', network: 'instagram', text: TEXT };

test('a post is recognised by uuid, or by date, network and the first 60 characters of the text', () => {
  assert.equal(findMatches([post()], want).length, 1);
  assert.equal(findMatches([post({ text: '  PROEF: kies je STICK op lengte, niet op leeftijd. #hockey extra' })], want).length, 0, 'a different text is another post');
  assert.equal(findMatches([post({ text: 'PROEF: ' + TEXT })], want).length, 1);
  assert.equal(findMatches([post({ providers: [{ network: 'youtube' }] })], want).length, 0, 'other network');
  assert.equal(findMatches([post({ publicationDate: { dateTime: '2026-12-17T19:30:00' } })], want).length, 0, 'other date');
  assert.equal(findMatches([post({ text: 'iets anders', publicationDate: { dateTime: '2026-12-20T19:30:00' } })], { ...want, uuid: 'u1' }).length, 1, 'uuid wins over text and date');
  assert.equal(fingerprint('  A   B  '), 'a b');
});

test('a known channel is done; two posts for it are a duplicate, reported and never deleted', () => {
  const kanaal = { id: 'm1', uuid: 'u1', moment: MOMENT };
  const known = findMatches([post()], want);
  assert.deepEqual(decide({ kanaal, matches: known, moment: MOMENT, nu: NU }), { actie: 'klaar', bevestigd: true });
  const m = findMatches([post(), post({ id: 'm2', uuid: 'u2' })], want);
  assert.deepEqual(decide({ kanaal, matches: m, moment: MOMENT, nu: NU }), { actie: 'dubbel', behoud: 'u1', extra: ['u2'] });
});

test('repeated order: a post that is in Metricool but not in the record is adopted, never created again', () => {
  const m = findMatches([post()], want);
  assert.deepEqual(decide({ kanaal: null, matches: m, moment: MOMENT, nu: NU }), { actie: 'adopteer', behoud: 'u1', id: 'm1', moment: MOMENT });
});

test('a withdrawn concept is switched on only after a newer approval, never by itself', () => {
  const m = findMatches([post({ draft: true })], want);
  const kanaal = { id: 'm1', uuid: 'u1', moment: MOMENT, concept: true, ingetrokken: '2026-12-15T08:00:00' };
  // Approval older than the withdrawal, or none: it stays a concept.
  assert.equal(decide({ kanaal, matches: m, moment: MOMENT, nu: NU, akkoordOp: '2026-12-14T09:00:00' }).actie, 'concept-blijft');
  assert.equal(decide({ kanaal, matches: m, moment: MOMENT, nu: NU }).actie, 'concept-blijft');
  assert.equal(decide({ kanaal, matches: m, moment: MOMENT, nu: NU, akkoordOp: '2026-12-15T08:00:00' }).actie, 'concept-blijft', 'same moment is not newer');
  // Approved again after the withdrawal: put back.
  assert.equal(decide({ kanaal, matches: m, moment: MOMENT, nu: NU, akkoordOp: '2026-12-15T09:30:00' }).actie, 'herstel');
  // Too late to put back.
  assert.equal(decide({ kanaal, matches: m, moment: '2026-12-15T10:10:00', nu: NU, akkoordOp: '2026-12-15T09:30:00' }).actie, 'te-laat');
  // A legacy concept without a recorded withdrawal moment is never switched on by the run.
  const legacy = { ...kanaal, ingetrokken: undefined };
  assert.equal(decide({ kanaal: legacy, matches: m, moment: MOMENT, nu: NU, akkoordOp: '2026-12-15T09:30:00' }).actie, 'onzeker');
  // Concept in the record but not in the calendar: never create, ask.
  assert.equal(decide({ kanaal, matches: [], moment: MOMENT, nu: NU, akkoordOp: '2026-12-15T09:30:00' }).actie, 'onzeker');
  // Already switched on in Metricool (by hand): adopt, clearing the concept.
  assert.equal(decide({ kanaal, matches: findMatches([post()], want), moment: MOMENT, nu: NU, akkoordOp: '2026-12-15T09:30:00' }).actie, 'adopteer');
});

test('a concept in Metricool that the record does not know is not switched on (the owner may have made or withdrawn it)', () => {
  const m = findMatches([post({ draft: true })], want);
  assert.equal(decide({ kanaal: null, matches: m, moment: MOMENT, nu: NU, akkoordOp: '2026-12-15T09:30:00' }).actie, 'onzeker');
  // A proef is a concept by design: adopted.
  assert.equal(decide({ kanaal: null, matches: m, moment: MOMENT, nu: NU, test: true }).actie, 'adopteer');
});

test('a uuid in the record that is not in Metricool is not "planned": future moment is onzeker, past moment is assumed published, a gelijke post with another uuid is onzeker', () => {
  const kanaal = { id: 'm1', uuid: 'uX', moment: MOMENT };
  assert.equal(decide({ kanaal, matches: [], moment: MOMENT, nu: NU }).actie, 'onzeker');
  assert.deepEqual(decide({ kanaal, matches: [], moment: '2026-12-15T09:00:00', nu: NU }), { actie: 'klaar', bevestigd: false });
  const other = findMatches([post({ uuid: 'u2' })], want);
  const res = decide({ kanaal, matches: other, moment: MOMENT, nu: NU });
  assert.equal(res.actie, 'onzeker');
  assert.match(res.reden, /andere uuid/);
  // Nothing is ever created in these cases.
  for (const m of [[], other]) assert.notEqual(decide({ kanaal, matches: m, moment: MOMENT, nu: NU }).actie, 'plan-in');
});

test('partial failure: a channel with only an id (older record) is never created again', () => {
  assert.equal(decide({ kanaal: { id: '77' }, matches: [], moment: MOMENT, nu: NU }).actie, 'onzeker');
  assert.equal(decide({ kanaal: { id: '77' }, matches: findMatches([post()], want), moment: MOMENT, nu: NU }).actie, 'adopteer');
});

test('recovery after an abort: stale "bezig" with nothing in Metricool is onzeker; with the post there it is adopted', () => {
  const kanaal = { bezig: { sinds: '2026-12-15T08:00:00', houder: 'run-aaaaaaaa', moment: MOMENT } };
  assert.equal(decide({ kanaal, matches: [], moment: MOMENT, nu: NU, houder: 'run-bbbbbbbb' }).actie, 'onzeker');
  assert.equal(decide({ kanaal, matches: findMatches([post()], want), moment: MOMENT, nu: NU, houder: 'run-bbbbbbbb' }).actie, 'adopteer');
  // The old string form of "bezig" still works.
  assert.equal(decide({ kanaal: { bezig: '2026-12-15T08:00:00' }, matches: [], moment: MOMENT, nu: NU }).actie, 'onzeker');
});

test('"bezig" of another run, fresh: wait; our own fresh marker: go on; too close to the moment: te-laat; no allowance: tegoed-op', () => {
  const fresh = (houder) => ({ bezig: { sinds: '2026-12-15T09:55:00', houder, moment: MOMENT } });
  assert.equal(decide({ kanaal: fresh('run-aaaaaaaa'), matches: [], moment: MOMENT, nu: NU, houder: 'run-bbbbbbbb' }).actie, 'wacht');
  assert.equal(decide({ kanaal: fresh('run-bbbbbbbb'), matches: [], moment: MOMENT, nu: NU, houder: 'run-bbbbbbbb' }).actie, 'plan-in');
  assert.equal(decide({ kanaal: null, matches: [], moment: '2026-12-15T10:05:00', nu: NU }).actie, 'te-laat');
  assert.equal(decide({ kanaal: null, matches: [], moment: MOMENT, nu: NU, tegoed: { ok: false } }).actie, 'tegoed-op');
  assert.equal(decide({ kanaal: null, matches: [], moment: MOMENT, nu: NU }).actie, 'plan-in');
});

test('after a create: one post is fine (the uuid is taken from it when the create gave none), two is a duplicate, none is not found', () => {
  assert.deepEqual(afterCreate({ scheduled: [post()], ...want }), { ok: true, uuid: 'u1', id: 'm1', moment: MOMENT });
  assert.deepEqual(afterCreate({ scheduled: [post(), post({ id: 'm2', uuid: 'u2' })], uuid: 'u2', ...want }), { ok: false, reden: 'dubbel', behoud: 'u2', extra: ['u1'] });
  assert.deepEqual(afterCreate({ scheduled: [], uuid: 'u1', ...want }), { ok: false, reden: 'niet-gevonden' });
});

test('channels follow the item type and skip overslaan and geplaatst', () => {
  assert.deepEqual(channelsFor({ collection: 'posts', data: {} }), ['insta']);
  assert.deepEqual(channelsFor({ collection: 'posts', data: {} }, { pinterest: true }), ['insta', 'pinterest']);
  assert.deepEqual(channelsFor({ collection: 'videos', data: { kanalen: { shorts: 'overslaan', tiktok: 'geplaatst' } } }), ['reels', 'youtube']);
  assert.equal(joinFouten({ reels: 'x', shorts: null }), 'reels: x');
  assert.equal(joinFouten({ a: null }), null);
  assert.ok(joinFouten({ a: 'y'.repeat(300) }).length <= 200);
});

// ---- The Publiceerder as a sequence of steps against a fake Metricool and the real record logic ----

/** Fake world: the record (as the workflow applies it), a Metricool calendar and a clock. */
function world() {
  const w = { state: emptyState(), calendar: [], now: new Date('2026-12-15T10:00:00Z'), seq: 0, creates: 0 };
  w.patch = (p) => { w.state = applyPatch(w.state, { id: `patch-${++w.seq}0000`, ...p }, w.now); return w.state.geweigerd === null || w.state.geweigerd?.id !== `patch-${w.seq}0000`; };
  w.create = () => { w.creates++; const n = w.calendar.length + 1; w.calendar.push(post({ id: `m${n}`, uuid: `u${n}` })); return { id: `m${n}` }; };
  return w;
}
const nuOf = (w) => w.now.toISOString().slice(0, 19);

/** One run, as publiceerder.md describes it for one channel. `crashAfter` cuts it off at a step. */
function runChannel(w, houder, opts = {}) {
  const r = runSteps(w, houder, opts);
  // Every run that got the slot gives it back at the end, whatever it found; a cut-off run (crash) cannot.
  if (r !== 'slot-geweigerd' && r !== 'crash') w.patch({ houder, slot: 'release' });
  return r;
}
function runSteps(w, houder, { crashAfter } = {}) {
  const key = 'posts/a';
  if (!w.patch({ slot: 'take', houder })) return 'slot-geweigerd';
  const read = () => w.state.items[key]?.kanalen?.insta ?? null;
  const look = (extra = {}) => decide({ kanaal: read(), matches: findMatches(w.calendar, want), moment: MOMENT, nu: nuOf(w), houder, ...extra });
  let d = look();
  if (d.actie === 'adopteer') { w.patch({ houder, items: { [key]: { kanalen: { insta: { id: d.id, uuid: d.behoud, moment: d.moment } } } } }); return 'adopteer'; }
  if (d.actie !== 'plan-in') return d.actie;
  if (!w.patch({ houder, items: { [key]: { kanalen: { insta: { bezig: { sinds: nuOf(w), houder, moment: MOMENT } } } } } })) return 'bezig-geweigerd';
  if (crashAfter === 'bezig') return 'crash';
  d = look(); // second look, after marking and with a fresh calendar read
  if (d.actie !== 'plan-in') return d.actie;
  const created = w.create();
  if (crashAfter === 'create') return 'crash';
  const check = afterCreate({ scheduled: w.calendar, uuid: undefined, ...want });
  if (!check.ok) return check.reden;
  w.patch({ houder, items: { [key]: { kanalen: { insta: { id: created.id, uuid: check.uuid, moment: MOMENT } } } } });
  return 'ingepland';
}

test('three runs one after the other, as on 6 December: one post', () => {
  const w = world();
  // Run A takes the slot and is busy (not released yet); B and C start in that time.
  assert.equal(w.patch({ slot: 'take', houder: 'run-aaaaaaaa' }), true);
  assert.equal(runChannel(w, 'run-bbbbbbbb'), 'slot-geweigerd');
  assert.equal(runChannel(w, 'run-cccccccc'), 'slot-geweigerd');
  assert.equal(w.creates, 0);
});

test('runs that follow each other: the second finds the post in the record and does nothing', () => {
  const w = world();
  assert.equal(runChannel(w, 'run-aaaaaaaa'), 'ingepland');
  assert.equal(runChannel(w, 'run-bbbbbbbb'), 'klaar');
  assert.equal(runChannel(w, 'run-cccccccc'), 'klaar');
  assert.equal(w.creates, 1);
  assert.equal(w.state.items['posts/a'].kanalen.insta.uuid, 'u1');
});

test('cut off after the create, before the record: the next run adopts the post and creates nothing', () => {
  const w = world();
  assert.equal(runChannel(w, 'run-aaaaaaaa', { crashAfter: 'create' }), 'crash');
  w.now = new Date(w.now.getTime() + (SLOT_MINUTES + 1) * 60_000); // the lease expires
  assert.equal(runChannel(w, 'run-bbbbbbbb'), 'adopteer');
  assert.equal(w.creates, 1);
  assert.equal(w.state.items['posts/a'].kanalen.insta.uuid, 'u1');
});

test('cut off after "bezig", before the create: nothing is created blindly, the owner is asked', () => {
  const w = world();
  assert.equal(runChannel(w, 'run-aaaaaaaa', { crashAfter: 'bezig' }), 'crash');
  w.now = new Date(w.now.getTime() + (SLOT_MINUTES + 1) * 60_000);
  assert.equal(runChannel(w, 'run-bbbbbbbb'), 'onzeker');
  assert.equal(w.creates, 0);
});

test('a run whose lease ran out cannot write over the run that took over', () => {
  const w = world();
  assert.equal(w.patch({ slot: 'take', houder: 'run-aaaaaaaa' }), true);
  w.now = new Date(w.now.getTime() + (SLOT_MINUTES + 1) * 60_000);
  assert.equal(runChannel(w, 'run-bbbbbbbb'), 'ingepland');
  // Run A finally writes its marker: refused.
  const ok = w.patch({ houder: 'run-aaaaaaaa', items: { 'posts/a': { kanalen: { insta: { bezig: 'x' } } } } });
  assert.equal(ok, false);
  assert.equal(w.state.items['posts/a'].kanalen.insta.uuid, 'u1');
});

test('the allowance counts the post of an interrupted run through its "bezig" marker', () => {
  const w = world();
  runChannel(w, 'run-aaaaaaaa', { crashAfter: 'bezig' });
  assert.deepEqual(plannedPosts(w.state, w.now), [{ uuid: 'bezig:posts/a:insta', moment: MOMENT }]);
});

test('a time-out or unclear answer from createScheduledPost keeps "bezig"; only a clear refusal releases it', () => {
  assert.equal(createResult({ response: { id: 5 } }).uitkomst, 'gelukt');
  assert.equal(createResult({ error: { timedOut: true } }).uitkomst, 'onzeker');
  assert.equal(createResult({ error: { message: 'socket hang up' } }).uitkomst, 'onzeker');
  assert.equal(createResult({ error: { status: 502 } }).uitkomst, 'onzeker');
  assert.equal(createResult({ error: { status: 408 } }).uitkomst, 'onzeker');
  assert.equal(createResult({}).uitkomst, 'onzeker', 'no response, no error');
  assert.equal(createResult({ error: { status: 422, message: 'invalid board' } }).uitkomst, 'afgewezen');
  assert.equal(createResult({ error: { status: 400 } }).uitkomst, 'afgewezen');
});

test('after an unclear create the next run sees "bezig": the post is adopted if it exists, nothing is created if it does not', () => {
  const w = world();
  assert.equal(runChannel(w, 'run-aaaaaaaa', { crashAfter: 'create' }), 'crash'); // the create went through, the answer got lost
  w.now = new Date(w.now.getTime() + (SLOT_MINUTES + 1) * 60_000);
  assert.equal(runChannel(w, 'run-bbbbbbbb'), 'adopteer');
  const w2 = world();
  runChannel(w2, 'run-aaaaaaaa', { crashAfter: 'bezig' }); // the create never happened
  w2.now = new Date(w2.now.getTime() + (SLOT_MINUTES + 1) * 60_000);
  assert.equal(runChannel(w2, 'run-bbbbbbbb'), 'onzeker');
  assert.equal(w2.creates, 0);
});

// ---- Matching: Shorts, long videos, reels, carousels, concepts and media versions (shapes taken from getScheduledPosts) ----
const yt = (type, o = {}) => post({ providers: [{ network: 'youtube' }], youtubeData: { type }, text: 'Kies de stickmaat op de lichaamslengte en niet op leeftijd. Twee kinderen', ...o });
const ytWant = { datum: '2026-12-16', text: 'Kies de stickmaat op de lichaamslengte en niet op leeftijd. Twee kinderen van dezelfde leeftijd.' };

test('a Short is never the long YouTube video, and the other way round, even with the same start of the text', () => {
  const short = yt('short', { id: 's', uuid: 'us' });
  const long = yt('video', { id: 'l', uuid: 'ul' });
  assert.deepEqual(findMatches([short, long], { ...ytWant, channel: 'shorts' }).map((m) => m.uuid), ['us']);
  assert.deepEqual(findMatches([short, long], { ...ytWant, channel: 'youtube' }).map((m) => m.uuid), ['ul']);
  // Only a Short exists: the long video is not "already there".
  assert.equal(decide({ kanaal: null, matches: findMatches([short], { ...ytWant, channel: 'youtube' }), moment: MOMENT, nu: NU }).actie, 'plan-in');
});

test('a Reel is not a carousel post, and Instagram, TikTok and Pinterest posts with the same text start do not mix', () => {
  const reel = post({ id: 'r', uuid: 'ur', instagramData: { type: 'REEL' } });
  const carousel = post({ id: 'c', uuid: 'uc', instagramData: { type: 'POST' } });
  assert.deepEqual(findMatches([reel, carousel], { ...want, channel: 'reels' }).map((m) => m.uuid), ['ur']);
  assert.deepEqual(findMatches([reel, carousel], { ...want, channel: 'insta' }).map((m) => m.uuid), ['uc']);
  const tiktok = post({ id: 't', uuid: 'ut', providers: [{ network: 'tiktok' }] });
  assert.equal(findMatches([tiktok], { ...want, channel: 'insta' }).length, 0);
  assert.equal(findMatches([tiktok], { ...want, channel: 'tiktok' }).length, 1);
});

test('a post that reports no type still matches by network and text (nothing is missed because of a missing field)', () => {
  assert.equal(findMatches([post()], { ...want, channel: 'reels' }).length, 1);
});

test('duplicates: the oldest post is kept as the one that existed first, the others are reported', () => {
  const a = post({ id: 'a', uuid: 'ua', creationDate: { dateTime: '2026-12-14T19:18:00' } });
  const b = post({ id: 'b', uuid: 'ub', creationDate: { dateTime: '2026-12-14T19:16:00' } });
  const res = decide({ kanaal: null, matches: findMatches([a, b], want), moment: MOMENT, nu: NU });
  assert.deepEqual([res.actie, res.behoud, res.extra], ['dubbel', 'ub', ['ua']]);
});

test('media and text versions: a different number of images or a changed text is reported, the post is left as it is', () => {
  const base = 'Kies je stick op lengte, niet op leeftijd. Twee kinderen van dezelfde leeftijd kunnen een andere maat nodig hebben.';
  const carousel = post({ media: ['1', '2', '3', '4', '5'], text: base + ' Nieuw slot.' });
  const w = { ...want, text: base };
  const m = findMatches([carousel], w);
  assert.equal(m.length, 1, 'same first 60 characters: it is this post');
  assert.deepEqual(verschillen(m[0], { text: base, mediaCount: 5 }), ['tekst']);
  assert.deepEqual(verschillen(m[0], { text: base + ' Nieuw slot.', mediaCount: 4 }), ['media']);
  const res = decide({ kanaal: { id: 'm1', uuid: 'u1', moment: MOMENT }, matches: m, moment: MOMENT, nu: NU, verwacht: { text: base, mediaCount: 4 } });
  assert.deepEqual(res, { actie: 'klaar', bevestigd: true, waarschuwing: ['tekst', 'media'] });
});

// The routine calls the CLI, not the functions: these tests run the real command (hotfix after PR #453, where
// the function createResult existed but the dispatch did not know the command "create-result").
const GUARD = fileURLToPath(new URL('./social-guard.mjs', import.meta.url));
function cli(cmd, input) {
  const dir = mkdtempSync(join(tmpdir(), 'guard-'));
  try {
    const file = join(dir, 'in.json');
    writeFileSync(file, JSON.stringify(input));
    const r = spawnSync(process.execPath, [GUARD, cmd, file], { encoding: 'utf8' });
    return { status: r.status, out: r.stdout.trim() ? JSON.parse(r.stdout) : null, err: r.stderr.trim() };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('CLI create-result: gelukt, afgewezen and onzeker come out of the real command, exit 0', () => {
  assert.deepEqual(cli('create-result', { response: { id: 5, uuid: 'u5' } }), { status: 0, out: { uitkomst: 'gelukt' }, err: '' });
  assert.deepEqual(cli('create-result', { error: { status: 422, message: 'invalid board' } }), { status: 0, out: { uitkomst: 'afgewezen' }, err: '' });
  assert.deepEqual(cli('create-result', { error: { timedOut: true } }), { status: 0, out: { uitkomst: 'onzeker' }, err: '' });
  assert.deepEqual(cli('create-result', { error: { status: 502 } }), { status: 0, out: { uitkomst: 'onzeker' }, err: '' });
  assert.deepEqual(cli('create-result', {}), { status: 0, out: { uitkomst: 'onzeker' }, err: '' }, 'no answer at all is never "gelukt"');
});

test('CLI: an unknown command fails with exit 1 and names create-result among the commands', () => {
  const r = cli('bestaat-niet', {});
  assert.equal(r.status, 1);
  assert.match(r.err, /create-result/);
});

test('CLI decide and after still work through the real command', () => {
  const kanaal = { id: 'm1', uuid: 'u1', moment: MOMENT };
  assert.equal(cli('decide', { kanaal, scheduled: [post()], ...want, channel: 'insta', moment: MOMENT, nu: NU }).out.actie, 'klaar');
  assert.equal(cli('after', { scheduled: [post()], ...want }).status, 0);
  assert.equal(cli('after', { scheduled: [], ...want }).status, 4);
});

test('a known uuid that is a concept in Metricool is not "ingepland": onzeker, never klaar, never switched on, never created again', () => {
  const kanaal = { id: 'm1', uuid: 'u1', moment: MOMENT };
  const concept = findMatches([post({ draft: true })], want);
  const res = decide({ kanaal, matches: concept, moment: MOMENT, nu: NU });
  assert.equal(res.actie, 'onzeker');
  assert.notEqual(res.bevestigd, true);
  assert.match(res.reden, /concept/);
  // Also through the real command, as the routine runs it.
  const viaCli = cli('decide', { kanaal, scheduled: [post({ draft: true })], ...want, channel: 'insta', moment: MOMENT, nu: NU });
  assert.equal(viaCli.out.actie, 'onzeker');
  // The same post, not a concept, is still planned; a proef (test: true) keeps its own concepts as before.
  assert.deepEqual(decide({ kanaal, matches: findMatches([post()], want), moment: MOMENT, nu: NU }), { actie: 'klaar', bevestigd: true });
  assert.equal(decide({ kanaal, matches: concept, moment: MOMENT, nu: NU, test: true }).actie, 'klaar');
});
