// The Publiceerder's own record (docs/marketing/publiceerder.md): what it rendered,
// what it put in Metricool (id, uuid) and what went wrong, per studio item. It lives
// in the repo, on the branch "social-state" (video/studio/state/publiceerder.json).
// The routine never writes to the Social-studio database (a write there asks for
// permission in every cloud run), and the proxy of a cloud session does not allow
// writing files through the GitHub API. So the routine reads the record through the
// API and sends each change as a patch to the workflow social-state.yml, which writes
// it with its own token, one change at a time (decision log 2026-11-10).
// No dependencies: it runs in a claude.ai cloud session, where npm is not reachable.
//
//   node video/studio/social-state.mjs get                → {"sha", "state"}
//   node video/studio/social-state.mjs patch <file> [--wait]
//       sends {items: {"posts/<id>": <whole record> | null}, laatsteRun?, tegoed?};
//       with --wait it waits (max. 3 minutes) until the record shows it; exit 5 if not.
//   node video/studio/social-state.mjs budget <YYYY-MM>   → [{uuid, moment}] of that month
//   node video/studio/social-state.mjs slot take <houder>  → takes the run slot (exit 6 if another run holds it)
//   node video/studio/social-state.mjs slot release <houder>
//   node video/studio/social-state.mjs slot check <houder>  → exit 6 unless the run holds the slot with >= 10 minutes left
//
// Reliability (decision log 2026-12-14): one run at a time through a lease ("slot") in the
// record; patches of a run that no longer holds it are refused (fencing); a patch id is
// applied once; a channel that has a uuid never loses it to a later whole-record write.
//   node video/studio/social-state.mjs apply <state-file>  (the workflow: patch from $PATCH_B64)

import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

export const STATE_BRANCH = 'social-state';
export const STATE_PATH = 'video/studio/state/publiceerder.json';
const REPO = process.env.GITHUB_REPOSITORY || 'buursinkhans/jouwhockeystick';
const KEY = /^(posts|videos)\/[a-z0-9-]{1,80}$/;

export const emptyState = () => ({ versie: 1, items: {}, laatsteRun: null, tegoed: null, wijziging: null, resultaten: {}, onderzoek: null });

/** How long a run may hold the slot without any accepted patch (minutes). Every accepted patch of the holder renews it. */
export const SLOT_MINUTES = 30;
/** How many processed patch ids the record remembers, so a dispatch that is sent twice is applied once. */
const KEEP_IDS = 40;
const HOUDER = /^[a-z0-9-]{8,64}$/;

// Results of the Onderzoeker (docs/marketing/onderzoeker.md): one per Metricool post, kept beyond Metricool's 30 days.
const RESULT_KEY = /^[a-z]+\/[A-Za-z0-9_-]{1,40}$/;

/** The key of a studio item in the record: "posts/<id>" or "videos/<id>". */
export const itemKey = (collection, id) => `${collection}/${id}`;

/** A channel is "bezig" for this long at most when the allowance counts it as a post that probably exists (hours). */
const BEZIG_COUNTS_HOURS = 24;
const bezigSinds = (b) => (typeof b === 'string' ? b : b && typeof b === 'object' ? b.sinds : undefined);

/**
 * Every Metricool post the record knows, as {uuid, moment}: what the allowance counts (also published ones).
 * Besides the channels with a uuid it counts (1) a channel with only a Metricool id (older records: the
 * studio kept the id, not the uuid), as "id:<id>", and (2) a channel that is "bezig" with a known moment,
 * as "bezig:<key>:<kanaal>": the create may have gone through before the patch with its uuid landed.
 * Both can count one post twice at worst; a count that is too high is the safe side of a limit.
 */
export function plannedPosts(state, now = new Date()) {
  const out = [];
  for (const [key, item] of Object.entries(state.items ?? {})) {
    for (const [kanaal, k] of Object.entries(item?.kanalen ?? {})) {
      if (!k || typeof k !== 'object') continue;
      const moment = k.moment ?? (k.bezig && typeof k.bezig === 'object' ? k.bezig.moment : undefined);
      if (!moment) continue;
      if (k.uuid) out.push({ uuid: k.uuid, moment });
      else if (k.id) out.push({ uuid: `id:${k.id}`, moment });
      else if (k.bezig) {
        const since = Date.parse(bezigSinds(k.bezig) ?? '');
        if (Number.isFinite(since) && now.getTime() - since < BEZIG_COUNTS_HOURS * 3_600_000) out.push({ uuid: `bezig:${key}:${kanaal}`, moment });
      }
    }
  }
  return out;
}

