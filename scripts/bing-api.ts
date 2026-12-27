// Read-only access to the Bing Webmaster API, shared by the weekly Bing report
// and the indexation check. Only GET requests. The key goes in the query
// string, so every error message passes through redact() first.
import type { z } from 'zod';
import { crawlDate, hasNoindex, redact, UrlInfoAnswer, type KeyPage, type Part } from '../src/marketing/bingReport';

const API = 'https://ssl.bing.com/webmaster/api.svc/json';
const KEY = process.env.BING_WEBMASTER_API_KEY;

export async function get<S extends z.ZodType>(method: string, schema: S, siteUrl?: string, url?: string): Promise<Part<z.infer<S>>> {
  if (!KEY) return { ok: false, reden: 'BING_WEBMASTER_API_KEY ontbreekt (GitHub Secrets).' };
  const params = new URLSearchParams({ apikey: KEY });
  if (siteUrl) params.set('siteUrl', siteUrl);
  if (url) params.set('url', url);
  try {
    const res = await fetch(`${API}/${method}?${params}`, { headers: { Accept: 'application/json' } });
    const text = await res.text();
    if (!res.ok) {
      // Bing answers errors as {"ErrorCode":3,"Message":"InvalidApiKey"}; show only the message.
      let msg = '';
      try {
        const body = JSON.parse(text) as { Message?: unknown };
        if (typeof body.Message === 'string') msg = `: ${body.Message.slice(0, 120)}`;
      } catch {
        /* not JSON */
      }
      return { ok: false, reden: redact(`${method} gaf HTTP ${res.status}${msg}.`, KEY) };
    }
    const parsed = schema.safeParse(JSON.parse(text));
    if (!parsed.success) return { ok: false, reden: `${method}: antwoord had een onverwachte vorm (${redact(parsed.error.issues[0]?.message ?? '', KEY)}).` };
    return { ok: true, value: parsed.data };
  } catch (e) {
    // Never print the error object itself: it may hold the request url.
    return { ok: false, reden: `${method} kon niet worden gelezen (${e instanceof Error ? redact(e.name, KEY) : 'onbekende fout'}).` };
  }
}

async function livePage(url: string): Promise<KeyPage['live']> {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)' } });
    return { ok: true, value: { status: res.status, noindex: hasNoindex(await res.text(), res.headers.get('x-robots-tag')) } };
  } catch {
    return { ok: false, reden: `${url} kon niet worden opgehaald.` };
  }
}

export async function keyPage(domain: string, site: string, path: string): Promise<KeyPage> {
  const url = new URL(path, `https://${domain}`).toString();
  const info = await get('GetUrlInfo', UrlInfoAnswer, site, url);
  return {
    path,
    live: await livePage(url),
    bing: info.ok
      ? { ok: true, value: { crawled: crawlDate(info.value.d.LastCrawledDate), status: info.value.d.HttpStatus || null } }
      : info,
  };
}
