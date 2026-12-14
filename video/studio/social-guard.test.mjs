import assert from 'node:assert/strict';
import { test } from 'node:test';
import { afterCreate, channelsFor, decide, findMatches, fingerprint, joinFouten } from './social-guard.mjs';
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
  assert.deepEqual(decide({ kanaal, matches: [], moment: MOMENT, nu: NU }), { actie: 'klaar' });
  const m = findMatches([post(), post({ id: 'm2', uuid: 'u2' })], want);
  assert.deepEqual(decide({ kanaal, matches: m, moment: MOMENT, nu: NU }), { actie: 'dubbel', behoud: 'u1', extra: ['u2'] });
});

test('repeated order: a post that is in Metricool but not in the record is adopted, never created again', () => {
  const m = findMatches([post()], want);
  assert.deepEqual(decide({ kanaal: null, matches: m, moment: MOMENT, nu: NU }), { actie: 'adopteer', behoud: 'u1', id: 'm1', moment: MOMENT });
});

test('a withdrawn concept comes back through update, not through a second post', () => {
  const m = findMatches([post({ draft: true })], want);
  const kanaal = { id: 'm1', uuid: 'u1', moment: MOMENT, concept: true };
  assert.equal(decide({ kanaal, matches: m, moment: MOMENT, nu: NU }).actie, 'herstel');
  // Concept in the record but not found in the calendar: never create, ask.
  assert.equal(decide({ kanaal, matches: [], moment: MOMENT, nu: NU }).actie, 'onzeker');
  // Too late to put back.
  assert.equal(decide({ kanaal, matches: m, moment: '2026-12-15T10:10:00', nu: NU }).actie, 'te-laat');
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
