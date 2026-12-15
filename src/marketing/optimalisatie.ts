/**
 * Integrity check of docs/marketing/optimalisatie.md, the exported optimization
 * instructions of the private repository marketing-motor (docs/kennis.md
 * there). The file is generated there and approved by the
 * owner before it comes here; this check needs no access to the private
 * knowledge and only looks at the file itself:
 *
 * - the file has the fixed shape and nothing else (no free prose);
 * - the count, the hash per line and the hash of the whole file match;
 * - every instruction starts with its scope tag `[brand | channels | formats]`,
 *   so it can only be used where it applies; only this brand and "all brands"
 *   belong in this public repository, never the scope of another concept;
 * - no private item id, no key, no personal data, no result figure.
 *
 * Findings carry a rule and a line number, never the text. The rules are an
 * extra layer; the approval of the exact text in the private repo is the gate.
 * The patterns repeat src/kennis/rules.ts of marketing-motor on purpose: the
 * two repositories cannot import from each other.
 */
import { createHash } from 'node:crypto';

export type OptimalisatieFinding = { rule: string; line: number };

const HEADER = '<!-- GEGENEREERD door marketing-motor (npm run kennis:export). Niet met de hand bewerken. -->';
const TITLE = '# Optimalisatie-instructies';
const INTRO = /^Alleen instructies die de eigenaar heeft vrijgegeven\. Aantal: (\d+)\.$/;
const BULLET = /^- (.+) <!-- h:([0-9a-f]{16}) -->$/;
const FOOTER = /^<!-- export-sha256:([0-9a-f]{64}) -->$/;

const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');

const UNITS = new Set([
  'woord', 'woorden', 'teken', 'tekens', 'regel', 'regels', 'post', 'posts', 'dag', 'dagen', 'week', 'weken', 'maand',
  'maanden', 'uur', 'minuut', 'minuten', 'seconde', 'seconden', 'keer', 'stap', 'stappen', 'item', 'items', 'onderwerp',
  'onderwerpen', 'hashtag', 'hashtags', 'slide', 'slides', 'beeld', 'beelden', 'kanaal', 'kanalen', 'concept', 'concepten',
  'video', "video's", 'reel', 'reels', 'story', 'stories', 'zin', 'zinnen', 'alinea', "alinea's",
]);

/** Scope vocabulary of the exported tag (marketing-motor, src/kennis/schema.ts, scopeLabel). */
const BRANDS_HERE = new Set(['alle merken', 'jouwhockeystick']);
const BRANDS_OTHER = new Set(['heldernalaten', 'stopmetopnieuwbeginnen']);
const CHANNELS = new Set(['instagram', 'facebook', 'tiktok', 'youtube', 'pinterest', 'website']);
const FORMATS = new Set(['video', 'beeld', 'artikel', 'tekst']);
const SCOPE = /^\[([^\]|]+) \| ([^\]|]+) \| ([^\]|]+)\] (\S.*)$/;

/** `all` alone, or a list of different known values: never `all` combined with others. */
function validList(list: string, all: string, known: Set<string>): boolean {
  if (list === all) return true;
  const parts = list.split(', ');
  return parts.every((p) => known.has(p)) && new Set(parts).size === parts.length;
}

/** The scope problem of a line, or null when the tag is complete and valid for this repository. */
function scopeProblem(text: string): string | null {
  const m = SCOPE.exec(text);
  if (!m) return 'scope-ontbreekt';
  const [, brand = '', channels = '', formats = ''] = m;
  if (BRANDS_OTHER.has(brand)) return 'scope-ander-merk';
  if (!BRANDS_HERE.has(brand) || !validList(channels, 'alle kanalen', CHANNELS) || !validList(formats, 'alle formaten', FORMATS)) {
    return 'scope-ongeldig';
  }
  return null;
}

