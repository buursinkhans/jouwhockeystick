// The decisions of the Publiceerder that must never depend on an LLM's reading of prose
// (docs/marketing/publiceerder.md, STAP 3; decision log 2026-12-14): is this channel of this item
// already in Metricool, may it be created, did the create produce a duplicate. Pure functions plus a
// small CLI. No dependencies: it runs in a claude.ai cloud session where npm is not reachable.
//
//   node video/studio/social-guard.mjs decide <input.json>   → {actie, ...}
//   node video/studio/social-guard.mjs after  <input.json>   → {ok, uuid?, extra?, ...}
//   node video/studio/social-guard.mjs channels <doc.json> [--pin]  → ["insta", ...]
//
// The guard never deletes or changes anything in Metricool; it only says what to do.

import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

/** The Metricool network of each studio channel. insta and reels are both "instagram" (with facebook). */
export const NETWORK = { insta: 'instagram', reels: 'instagram', shorts: 'youtube', tiktok: 'tiktok', youtube: 'youtube', pinterest: 'pinterest' };
const VIDEO_CHANNELS = ['reels', 'shorts', 'tiktok', 'youtube'];
/** A moment must be at least this far ahead to plan it (minutes). */
export const MIN_AHEAD_MINUTES = 15;
/** A "bezig" marker younger than this means another run is creating the post right now (minutes). */
export const BEZIG_MINUTES = 15;

/** Text as compared between studio and Metricool: lower case, one space, no leading "PROEF: ". */
export const norm = (t) => String(t ?? '').replace(/^\s*PROEF:\s*/i, '').replace(/\s+/g, ' ').trim().toLowerCase();
/** The first 60 characters of the normalised text. */
export const fingerprint = (t) => norm(t).slice(0, 60);

const dateOf = (p) => String(p?.publicationDate?.dateTime ?? '').slice(0, 10);
const networksOf = (p) => (p?.providers ?? []).map((x) => x?.network).filter(Boolean);
const isDraft = (p) => p?.draft === true || p?.info?.draft === true;

/**
 * The Metricool posts (getScheduledPosts) that are this channel of this item: the stored uuid, or else the
 * same date, the same network and the same first 60 characters of the text. Returns {id, uuid, moment, draft}.
 */
export function findMatches(scheduled, { uuid, datum, network, text }) {
  const want = fingerprint(text);
  return (scheduled ?? [])
    .filter((p) => (uuid && p.uuid === uuid) || (dateOf(p) === datum && networksOf(p).includes(network) && fingerprint(p.text) === want))
    .map((p) => ({ id: p.id, uuid: p.uuid, moment: p.publicationDate?.dateTime, draft: isDraft(p) }));
}

const ageMinutes = (iso, nu) => (nu - Date.parse(iso)) / 60_000;
const sinds = (b) => (typeof b === 'string' ? b : b && typeof b === 'object' ? b.sinds : undefined);

/**
 * What to do with one channel of one approved item. Pure. Input:
 *   kanaal   the channel in the record ({id, uuid, moment, concept, bezig} or null)
 *   matches  findMatches(...) of a calendar read just now
 *   moment   the planned moment, ISO local time ("2026-12-15T19:30:00")
 *   nu       now (ISO)
 *   test     true for a proef
 *   tegoed   {ok: boolean} from the allowance script (only needed for "plan-in")
 *   houder   id of this run (marks "bezig")
 * Output {actie, ...}, one of:
 *   klaar          nothing to do
 *   adopteer       it is in Metricool, the record lacks it: store {id, uuid, moment} (backfill)
 *   herstel        a withdrawn concept in Metricool: put it back with updateScheduledPost
 *   dubbel         more than one match: keep `behoud`, report `extra`, never delete
 *   te-laat        the moment is under 15 minutes away
 *   wacht          another run is creating it now
 *   onzeker        it may exist but cannot be found: create NOTHING, ask the owner
 *   tegoed-op      the monthly limit is reached
 *   plan-in        create it (mark bezig first, read the calendar again, decide again)
 * It never plans in when the record already knows a post for the channel.
 */
