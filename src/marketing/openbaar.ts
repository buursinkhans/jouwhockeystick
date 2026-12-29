/**
 * The last check before a text goes into a public issue (docs/marketing/kaders.md): social performance
 * figures stay private. It names every line that puts a number next to a social measure, and a
 * weekcijfers block that still carries them. Search figures (Google, Bing) are not social and pass.
 */
const SOCIAL_MEASURE = /\b(bereik|bewaard|gedeeld|weergaven|vertoningen|volgers|interacties|likes|kijktijd|kijkduur|kijkers|skip ?rate|mediaan)\b/i;
const SEARCH = /\b(bing|search console|zoekvraag|zoekprestatie|google|copilot)\b/i;
const BLOCK = /<!--\s*weekcijfers\s+(.*?)\s*-->/;

function blockLeaks(json: string): boolean {
  try {
    const weeks: unknown = JSON.parse(json);
    return !Array.isArray(weeks) || weeks.some((w: Record<string, unknown>) =>
      ['bereik', 'bewaard', 'gedeeld'].some((k) => typeof w[k] === 'number') || Object.keys((w.blijvenPerHook as object | undefined) ?? {}).length > 0);
  } catch {
    return true; // Unreadable: never publish what cannot be checked.
  }
}

export function privateLines(markdown: string): string[] {
  return markdown.split('\n').filter((line) => {
    const block = BLOCK.exec(line);
    if (block) return blockLeaks(block[1] ?? '');
    // Ids in HTML comments and ISO week labels are no figures.
    const text = line.replace(/<!--.*?-->/g, '').replace(/\b(\d{4}-)?W\d{2}\b/g, '');
    return SOCIAL_MEASURE.test(text) && /\d/.test(text) && !SEARCH.test(text);
  });
}
