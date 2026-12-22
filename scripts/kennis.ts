/**
 * The knowledge commands of the Social-planner and the Publiceerder
 * (docs/marketing/toepassing.md). No packages needed: these run in a routine
 * where nothing is installed, like `marketing:budget`.
 *
 *   npm run --silent kennis -- selecteer <kanalen, komma> <formaat>
 *   npm run --silent kennis -- toepassing <item.json> <kanalen, komma> <formaat|auto> [concept|goedkeuring|publicatie]
 *
 * Channels may be Social-studio channels (insta, reels, shorts, youtube, tiktok,
 * pinterest) or networks (instagram, facebook, ...). Format `auto` reads it from
 * the document: a video for `collection: "videos"`, otherwise an image.
 *
 * Both check the integrity of docs/marketing/optimalisatie.md first and fail
 * closed: exit 4 when the file is missing or does not pass, so a broken
 * selection never ends up on an item unnoticed. `toepassing` exits 3 when a
 * finding blocks the stage the item is in, otherwise 0.
 */
import { existsSync, readFileSync } from 'node:fs';
import { blocking, controleer, exitCodeVoor, isBeschermd, isNieuw, laadInstructies, selecteer, type Fase } from '../src/marketing/toepassing';

const [cmd, a, b, c, d] = process.argv.slice(2);
const FILE = 'docs/marketing/optimalisatie.md';
const SITE = 'marketing/sites/jouwhockeystick.json';

/** Social-studio channel to the networks it publishes on. */
const NETWORKS: Record<string, string[]> = { insta: ['instagram', 'facebook'], reels: ['instagram', 'facebook'], shorts: ['youtube'], youtube: ['youtube'], tiktok: ['tiktok'], pinterest: ['pinterest'] };
const networks = (list: string) => [...new Set(list.split(',').flatMap((k) => NETWORKS[k] ?? [k]))];

const geladen = () => laadInstructies(existsSync(FILE) ? readFileSync(FILE, 'utf8') : null);
const out = (value: unknown) => console.log(JSON.stringify(value, null, 2));

if (cmd === 'selecteer') {
  if (!a || !b) {
    console.error('Gebruik: selecteer <kanalen, gescheiden door komma> <formaat>');
    process.exit(2);
  }
  const loaded = geladen();
  if (!loaded.ok) {
    out({ ok: false, reden: loaded.reden, kennisselectie: { status: 'mislukt', op: new Date().toISOString() } });
    process.exit(4);
  }
  const perKanaal = networks(a).map((kanaal) => ({ kanaal, instructies: selecteer(loaded.instructies, { merk: 'jouwhockeystick', kanaal, formaat: b }) }));
  out({
    ok: true,
    formaat: b,
    exportHash: loaded.exportHash,
    // Copy this into `leerpoort.kennisselectie` of the item.
    kennisselectie: { status: 'gelukt', exportHash: loaded.exportHash, op: new Date().toISOString() },
    perKanaal,
    ontbreekt: perKanaal.filter((p) => p.instructies.length === 0).map((p) => p.kanaal),
  });
} else if (cmd === 'toepassing') {
  const fase = d ?? 'concept';
  if (!a || !b || !c || !['concept', 'goedkeuring', 'publicatie'].includes(fase)) {
    console.error('Gebruik: toepassing <item.json> <kanalen, gescheiden door komma> <formaat|auto> [concept|goedkeuring|publicatie]');
    process.exit(2);
  }
  const raw = JSON.parse(readFileSync(a, 'utf8')) as Record<string, unknown>;
  // The Publiceerder writes {collection, id, data}; the planner writes the item itself.
  const item = (raw.data && typeof raw.data === 'object' && !Array.isArray(raw.data) ? raw.data : raw) as Record<string, unknown>;
  const site = JSON.parse(readFileSync(SITE, 'utf8')) as { leerpoortVerplichtVanaf?: string | null };
  const nieuw = isNieuw(item, site.leerpoortVerplichtVanaf);
  const beschermd = isBeschermd(item, site.leerpoortVerplichtVanaf);
  const formaat = c === 'auto' ? (raw.collection === 'videos' ? 'video' : 'beeld') : c;
  const loaded = geladen();
  if (!loaded.ok) {
    // Fail closed: for a new item a broken knowledge file blocks; for an older item it is only reported.
    out({ ok: false, reden: loaded.reden, verplicht: nieuw, blokkeert: nieuw, findings: [{ level: nieuw ? 'P0' : 'P1', rule: 'kennisselectie-mislukt', detail: loaded.reden }] });
    process.exit(nieuw ? 3 : 4);
  }
  const result = controleer(item, loaded.instructies, { kanalen: networks(b), formaat, fase: fase as Fase, nieuw, beschermd, exportHash: loaded.exportHash });
  out({ ok: true, ...result, blokkerend: [...new Set(blocking(result.findings).map((f) => f.rule))] });
  process.exit(exitCodeVoor(result.findings, nieuw));
} else {
  console.error('Gebruik: selecteer | toepassing');
  process.exit(2);
}
