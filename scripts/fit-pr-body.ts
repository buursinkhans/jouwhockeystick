// Shortens a pull request description in place to GitHub's limit (src/lib/prBody.ts).
// Usage: node --experimental-strip-types --import ./scripts/ts-register.mjs scripts/fit-pr-body.ts body.md
import { readFileSync, writeFileSync } from 'node:fs';
import { fitPrBody } from '../src/lib/prBody';

const path = process.argv[2];
if (!path) throw new Error('Geef het bestand met de PR-tekst.');
const body = readFileSync(path, 'utf8');
const short = fitPrBody(body);
writeFileSync(path, short);
console.log(`PR-tekst: ${body.length} tekens, ${short.length} na inkorten.`);
