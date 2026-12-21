/* Learning Gate in the Studio (docs/marketing/toepassing.md): the fingerprint of what the audience sees, so a
   change after the owner's check is noticed even when the item's modification date does not move.
   The same function exists in src/marketing/toepassing.ts (`inhoudsHash`); a test keeps the two equal. */
(function (root) {
  /* Fields that reach the audience or the channels. Not: kanalen, metricool*, leerpoort*, status, opmerking, bijgewerkt. */
  const INHOUD = ['titel', 'pagina', 'slides', 'scenes', 'onderschrift', 'hashtags', 'altTeksten', 'hook', 'link', 'youtube', 'short', 'reel', 'tiktok', 'thumbnail', 'onderdelen', 'cta', 'tekst', 'datum'];

  function stabiel(v) {
    if (Array.isArray(v)) return '[' + v.map(stabiel).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => JSON.stringify(k) + ':' + stabiel(v[k])).join(',') + '}';
    return JSON.stringify(v === undefined ? null : v);
  }

  /* cyrb53: 53 bits, synchronous, the same in the browser and in Node. It detects change; it is not security. */
  function cyrb53(str) {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
  }

  function inhoudsHash(item) {
    const pick = {};
    for (const k of INHOUD) if (item && item[k] !== undefined && item[k] !== null) pick[k] = item[k];
    return cyrb53(stabiel(pick));
  }

  /* What goes on the item at Goedkeuren, when the item has a Learning Gate. */
  function controleVoor(item, nu) {
    if (!item || !item.leerpoort) return {};
    return { leerpoortControle: { door: 'mens', op: nu || new Date().toISOString(), inhoud: inhoudsHash(item) } };
  }

  /* True when the item changed after the owner's check. Without a stored fingerprint (older checks) it falls back on the dates. */
  function verouderd(item) {
    const c = item && item.leerpoortControle;
    if (!c || typeof c !== 'object') return false;
    if (typeof c.inhoud === 'string') return c.inhoud !== inhoudsHash(item);
    const gewijzigd = Date.parse(item.bijgewerkt || '');
    return Number.isFinite(gewijzigd) && gewijzigd > Date.parse(c.op || '') + 5 * 60000;
  }

  const api = { INHOUD, inhoudsHash, controleVoor, verouderd };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.JhsLeerpoort = api;
})(typeof window !== 'undefined' ? window : globalThis);
