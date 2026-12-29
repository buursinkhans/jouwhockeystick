// Temporary (removed right after one run; approved by the owner on 2026-12-29): reads the GEO figures once and
// prints them encrypted to a one-off key, so no figure is readable in this public repository. Read-only.
import { constants, createCipheriv, publicEncrypt, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { collectGeo, geoCategory, type GeoQuery } from '../src/seo/geo';
import { getToken, readServiceAccount } from '../src/seo/googleAuth';

const GSC = 'https://searchconsole.googleapis.com/webmasters/v3/sites';

async function main() {
  const token = await getToken(readServiceAccount());
  const sites = process.env.GSC_SITE_URL ? [process.env.GSC_SITE_URL] : ['sc-domain:jouwhockeystick.nl', 'https://jouwhockeystick.nl/'];
  const out: { sites: unknown[] } = { sites: [] };
  for (const site of sites) {
    const call = async (body: object) => {
      const res = await fetch(`${GSC}/${encodeURIComponent(site)}/searchAnalytics/query`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const text = await res.text();
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
      return JSON.parse(text) as { rows?: { keys?: string[]; clicks: number; impressions: number }[]; responseAggregationType?: string };
    };
    try {
      const query: GeoQuery = async (body) => ((await call(body)).rows ?? []).map((r) => ({ ...r, keys: r.keys ?? [] }));
      const data = await collectGeo(query, new Date().toISOString().slice(0, 10), (p) => geoCategory(p, () => false), new Date().toISOString());
      // The reference period of the manual export, without dimensions, final and including fresh data.
      const period = { startDate: '2026-10-07', endDate: '2026-12-27', type: 'web' };
      const reference: unknown[] = [];
      for (const extra of [{}, { scope: 'generativeAi' }, { dataState: 'all' }, { dataState: 'all', scope: 'generativeAi' }]) {
        const json = await call({ ...period, ...extra });
        reference.push({ extra, rows: json.rows ?? [], aggregation: json.responseAggregationType });
      }
      out.sites.push({ site, reference, dagen: data.dagen, paginas: data.paginas, paginaDagen: data.paginaDagen });
      break;
    } catch (e) {
      out.sites.push({ site, error: e instanceof Error ? e.message : 'unknown' });
    }
  }
  const key = randomBytes(32);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(out)), cipher.final()]);
  const wrapped = publicEncrypt({ key: readFileSync('scripts/geo-validatie.pub.txt', 'utf8'), padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' }, key);
  console.log(`GEOSEALED:${[wrapped, iv, cipher.getAuthTag(), data].map((b) => b.toString('base64')).join('.')}`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : 'failed');
  process.exit(1);
});
