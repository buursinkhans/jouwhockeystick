// The decisions of the Publiceerder that must never depend on an LLM's reading of prose
// (docs/marketing/publiceerder.md, STAP 3; decision log 2026-12-14): is this channel of this item
// already in Metricool, may it be created, did the create produce a duplicate. Pure functions plus a
// small CLI. No dependencies: it runs in a claude.ai cloud session where npm is not reachable.
//
//   node video/studio/social-guard.mjs decide <input.json>   → {actie, ...}
//   node video/studio/social-guard.mjs after  <input.json>   → {ok, uuid?, extra?, ...}
//   node video/studio/social-guard.mjs channels <doc.json> [--pin]  → ["insta", ...]
//   node video/studio/social-guard.mjs create-result <input.json>    → {uitkomst: gelukt|afgewezen|onzeker}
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

/** The post type each studio channel creates (instagramData/facebookData.type, youtubeData.type). tiktok and pinterest have none. */
export const TYPE = { insta: 'POST', reels: 'REEL', shorts: 'short', youtube: 'video' };
const DATA = { instagram: 'instagramData', facebook: 'facebookData', youtube: 'youtubeData' };

/** The type Metricool reports for a post on a network, or undefined when it reports none. */
const typeOf = (p, network) => (DATA[network] ? p?.[DATA[network]]?.type : undefined);

/**
 * The Metricool posts (getScheduledPosts, which lists only posts not yet published) that are this channel of this
 * item: the stored uuid, or else the same date, the same network, the same type (a Short is not a long YouTube
 * video, a Reel is not a carousel post: a post that reports another type is never a match) and the same first
 * 60 characters of the text. Oldest first (creationDate), so the first is the one that existed before the others.
 * Returns {id, uuid, moment, draft, creation, text, mediaCount}.
 */
export function findMatches(scheduled, { uuid, datum, network, channel, type, text }) {
  const net = NETWORK[channel] ?? network;
  const want = fingerprint(text);
  const wantType = type ?? TYPE[channel];
  return (scheduled ?? [])
    .filter((p) => {
      if (uuid && p.uuid === uuid) return true;
      if (dateOf(p) !== datum || !networksOf(p).includes(net) || fingerprint(p.text) !== want) return false;
      const got = typeOf(p, net);
      return !(wantType && got && got !== wantType);
    })
    .sort((a, b) => String(a.creationDate?.dateTime ?? '').localeCompare(String(b.creationDate?.dateTime ?? '')))
    .map((p) => ({ id: p.id, uuid: p.uuid, moment: p.publicationDate?.dateTime, draft: isDraft(p), creation: p.creationDate?.dateTime, text: p.text, mediaCount: (p.media ?? []).length }));
}

/**
 * How a found post differs from what the studio item says now: "tekst" (the text differs after the first 60
 * characters) and "media" (another number of images or videos). Metricool re-hosts the files, so their urls
 * cannot be compared; the count is what can. A difference is reported, never acted on: the post stays as it is.
 */
export function verschillen(match, verwacht) {
  const out = [];
  if (verwacht?.text !== undefined && norm(match.text) !== norm(verwacht.text)) out.push('tekst');
  if (verwacht?.mediaCount !== undefined && match.mediaCount !== verwacht.mediaCount) out.push('media');
  return out;
}

const ageMinutes = (iso, nu) => (nu - Date.parse(iso)) / 60_000;
const sinds = (b) => (typeof b === 'string' ? b : b && typeof b === 'object' ? b.sinds : undefined);

