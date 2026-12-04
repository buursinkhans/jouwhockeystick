/**
 * Fits a pull request description inside GitHub's limit (65,536 characters). The weekly sync failed to open
 * its pull request on 2026-12-04 because the shoe reports list every model (decision log 2026-12-04):
 * the folded per-model lists go first, then the text is cut, with a note where the full report is.
 */
export const GITHUB_BODY_LIMIT = 65_536;

export function fitPrBody(body: string, limit = GITHUB_BODY_LIMIT - 2_000): string {
  if (body.length <= limit) return body;
  const note = '\n\n_Ingekort: de volledige rapporten staan in de samenvatting van de workflow-run._\n';
  const withoutDetails = body.replace(/<details>[\s\S]*?<\/details>/g, '_(lijst per model in de samenvatting van de run)_');
  if (withoutDetails.length + note.length <= limit) return withoutDetails + note;
  // Cut on a line boundary.
  const cut = withoutDetails.slice(0, limit - note.length);
  return cut.slice(0, Math.max(cut.lastIndexOf('\n'), 0)) + note;
}