/**
 * The item after a whole-record write: the new record wins, except that it may never
 * lose what a run already recorded. A channel with a uuid cannot be replaced by an entry
 * without one (a stale "bezig", or a run that read the record before another run wrote),
 * and a rendered item keeps its media. Pure.
 */
export function mergeItem(old, next) {
  if (!old || typeof old !== 'object') return next;
  const out = { ...next };
  const kanalen = { ...(next.kanalen ?? {}) };
  for (const [kanaal, o] of Object.entries(old.kanalen ?? {})) {
    if (o && typeof o === 'object' && o.uuid && !(kanalen[kanaal] && kanalen[kanaal].uuid)) kanalen[kanaal] = o;
  }
  if (Object.keys(kanalen).length) out.kanalen = kanalen;
  if (old.media && !next.media) out.media = old.media;
  return out;
}

/** A record read from GitHub; anything that is not a record is refused. */
export function parseState(text) {
  const s = JSON.parse(text);
  if (!s || typeof s !== 'object' || s.versie !== 1 || typeof s.items !== 'object' || s.items === null || Array.isArray(s.items)) {
    throw new Error('Het bestand is geen geldige stand van de Publiceerder.');
  }
  return s;
}

/**
 * Social performance figures never go into the public repository (docs/marketing/kaders.md). These keys are
 * removed from results and research notes, before the patch is sent and again when it is applied.
 */
const PRIVE = new Set(['waarde', 'bewaard', 'gedeeld', 'blijven', 'bereik', 'weergaven', 'interacties', 'likes', 'vertoningen', 'volgers', 'kijktijd', 'kijktijdSec', 'skipPct', 'index', 'indexA', 'indexB']);

export function zonderCijfers(value) {
  if (Array.isArray(value)) return value.map(zonderCijfers);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).filter(([k]) => !PRIVE.has(k)).map(([k, v]) => [k, zonderCijfers(v)]));
}

/** The patch as it may be published: items stay as they are, results and research notes lose their figures. */
export function openbarePatch(patch) {
  if (!patch || typeof patch !== 'object') return patch;
  return {
    ...patch,
    ...(patch.resultaten && { resultaten: zonderCijfers(patch.resultaten) }),
    ...(patch.onderzoek && { onderzoek: zonderCijfers(patch.onderzoek) }),
  };
}

/** A patch: whole item records per key (null removes one), results per "<kanaal>/<uuid>" (merged the same way), and optionally laatsteRun, tegoed and onderzoek. Throws on anything else. */
export function validatePatch(patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw new Error('De wijziging is geen object.');
  const allowed = new Set(['id', 'items', 'laatsteRun', 'tegoed', 'resultaten', 'onderzoek', 'houder', 'slot']);
  for (const k of Object.keys(patch)) if (!allowed.has(k)) throw new Error(`Onbekend veld in de wijziging: ${k}`);
  if (typeof patch.id !== 'string' || !/^[a-z0-9-]{8,64}$/.test(patch.id)) throw new Error('De wijziging heeft geen geldige id.');
  if (patch.houder !== undefined && (typeof patch.houder !== 'string' || !HOUDER.test(patch.houder))) throw new Error('De houder van het slot is geen geldige id.');
  if (patch.slot !== undefined && patch.slot !== 'take' && patch.slot !== 'release') throw new Error('slot moet take of release zijn.');
  if (patch.slot !== undefined && patch.houder === undefined) throw new Error('slot vraagt een houder.');
  const items = patch.items ?? {};
  if (typeof items !== 'object' || Array.isArray(items)) throw new Error('items moet een object zijn.');
  for (const [key, value] of Object.entries(items)) {
    if (!KEY.test(key)) throw new Error(`Ongeldige sleutel: ${key}`);
    if (value !== null && (typeof value !== 'object' || Array.isArray(value))) throw new Error(`Ongeldige stand voor ${key}`);
  }
  const results = patch.resultaten ?? {};
  if (typeof results !== 'object' || Array.isArray(results)) throw new Error('resultaten moet een object zijn.');
  for (const [key, value] of Object.entries(results)) {
    if (!RESULT_KEY.test(key)) throw new Error(`Ongeldige sleutel voor een resultaat: ${key}`);
    if (value !== null && (typeof value !== 'object' || Array.isArray(value))) throw new Error(`Ongeldig resultaat voor ${key}`);
  }
  if (patch.onderzoek !== undefined && patch.onderzoek !== null && (typeof patch.onderzoek !== 'object' || Array.isArray(patch.onderzoek))) throw new Error('onderzoek moet een object zijn.');
  if (JSON.stringify(patch).length > 40_000) throw new Error('De wijziging is te groot.');
  return patch;
}

