// Size budget after `next build` (src/perf/budget.ts): JavaScript and HTML per
// prerendered page and every JavaScript chunk, gzip. Prints a Dutch report,
// adds it to the GitHub job summary and exits 1 when something is over budget.
// Also checks the built pages for links, canonical and noindex (src/perf/seoBuild.ts).
import { appendFileSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';
import { budgetReport, overBudget, scriptSources, type ChunkSize, type PageSize } from '../src/perf/budget';
import { seoProblems } from '../src/perf/seoBuild';
import { SITE_URL } from '../src/lib/site';

const NEXT = '.next';
const APP = join(NEXT, 'server', 'app');
const gzip = (file: string) => gzipSync(readFileSync(file)).length;

const files = (dir: string, ext: string): string[] =>
  readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith(ext))
    .map((f) => join(dir, f));

const chunkBytes = new Map<string, number>();
const sizeOf = (src: string) => {
  if (!chunkBytes.has(src)) chunkBytes.set(src, gzip(join(NEXT, src.replace(/^\/_next\//, ''))));
  return chunkBytes.get(src)!;
};

const built = files(APP, '.html')
  .filter((f) => !/\/_(not-found|global-error)\.html$/.test(f))
  .map((file) => ({
    route: '/' + relative(APP, file).replace(/\.html$/, '').replace(/^index$/, ''),
    html: readFileSync(file, 'utf8'),
  }));

const pages: PageSize[] = built.map(({ route, html }) => {
  return { route, jsBytes: scriptSources(html).reduce((n, src) => n + sizeOf(src), 0), htmlBytes: gzipSync(html).length, htmlRawBytes: Buffer.byteLength(html) };
});

const chunks: ChunkSize[] = files(join(NEXT, 'static'), '.js').map((file) => ({ file: relative(NEXT, file), bytes: gzip(file) }));

if (pages.length === 0) {
  console.error('Geen gebouwde pagina\'s gevonden in .next/server/app: draai eerst `npm run build`.');
  process.exit(1);
}

const problems = seoProblems(built, readFileSync(join(APP, 'sitemap.xml.body'), 'utf8'), SITE_URL);
const report =
  budgetReport(pages, chunks) +
  (problems.length === 0
    ? '\nLinks, canonical en noindex in de gebouwde pagina\'s: in orde.\n'
    : `\n**${problems.length} SEO-problemen in de gebouwde pagina's.**\n\n${problems.slice(0, 30).map((p) => `- ${p}`).join('\n')}\n`);
console.log(report);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
if (overBudget(pages, chunks).length > 0 || problems.length > 0) process.exit(1);
