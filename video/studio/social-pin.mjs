// The Pinterest pin of a Social-studio post, for the Publiceerder (docs/marketing/publiceerder.md,
// channel "pinterest"; owner decision 2026-12-12). Without any dependency, so it runs in a
// claude.ai cloud session where npm is not reachable.
//   node video/studio/social-pin.mjs <doc.json> [--test]
// doc.json: the same file as for social-plan.mjs ({"collection": "posts", "id", "data"}).
// Prints JSON: {ok: true, board, pinTitle, text, pinLink, image} or {ok: false, reden}.
// Exit 1 only on a broken call; a post that gets no pin is ok: false, never an error.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mediaFor, studioItem } from './social-names.mjs';

export const SITE = 'https://jouwhockeystick.nl';
/** Pinterest's limits: a title of 100 characters, a description of 500. */
export const TITLE_MAX = 100;
export const TEXT_MAX = 500;

const clip = (s, max) => {
  const t = s.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max / 2 ? cut.slice(0, space) : cut).replace(/[\s,;:.]+$/, '')}…`;
};

/** Text of a slide or caption without the *stars* that make a word orange. */
const plain = (s) => String(s ?? '').replace(/\*/g, '');

/**
 * The pin for a studio post, or {ok: false, reden} when it gets none: no board in the
 * configuration yet, a video, or a post without a page. The image is the first slide
 * (the opening, 1080 × 1350); the link goes straight to the page, with
 * utm_source=pinterest and the post's id as utm_campaign, so the Marketingstudio can
 * count it per post (src/marketing/socialVisits.ts).
 */
export function pinFor(doc, { board, partnerZin, test = false }) {
  if (!board) return { ok: false, reden: 'Pinterest staat uit: er is nog geen bord in marketing/sites/jouwhockeystick.json (pinterest.bord).' };
  if (doc.collection !== 'posts') return { ok: false, reden: 'Alleen posts gaan naar Pinterest.' };
  const item = studioItem(doc);
  const d = doc.data;
  const pagina = typeof d.pagina === 'string' ? d.pagina : '';
  if (!/^\/[a-z0-9/-]*$/.test(pagina)) return { ok: false, reden: 'De post heeft geen geldige pagina; een pin linkt altijd naar een pagina.' };
  const opening = item.slides[0] ?? {};
  // A post may carry its own pin text ({pin: {titel, tekst}}): a search question for Pinterest
  // instead of the Instagram hook. Without it the pin uses the opening slide and the caption.
  const own = d.pin && typeof d.pin === 'object' ? d.pin : {};
  const ownTitle = typeof own.titel === 'string' ? own.titel : '';
  const ownText = typeof own.tekst === 'string' ? own.tekst : '';
  const pinTitle = clip(plain(ownTitle || opening.kop || d.titel || ''), TITLE_MAX);
  if (!pinTitle) return { ok: false, reden: 'De post heeft geen kop voor de pin.' };
  // The caption without "Link in bio" (a pin links itself) and without the partner sentence, which goes last, whole.
  const zin = String(partnerZin ?? '').trim();
  const core = plain(ownText || d.onderschrift)
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !/link in (de )?bio/i.test(l) && !(zin && l.includes(zin)) && !/^#/.test(l))
    .join(' ');
  const room = TEXT_MAX - (zin ? zin.length + 2 : 0);
  const body = clip(core || pinTitle, room);
  const text = zin ? `${body}\n\n${zin}` : body;
  const params = new URLSearchParams({ utm_source: 'pinterest', utm_medium: 'social', utm_campaign: item.id });
  return {
    ok: true,
    board,
    pinTitle,
    text,
    pinLink: `${SITE}${pagina}?${params}`,
    image: mediaFor(item, { test }).slides[0].url,
  };
}

/** The board and partner sentence from the site configuration. */
export function readConfig(file = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../marketing/sites/jouwhockeystick.json')) {
  const c = JSON.parse(fs.readFileSync(file, 'utf8'));
  return { board: c.pinterest?.bord ?? '', partnerZin: c.partnerlinkZin ?? '' };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [file, ...flags] = process.argv.slice(2);
  try {
    if (!file) throw new Error('Gebruik: node video/studio/social-pin.mjs <doc.json> [--test]');
    const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
    console.log(JSON.stringify(pinFor(doc, { ...readConfig(), test: flags.includes('--test') }), null, 2));
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
