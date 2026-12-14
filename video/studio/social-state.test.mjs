import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyPatch, emptyState, itemKey, parseState, plannedPosts, SLOT_MINUTES, validatePatch } from './social-state.mjs';

const id = 'a1b2c3d4-patch';

test('a new record is empty and valid', () => {
  assert.deepEqual(parseState(JSON.stringify(emptyState())), emptyState());
});

test('anything that is not a record is refused', () => {
  assert.throws(() => parseState('{"items": {}}'), /geen geldige stand/);
  assert.throws(() => parseState('[]'), /geen geldige stand/);
  assert.throws(() => parseState('{"versie": 1, "items": null}'), /geen geldige stand/);
});

test('item keys follow the studio collections', () => {
  assert.equal(itemKey('posts', '20261128-proef'), 'posts/20261128-proef');
});

test('a patch replaces whole items, removes one with null, and records its id', () => {
  const start = { ...emptyState(), items: { 'posts/a': { fout: 'x' }, 'posts/b': { media: {} } } };
  const next = applyPatch(start, { id, items: { 'posts/a': { fout: null, render: { klaar: 't' } }, 'posts/b': null }, tegoed: { maand: '2026-11', gebruikt: 1, grens: 20 } });
  assert.deepEqual(next.items, { 'posts/a': { fout: null, render: { klaar: 't' } } });
  assert.equal(next.wijziging, id);
  assert.deepEqual(next.tegoed, { maand: '2026-11', gebruikt: 1, grens: 20 });
  assert.equal(next.laatsteRun, null);
  // The input is not changed.
  assert.equal(start.items['posts/a'].fout, 'x');
});

test('applying the same patch twice gives the same record', () => {
  const p = { id, items: { 'videos/v': { kanalen: { reels: { uuid: 'u', moment: '2026-11-18T19:30:00' } } } } };
  const once = applyPatch(emptyState(), p);
  assert.deepEqual(applyPatch(once, p), once);
});

test('a patch with a bad key, value or field is refused', () => {
  assert.throws(() => validatePatch({ id, items: { 'plan/kwartaal': {} } }), /Ongeldige sleutel/);
  assert.throws(() => validatePatch({ id, items: { 'posts/../x': {} } }), /Ongeldige sleutel/);
  assert.throws(() => validatePatch({ id, items: { 'posts/a': [] } }), /Ongeldige stand/);
  assert.throws(() => validatePatch({ id, versie: 2 }), /Onbekend veld/);
  assert.throws(() => validatePatch({ items: {} }), /geldige id/);
  assert.throws(() => validatePatch({ id, items: { 'posts/a': { x: 'y'.repeat(41_000) } } }), /te groot/);
});

test('plannedPosts lists every Metricool post once per channel, never a channel still "bezig"', () => {
  const state = {
    ...emptyState(),
    items: {
      'posts/a': { kanalen: { insta: { id: '1', uuid: 'u1', moment: '2026-11-13T19:30:00' } } },
      'videos/b': { kanalen: { reels: { uuid: 'u2', moment: '2026-11-18T19:30:00' }, shorts: { bezig: '2026-11-10T10:00:00Z' } } },
    },
  };
  assert.deepEqual(plannedPosts(state), [
    { uuid: 'u1', moment: '2026-11-13T19:30:00' },
    { uuid: 'u2', moment: '2026-11-18T19:30:00' },
  ]);
});

test('results are merged per key and research is replaced as a whole', () => {
  const one = applyPatch(emptyState(), { id, resultaten: { 'instagram/u1': { waarde: 120, datum: '2026-11-13' } }, onderzoek: { week: '47', issue: 5 } });
  const two = applyPatch(one, { id: 'b2c3d4e5-patch', resultaten: { 'youtube/u2': { waarde: 40, datum: '2026-11-14' } } });
  assert.deepEqual(Object.keys(two.resultaten).sort(), ['instagram/u1', 'youtube/u2']);
  assert.deepEqual(two.onderzoek, { week: '47', issue: 5 });
  assert.throws(() => validatePatch({ id, resultaten: { 'u1': {} } }), /Ongeldige sleutel/);
  assert.throws(() => validatePatch({ id, onderzoek: [] }), /onderzoek/);
});

// ---- Reliability (decision log 2026-12-14) ----
const T0 = new Date('2026-12-15T10:00:00Z');
const minutes = (n) => new Date(T0.getTime() + n * 60_000);
const run1 = 'run-aaaaaaaa';
const run2 = 'run-bbbbbbbb';
const take = (houder, pid) => ({ id: pid, slot: 'take', houder });

test('the slot goes to one run; a second run is refused and the record names the refusal', () => {
  const one = applyPatch(emptyState(), take(run1, 'p-000001'), T0);
  assert.equal(one.slot.houder, run1);
  const two = applyPatch(one, take(run2, 'p-000002'), minutes(1));
  assert.equal(two.slot.houder, run1, 'run 1 keeps the slot');
  assert.equal(two.geweigerd.id, 'p-000002');
  assert.match(two.geweigerd.reden, /andere run/);
});

test('three runs started at the same moment: exactly one gets the slot, the others change nothing', () => {
  // The workflow applies patches one at a time (concurrency group), so any order is a sequence.
  for (const order of [[run1, run2, 'run-cccccccc'], ['run-cccccccc', run1, run2], [run2, 'run-cccccccc', run1]]) {
    let state = emptyState();
    order.forEach((h, i) => { state = applyPatch(state, take(h, `p-take-${i}0`), minutes(0)); });
    assert.equal(state.slot.houder, order[0]);
  }
});