const PATTERNS: { rule: string; re: RegExp }[] = [
  { rule: 'sleutel', re: /gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{40,}|sk-ant-[A-Za-z0-9_-]{20,}|nfp_[A-Za-z0-9]{30,}|phx_[A-Za-z0-9]{30,}|(EAA|IGAA)[A-Za-z0-9_-]{60,}|AIza[0-9A-Za-z_-]{35}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { rule: 'persoon-email', re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/ },
  { rule: 'persoon-telefoon', re: /(?:\+31|0031|(?<![\d-]))0?[1-9](?:[\s-]?\d){8}(?!\d)/ },
  { rule: 'persoon-account', re: /(?:^|[\s(])@[A-Za-z0-9._]{2,}/ },
  { rule: 'persoon-postcode', re: /\b[1-9]\d{3}\s?[A-Z]{2}\b/ },
  { rule: 'persoon-profiel-url', re: /(?:instagram\.com|facebook\.com|tiktok\.com|linkedin\.com|x\.com|twitter\.com|youtube\.com\/@)\/[A-Za-z0-9@._-]+/i },
  { rule: 'prive-kennisid', re: /\bK-[a-z0-9-]{3,}/ },
  { rule: 'bedrag-of-percentage', re: /[%€]|\b(procent|percent|euro)\b/i },
];

function hasLooseNumber(text: string): boolean {
  // The 4P rhythm of the method is a named term with a digit, no result.
  const cleaned = text
    .replace(/\b\d{4}-\d{2}-\d{2}\b/g, ' ')
    .replace(/\bweek\s+\d{1,2}\b/gi, ' ')
    .replace(/\b4P(?![\p{L}\d])/gu, ' ');
  for (const m of cleaned.matchAll(/\d[\d.,]*(?:\s*(?:-|–|tot|of)\s*\d[\d.,]*)?\s*([\p{L}']+)?/gu)) {
    if (!UNITS.has((m[1] ?? '').toLowerCase())) return true;
  }
  return false;
}

/** Empty list means the file is in order. */
export function checkOptimalisatie(file: string): OptimalisatieFinding[] {
  const findings: OptimalisatieFinding[] = [];
  const add = (rule: string, line: number) => findings.push({ rule, line });
  if (!file.endsWith('\n') || file.endsWith('\n\n')) add('einde-van-bestand', 0);

  const lines = file.replace(/\n$/, '').split('\n');
  const footerAt = lines.length - 1;
  const footer = FOOTER.exec(lines[footerAt] ?? '');
  if (!footer) add('voetregel-ontbreekt', footerAt + 1);
  else {
    const body = `${lines.slice(0, footerAt).join('\n')}\n`;
    if (sha256(body) !== footer[1]) add('hash-van-bestand-klopt-niet', footerAt + 1);
  }

  if (lines[0] !== HEADER) add('kop-ontbreekt', 1);
  if (lines[1] !== TITLE) add('titel-ontbreekt', 2);
  if (lines[2] !== '') add('opbouw', 3);
  const intro = INTRO.exec(lines[3] ?? '');
  if (!intro) add('intro-ontbreekt', 4);
  if (lines[4] !== '') add('opbouw', 5);

  let bullets = 0;
  for (let i = 5; i < footerAt; i += 1) {
    const text = lines[i] ?? '';
    const bullet = BULLET.exec(text);
    if (!bullet) {
      add('regel-niet-toegestaan', i + 1);
      continue;
    }
    bullets += 1;
    if (sha256(bullet[1] ?? '').slice(0, 16) !== bullet[2]) add('hash-van-regel-klopt-niet', i + 1);
    const problem = scopeProblem(bullet[1] ?? '');
    if (problem) add(problem, i + 1);
    if (hasLooseNumber(bullet[1] ?? '')) add('getal-zonder-toegestane-eenheid', i + 1);
    for (const { rule, re } of PATTERNS) if (re.test(bullet[1] ?? '')) add(rule, i + 1);
  }
  if (intro && Number(intro[1]) !== bullets) add('aantal-klopt-niet', 4);
  return findings;
}
