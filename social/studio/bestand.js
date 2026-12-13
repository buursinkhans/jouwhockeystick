/* Figures from files (decision log 2026-12-13). The scheduled task Dagbericht can no longer write a file into the
   Studio database, so it publishes the sealed daily figures (dagcijfers.json) and sales figures (verkoop.json) as
   files of this page. The Studio reads them here and uses them when they are newer than the database copy.
   Both files stay sealed: this code never opens them, it only picks the newest. */
(function (root) {
  async function lees(naam, fetchFn) {
    try {
      const f = fetchFn || (typeof fetch === 'function' ? fetch : null);
      if (!f) return null;
      const r = await f(naam + '?v=' + Date.now(), { cache: 'no-store' });
      if (!r || !r.ok) return null;
      const j = await r.json();
      return j && typeof j === 'object' && !Array.isArray(j) ? j : null;
    } catch { return null; }
  }
  const tijd = (v) => { const t = Date.parse(v || ''); return Number.isFinite(t) ? t : 0; };

  /* docs: documents of the collection dagbericht, newest first. file: parsed dagcijfers.json or null.
     Returns the list to draw: a document made from the file goes first when it is newer. A document of the same
     day keeps its own fields (bericht) and only takes the figures from the file. */
  function dagDocs(docs, file) {
    const lijst = Array.isArray(docs) ? docs.filter(Boolean) : [];
    if (!file || typeof file.dag !== 'string' || !file.dag || !(file.versleuteld || file.bronnen)) return lijst;
    const top = lijst[0];
    const nieuwer = !top || file.dag > top.datum || (file.dag === top.datum && tijd(file.gemaakt) > tijd(top.gemaakt));
    if (!nieuwer) return lijst;
    const zelfde = lijst.find((d) => d.datum === file.dag);
    const doc = Object.assign({}, zelfde || {}, { datum: file.dag, gemaakt: file.gemaakt || (zelfde && zelfde.gemaakt) || null, cijfers: file, uitBestand: !zelfde });
    return [doc].concat(lijst.filter((d) => d.datum !== file.dag));
  }

  /* sealed: data of verkoop/laatste or null; file: parsed verkoop.json or null. */
  function verkoopKies(sealed, file) {
    const ok = (s) => s && typeof s === 'object' && typeof s.data === 'string' && s.data;
    if (!ok(file)) return sealed || null;
    if (!ok(sealed)) return file;
    return tijd(file.gemaakt) > tijd(sealed.gemaakt) ? file : sealed;
  }

  const api = { lees, dagDocs, verkoopKies };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.JhsBestand = api;
})(typeof window !== 'undefined' ? window : globalThis);