test('taking the slot again by the same run renews it and keeps its start', () => {
  const one = applyPatch(emptyState(), take(run1, 'p-000001'), T0);
  const again = applyPatch(one, take(run1, 'p-000002'), minutes(10));
  assert.equal(again.slot.sinds, one.slot.sinds);
  assert.equal(again.slot.tot, minutes(10 + SLOT_MINUTES).toISOString());
});

test('an expired slot (a run that was cut off) can be taken over, and the old run is then fenced out', () => {
  const one = applyPatch(emptyState(), take(run1, 'p-000001'), T0);
  const over = applyPatch(one, take(run2, 'p-000002'), minutes(SLOT_MINUTES + 1));
  assert.equal(over.slot.houder, run2);
  // Run 1 wakes up late and sends the write it had prepared: refused, nothing changes.
  const late = applyPatch(over, { id: 'p-000003', houder: run1, items: { 'posts/a': { kanalen: { insta: { bezig: 'x' } } } } }, minutes(SLOT_MINUTES + 2));
  assert.deepEqual(late.items, {});
  assert.equal(late.geweigerd.id, 'p-000003');
});

test('a patch from a run without the slot is refused, also when nobody holds it', () => {
  const none = applyPatch(emptyState(), { id: 'p-000001', houder: run1, items: { 'posts/a': { fout: 'x' } } }, T0);
  assert.deepEqual(none.items, {});
  assert.match(none.geweigerd.reden, /verlopen of niet genomen/);
});

test('every accepted patch of the holder renews the lease; release frees it', () => {
  let s = applyPatch(emptyState(), take(run1, 'p-000001'), T0);
  s = applyPatch(s, { id: 'p-000002', houder: run1, items: { 'posts/a': { fout: null } } }, minutes(25));
  assert.equal(s.slot.tot, minutes(25 + SLOT_MINUTES).toISOString());
  // 40 minutes after the start the slot is still the holder's: it was renewed at minute 25.
  const blocked = applyPatch(s, take(run2, 'p-000003'), minutes(40));
  assert.equal(blocked.slot.houder, run1);
  const released = applyPatch(s, { id: 'p-000004', houder: run1, slot: 'release' }, minutes(41));
  assert.equal(released.slot, null);
  assert.equal(applyPatch(released, take(run2, 'p-000005'), minutes(42)).slot.houder, run2);
});

test('a patch id that was already applied is not applied again (a dispatch sent twice)', () => {
  let s = applyPatch(emptyState(), take(run1, 'p-000001'), T0);
  const p = { id: 'p-000002', houder: run1, items: { 'posts/a': { kanalen: { insta: { id: '1', uuid: 'u1', moment: '2026-12-16T19:30:00' } } } } };
  s = applyPatch(s, p, minutes(1));
  // Another write changes the record, then the same dispatch arrives again.
  s = applyPatch(s, { id: 'p-000003', houder: run1, items: { 'posts/a': { fout: 'later', kanalen: { insta: { id: '1', uuid: 'u1', moment: '2026-12-16T19:30:00' } } } } }, minutes(2));
  const again = applyPatch(s, p, minutes(3));
  assert.deepEqual(again, s);
});

test('a channel with a uuid never loses it to a whole-record write that lacks it', () => {
  const start = { ...emptyState(), items: { 'posts/a': { media: { slides: [1] }, kanalen: { insta: { id: '1', uuid: 'u1', moment: '2026-12-16T19:30:00' } } } } };
  // A run that read the record earlier writes a "bezig" for the same channel, and a record without media.
  const next = applyPatch(start, { id: 'p-000001', items: { 'posts/a': { kanalen: { insta: { bezig: '2026-12-15T10:00:00Z' }, pinterest: { bezig: '2026-12-15T10:00:00Z' } } } } });
  assert.equal(next.items['posts/a'].kanalen.insta.uuid, 'u1');
  assert.deepEqual(next.items['posts/a'].kanalen.pinterest, { bezig: '2026-12-15T10:00:00Z' });
  assert.deepEqual(next.items['posts/a'].media, { slides: [1] });
});

test('a new uuid for a channel is accepted (the withdrawn post put back may get a new id)', () => {
  const start = { ...emptyState(), items: { 'posts/a': { kanalen: { insta: { id: '1', uuid: 'u1', moment: 'm', concept: true } } } } };
  const next = applyPatch(start, { id: 'p-000001', items: { 'posts/a': { kanalen: { insta: { id: '2', uuid: 'u1', moment: 'm' } } } } });
  assert.deepEqual(next.items['posts/a'].kanalen.insta, { id: '2', uuid: 'u1', moment: 'm' });
});

test('plannedPosts counts a channel with only an id, and a fresh "bezig" with a moment, once each', () => {
  const state = {
    ...emptyState(),
    items: {
      'posts/a': { kanalen: { insta: { id: '77', moment: '2026-12-16T19:30:00' } } },
      'videos/b': {
        kanalen: {
          reels: { bezig: { sinds: '2026-12-15T09:50:00Z', houder: run1, moment: '2026-12-17T19:30:00' } },
          shorts: { bezig: { sinds: '2026-12-10T09:50:00Z', moment: '2026-12-17T19:30:00' } }, // days old: not counted
          tiktok: { bezig: '2026-12-15T09:50:00Z' }, // no moment known: cannot be placed in a month
        },
      },
    },
  };
  assert.deepEqual(plannedPosts(state, T0), [
    { uuid: 'id:77', moment: '2026-12-16T19:30:00' },
    { uuid: 'bezig:videos/b:reels', moment: '2026-12-17T19:30:00' },
  ]);
});

test('patch validation: houder and slot', () => {
  assert.throws(() => validatePatch({ id, slot: 'take' }), /houder/);
  assert.throws(() => validatePatch({ id, slot: 'grab', houder: run1 }), /take of release/);
  assert.throws(() => validatePatch({ id, houder: 'x' }), /houder/);
});