/**
 * Does `houder` hold the slot now, with at least `marge` minutes left? The run checks this right before every
 * write to Metricool (create, update): a run that stalled and lost its lease must not write there.
 */
export function slotCheck(state, houder, now = new Date(), marge = 10) {
  const slot = state.slot;
  if (!slot || slot.houder !== houder) return { ok: false, reden: 'Het slot is niet van deze run.' };
  const left = (Date.parse(slot.tot) - now.getTime()) / 60_000;
  if (!(left >= marge)) return { ok: false, reden: `Het slot verloopt over ${Math.max(0, Math.floor(left))} minuten.` };
  return { ok: true, minuten: Math.floor(left) };
}

const refuse = (state, patch, reden) => ({ ...state, geweigerd: { id: patch.id, reden } });
const plusMinutes = (now, m) => new Date(now.getTime() + m * 60_000).toISOString();

/**
 * The record after a patch. Pure; `now` is the moment of writing (the workflow passes the real time).
 *  - A patch id that was already applied changes nothing (a dispatch sent twice).
 *  - slot "take": the run gets the slot if it is free, expired or its own; otherwise the patch is refused.
 *  - A patch with a houder is applied only while that run holds the slot, and renews the lease.
 *  - Items are replaced as a whole (null removes one), but never lose a uuid or media (mergeItem).
 * A refused patch changes nothing but `geweigerd: {id, reden}`, so the sender can tell.
 */
export function applyPatch(state, patch, now = new Date()) {
  validatePatch(patch);
  if ((state.verwerkt ?? []).includes(patch.id)) return state;
  const slot = state.slot ?? null;
  const free = !slot || Date.parse(slot.tot) <= now.getTime();
  const held = !free && patch.houder !== undefined && slot.houder === patch.houder;
  const verwerkt = [...(state.verwerkt ?? []), patch.id].slice(-KEEP_IDS);
  if (patch.slot === 'take') {
    if (!free && !held) return refuse(state, patch, `Het slot is van een andere run (tot ${slot.tot}).`);
    return { ...state, slot: { houder: patch.houder, sinds: held ? slot.sinds : now.toISOString(), tot: plusMinutes(now, SLOT_MINUTES) }, geweigerd: null, wijziging: patch.id, verwerkt };
  }
  // The Publiceerder's own fields (items, laatsteRun, tegoed) are only written under the slot; a write without a houder is refused,
  // so a run that skipped the slot, or an old routine, cannot overwrite what a run under the slot recorded.
  const touchesRun = Object.keys(patch.items ?? {}).length > 0 || patch.laatsteRun !== undefined || patch.tegoed !== undefined;
  if (touchesRun && patch.houder === undefined) return refuse(state, patch, 'Een wijziging van de stand vraagt een houder van het slot.');
  if (patch.houder !== undefined && !held) return refuse(state, patch, free ? 'Het slot is verlopen of niet genomen.' : 'Het slot is van een andere run.');
  const items = { ...state.items };
  for (const [key, value] of Object.entries(patch.items ?? {})) {
    if (value === null) delete items[key];
    else items[key] = mergeItem(items[key], value);
  }
  const resultaten = { ...(state.resultaten ?? {}) };
  for (const [key, value] of Object.entries(patch.resultaten ?? {})) {
    if (value === null) delete resultaten[key];
    // New figures are dropped; what was stored before stays until it moves to private storage.
    else resultaten[key] = { ...resultaten[key], ...zonderCijfers(value) };
  }
  return {
    ...state,
    items,
    resultaten,
    ...(patch.onderzoek !== undefined && { onderzoek: zonderCijfers(patch.onderzoek) }),
    ...(patch.laatsteRun !== undefined && { laatsteRun: patch.laatsteRun }),
    ...(patch.tegoed !== undefined && { tegoed: patch.tegoed }),
    ...(held && { slot: patch.slot === 'release' ? null : { ...slot, tot: plusMinutes(now, SLOT_MINUTES) } }),
    geweigerd: null,
    wijziging: patch.id,
    verwerkt,
  };
}