/**
 * What to do with one channel of one approved item. Pure. Input:
 *   kanaal   the channel in the record ({id, uuid, moment, concept, ingetrokken, bezig} or null)
 *   matches  findMatches(...) of a calendar read just now
 *   moment   the planned moment, ISO local time ("2026-12-16T19:30:00")
 *   nu       now (ISO, same local time)
 *   test     true for a proef
 *   tegoed   {ok: boolean} from the allowance script (only needed for "plan-in")
 *   houder   id of this run (marks "bezig")
 *   akkoordOp  when the owner approved the item (metricoolAkkoord.op); a withdrawn post is only put back after a newer approval
 *   verwacht   {text, mediaCount} of the studio item now, to report differences
 * Output {actie, ...}, one of:
 *   klaar          nothing to do (`bevestigd: false`: the post is past its moment, so no longer in the calendar, and was assumed published)
 *   adopteer       it is in Metricool, the record lacks it or still says concept: store {id, uuid, moment}
 *   herstel        a post this Publiceerder withdrew (record: concept + ingetrokken) and the owner approved again afterwards: switch it back on
 *   concept-blijft the owner has not approved again since the withdrawal: leave it
 *   dubbel         more than one match: keep `behoud` (the oldest or the known uuid), report `extra`, never delete
 *   te-laat        the moment is under 15 minutes away
 *   wacht          another run is creating it now
 *   onzeker        it may exist but cannot be found or is not ours to switch on: create NOTHING, ask the owner
 *   tegoed-op      the monthly limit is reached
 *   plan-in        create it (mark bezig first, read the calendar again, decide again)
 * Never "plan-in" while the record knows a post, an id or a "bezig" marker for the channel. A uuid that is not in the
 * calendar is never counted as planned. A concept in Metricool that this Publiceerder did not withdraw is never switched on.
 */
export function decide({ kanaal, matches = [], moment, nu, test = false, tegoed = { ok: true }, houder, akkoordOp, verwacht }) {
  const k = kanaal ?? {};
  const known = k.uuid ? matches.find((m) => m.uuid === k.uuid) : undefined;
  const behoud = known ?? matches[0];
  const extra = matches.filter((m) => m !== behoud).map((m) => m.uuid);
  const ahead = (Date.parse(moment) - Date.parse(nu)) / 60_000;
  const warn = (m) => {
    const w = m ? verschillen(m, verwacht) : [];
    return w.length ? { waarschuwing: w } : {};
  };
  const onzeker = (reden) => ({ actie: 'onzeker', reden });

  if (k.uuid && !k.concept) {
    if (!known) {
      // getScheduledPosts lists only posts not yet published: after its moment a missing post was most likely published.
      if (ahead < 0 && !matches.length) return { actie: 'klaar', bevestigd: false };
      return onzeker(matches.length
        ? `De uuid in de stand staat niet in Metricool, wel een gelijke post met een andere uuid (${behoud.uuid}); controleer Metricool.`
        : 'De post staat in de stand maar niet in Metricool; is hij verwijderd of verplaatst? Controleer Metricool.');
    }
    // getScheduledPosts also lists concepts. A known uuid that is a concept in Metricool is not planned: it does not publish.
    if (known.draft && !test) return onzeker('De post staat als concept in Metricool en is dus niet ingepland; de Publiceerder zet hem niet aan. Zet hem zelf aan of verwijder hem.');
    return extra.length ? { actie: 'dubbel', behoud: known.uuid, extra } : { actie: 'klaar', bevestigd: true, ...warn(known) };
  }
  if (k.concept && k.uuid) {
    // A withdrawn post: only the one we withdrew, only after a newer approval, only while it is far enough ahead.
    if (!known) return onzeker('De ingetrokken post is niet in Metricool gevonden; controleer Metricool. Er wordt niets nieuws aangemaakt.');
    if (!known.draft) return { actie: 'adopteer', behoud: known.uuid, id: known.id, moment: known.moment, ...(extra.length && { extra }) };
    if (!k.ingetrokken) return onzeker('Het intrekmoment van dit concept is niet vastgelegd; zet het zelf aan in Metricool als je het wilt plaatsen.');
    if (!akkoordOp || !(Date.parse(akkoordOp) > Date.parse(k.ingetrokken))) return { actie: 'concept-blijft' };
    if (ahead < MIN_AHEAD_MINUTES) return { actie: 'te-laat' };
    return { actie: 'herstel', behoud: known.uuid, id: known.id, ...(extra.length && { extra }) };
  }
  if (matches.length) {
    // In Metricool but not in the record. A concept we did not withdraw is not ours to switch on (the owner may have made or withdrawn it by hand).
    if (behoud.draft && !test) return onzeker('Het staat als concept in Metricool en is niet door de Publiceerder ingetrokken; het is niet aangezet. Zet het zelf aan of verwijder het.');
    return { actie: extra.length ? 'dubbel' : 'adopteer', behoud: behoud.uuid, id: behoud.id, moment: behoud.moment, ...(extra.length && { extra }), ...warn(behoud) };
  }
  // Nothing found in the calendar. A channel that has an id (an older record) may be outside the range read.
  if (k.id) return onzeker('Het staat in de stand maar is niet in Metricool gevonden.');
  if (k.bezig) {
    const since = sinds(k.bezig);
    const holder = k.bezig && typeof k.bezig === 'object' ? k.bezig.houder : undefined;
    const fresh = since !== undefined && ageMinutes(since, Date.parse(nu)) < BEZIG_MINUTES;
    // Our own fresh marker is what lets the second look go on; someone else's fresh one means wait; an old one gave no answer.
    if (!fresh) return onzeker('Een eerdere poging gaf geen antwoord.');
    if (!holder || holder !== houder) return { actie: 'wacht' };
  }
  if (ahead < MIN_AHEAD_MINUTES) return { actie: 'te-laat' };
  if (!tegoed.ok) return { actie: 'tegoed-op' };
  return { actie: 'plan-in' };
}