export function decide({ kanaal, matches = [], moment, nu, test = false, tegoed = { ok: true }, houder }) {
  const k = kanaal ?? {};
  const known = k.uuid ? matches.find((m) => m.uuid === k.uuid) : undefined;
  const behoud = known ?? matches[0];
  const extra = matches.filter((m) => m !== behoud).map((m) => m.uuid);
  const ahead = (Date.parse(moment) - Date.parse(nu)) / 60_000;

  if (k.uuid && !k.concept) {
    // Known and planned. More than one post on the same date, network and text is a duplicate.
    return extra.length ? { actie: 'dubbel', behoud: behoud.uuid, extra } : { actie: 'klaar' };
  }
  if (matches.length) {
    if (k.concept && k.uuid) {
      // A withdrawn post that the owner approved again: switch it back on, unless it is too late.
      if (ahead < MIN_AHEAD_MINUTES) return { actie: 'te-laat' };
      return { actie: 'herstel', behoud: behoud.uuid, id: behoud.id, ...(extra.length && { extra }) };
    }
    if (behoud.draft && !test) {
      // A concept the record does not know (a lost patch after a withdrawal): treat it as the withdrawn one.
      if (ahead < MIN_AHEAD_MINUTES) return { actie: 'te-laat' };
      return { actie: 'herstel', behoud: behoud.uuid, id: behoud.id, ...(extra.length && { extra }) };
    }
    return { actie: extra.length ? 'dubbel' : 'adopteer', behoud: behoud.uuid, id: behoud.id, moment: behoud.moment, ...(extra.length && { extra }) };
  }
  // Nothing found in the calendar. A channel that has a uuid or id (a concept, or an older record) may be outside the range read.
  if (k.uuid || k.id) return { actie: 'onzeker', reden: 'Het staat in de stand maar is niet in Metricool gevonden.' };
  if (ahead < MIN_AHEAD_MINUTES) return { actie: 'te-laat' };
  if (k.bezig) {
    const since = sinds(k.bezig);
    const holder = k.bezig && typeof k.bezig === 'object' ? k.bezig.houder : undefined;
    const fresh = since !== undefined && ageMinutes(since, Date.parse(nu)) < BEZIG_MINUTES;
    // Our own fresh marker is what lets the second look go on; someone else's fresh one means wait; an old one gave no answer.
    if (!fresh) return { actie: 'onzeker', reden: 'Een eerdere poging gaf geen antwoord.' };
    if (!holder || holder !== houder) return { actie: 'wacht' };
  }
  if (!tegoed.ok) return { actie: 'tegoed-op' };
  return { actie: 'plan-in' };
}

/**
 * After a create: is there exactly one post for this channel now? Input {scheduled, uuid?, datum, network, text}.
 * Several matches mean a duplicate: report it, delete nothing. When the create gave no uuid, the single match
 * supplies it. Output {ok, uuid, id, moment} or {ok:false, reden, ...}.
 */
export function afterCreate({ scheduled, uuid, datum, network, text }) {
  const matches = findMatches(scheduled, { uuid, datum, network, text });
  if (matches.length === 0) return { ok: false, reden: 'niet-gevonden' };
  const mine = uuid ? matches.find((m) => m.uuid === uuid) : undefined;
  const behoud = mine ?? matches[0];
  const extra = matches.filter((m) => m !== behoud).map((m) => m.uuid);
  if (extra.length) return { ok: false, reden: 'dubbel', behoud: behoud.uuid, extra };
  return { ok: true, uuid: behoud.uuid, id: behoud.id, moment: behoud.moment };
}

/** The channels an item gets: a post → insta (and pinterest when social-pin said ok); a video → its four, minus overslaan and geplaatst. */
export function channelsFor(doc, { pinterest = false } = {}) {
  if (doc.collection === 'posts') return pinterest ? ['insta', 'pinterest'] : ['insta'];
  const status = doc.data?.kanalen ?? {};
  return VIDEO_CHANNELS.filter((c) => status[c] !== 'overslaan' && status[c] !== 'geplaatst');
}

/** One-sentence error for the record (max 200 characters): the channel errors in one line. */
export function joinFouten(fouten) {
  const parts = Object.entries(fouten).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);
  const text = parts.join(' | ');
  return text ? text.slice(0, 200) : null;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd, file, flag] = process.argv.slice(2);
  try {
    if (!file) throw new Error('Gebruik: decide|after|channels <bestand>');
    const input = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (cmd === 'decide') console.log(JSON.stringify(decide({ ...input, matches: input.matches ?? findMatches(input.scheduled, input) })));
    else if (cmd === 'after') {
      const res = afterCreate(input);
      console.log(JSON.stringify(res));
      if (!res.ok) process.exit(4);
    } else if (cmd === 'channels') console.log(JSON.stringify(channelsFor(input, { pinterest: flag === '--pin' })));
    else throw new Error('Gebruik: decide|after|channels <bestand>');
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