function gh(args) {
  return spawnSync('gh', args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
}

/** Reads the record through the API (reading is allowed from a cloud session). No branch or file yet: an empty record. */
export function getState() {
  const r = gh(['api', `repos/${REPO}/contents/${STATE_PATH}?ref=${STATE_BRANCH}`]);
  if (r.status !== 0) {
    if (/Not Found|404/.test(r.stderr + r.stdout)) return { sha: null, state: emptyState() };
    throw new Error('Kan de stand niet lezen: ' + r.stderr.slice(-300));
  }
  const file = JSON.parse(r.stdout);
  return { sha: file.sha, state: parseState(Buffer.from(file.content, 'base64').toString('utf8')) };
}

/** Starts social-state.yml with the patch; with wait, polls until the record shows it was applied or refused. */
export function sendPatch(patch, { wait = false } = {}) {
  // Stripped before the dispatch: workflow inputs and logs of a public repository are public too.
  const withId = openbarePatch({ ...patch, id: patch.id ?? randomUUID() });
  validatePatch(withId);
  const b64 = Buffer.from(JSON.stringify(withId)).toString('base64');
  const r = gh(['api', '-X', 'POST', `repos/${REPO}/actions/workflows/social-state.yml/dispatches`, '-f', `ref=${process.env.SOCIAL_REF || 'main'}`, '-f', `inputs[wijziging]=${b64}`]);
  if (r.status !== 0) throw new Error('Kan de stand niet bijwerken: ' + (r.stderr || r.stdout).slice(-300));
  if (!wait) return { id: withId.id, applied: null };
  const until = Date.now() + 180_000;
  while (Date.now() < until) {
    spawnSync('sleep', ['10']);
    try {
      const { state } = getState();
      if (state.geweigerd?.id === withId.id) return { id: withId.id, applied: false, geweigerd: state.geweigerd.reden };
      if ((state.verwerkt ?? []).includes(withId.id) || state.wijziging === withId.id) return { id: withId.id, applied: true };
    } catch { /* read again */ }
  }
  return { id: withId.id, applied: false };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd, a, b] = process.argv.slice(2);
  try {
    if (cmd === 'get') console.log(JSON.stringify(getState()));
    else if (cmd === 'patch') {
      if (!a) throw new Error('Gebruik: patch <bestand> [--wait]');
      const patch = JSON.parse(fs.readFileSync(a, 'utf8'));
      // The id goes back into the file: sending the same file again (a retry) is then applied once, not twice.
      if (!patch.id) { patch.id = randomUUID(); fs.writeFileSync(a, JSON.stringify(patch)); }
      const res = sendPatch(patch, { wait: b === '--wait' });
      console.log(JSON.stringify(res));
      if (res.geweigerd) process.exit(6);
      if (res.applied === false) process.exit(5);
    } else if (cmd === 'slot' && a === 'check') {
      if (!b) throw new Error('Gebruik: slot check <houder>');
      const res = slotCheck(getState().state, b);
      console.log(JSON.stringify(res));
      if (!res.ok) process.exit(6);
    } else if (cmd === 'slot') {
      if (!['take', 'release'].includes(a) || !b) throw new Error('Gebruik: slot take|release|check <houder>');
      const res = sendPatch({ slot: a, houder: b }, { wait: true });
      console.log(JSON.stringify(res));
      if (res.geweigerd) process.exit(6);
      if (res.applied === false) process.exit(5);
    } else if (cmd === 'budget') {
      if (!/^\d{4}-\d{2}$/.test(a ?? '')) throw new Error('Gebruik: budget <JJJJ-MM>');
      console.log(JSON.stringify(plannedPosts(getState().state).filter((p) => p.moment.startsWith(a))));
    } else if (cmd === 'apply') {
      // In the workflow: the checked-out branch, the patch from the environment.
      if (!a) throw new Error('Gebruik: apply <bestand>');
      const current = fs.existsSync(a) ? parseState(fs.readFileSync(a, 'utf8')) : emptyState();
      const patch = JSON.parse(Buffer.from(process.env.PATCH_B64 ?? '', 'base64').toString('utf8'));
      fs.writeFileSync(a, JSON.stringify(applyPatch(current, patch), null, 2) + '\n');
      console.log('ok');
    } else throw new Error('Gebruik: get | patch <bestand> [--wait] | slot take|release|check <houder> | budget <JJJJ-MM> | apply <bestand>');
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