/**
 * What createScheduledPost's outcome means. Input {response?, error?: {status?, message?, timedOut?}}.
 *   gelukt     there is an id in the response
 *   afgewezen  Metricool answered with a clear refusal (an HTTP 4xx other than 408, or a validation message): nothing was created,
 *              the "bezig" marker may go
 *   onzeker    a time-out, a network error, a 5xx, a 408 or anything that is not a clear answer: the post may exist.
 *              KEEP the "bezig" marker, create nothing again, and look in the calendar (afterCreate); the next run adopts it.
 */
export function createResult({ response, error } = {}) {
  if (response && (response.id !== undefined || response.uuid !== undefined) && !error) return { uitkomst: 'gelukt' };
  if (!error) return { uitkomst: 'onzeker' };
  if (error.timedOut) return { uitkomst: 'onzeker' };
  const status = Number(error.status);
  if (Number.isInteger(status) && status >= 400 && status < 500 && status !== 408) return { uitkomst: 'afgewezen' };
  return { uitkomst: 'onzeker' };
}

/**
 * After a create: is there exactly one post for this channel now? Input {scheduled, uuid?, datum, network, text}.
 * Several matches mean a duplicate: report it, delete nothing. When the create gave no uuid, the single match
 * supplies it. Output {ok, uuid, id, moment} or {ok:false, reden, ...}.
 */
export function afterCreate({ scheduled, uuid, datum, network, channel, type, text }) {
  const matches = findMatches(scheduled, { uuid, datum, network, channel, type, text });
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
    if (!file) throw new Error('Gebruik: decide|after|channels|create-result <bestand>');
    const input = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (cmd === 'decide') console.log(JSON.stringify(decide({ ...input, matches: input.matches ?? findMatches(input.scheduled, input) })));
    else if (cmd === 'after') {
      const res = afterCreate(input);
      console.log(JSON.stringify(res));
      if (!res.ok) process.exit(4);
    } else if (cmd === 'channels') console.log(JSON.stringify(channelsFor(input, { pinterest: flag === '--pin' })));
    else if (cmd === 'create-result') console.log(JSON.stringify(createResult(input)));
    else throw new Error('Gebruik: decide|after|channels|create-result <bestand>');
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
