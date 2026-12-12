import type { SizeAdvice } from '@/advice-engine/sizeAdvice';

/**
 * The size sentences of the advice, apart from resultCopy.ts because the length
 * helper runs in the browser: resultCopy imports the advice rules and with them
 * the whole catalog, which then went to every article page (code review
 * 2026-12-12). Keep this module free of catalog data.
 */

export function formatInch(inch: number): string {
  return `${String(inch).replace('.', ',')} inch`;
}

export const GROWTH_WARNING =
  'Koop niet extra groot ‘op de groei’; een te lange stick kan balcontrole en houding bemoeilijken.';

export function sizeAdviceText(size: SizeAdvice): string[] {
  const lines: string[] = [];
  if (size.alternativeInch === undefined) {
    lines.push(
      `Op basis van de lichaamslengte is ${formatInch(size.primaryInch)} een logische maat.`,
    );
  } else if (size.basis === 'borderline') {
    lines.push(
      `De speler zit op de grens tussen twee maten: ${formatInch(size.primaryInch)} is het uitgangspunt, ${formatInch(size.alternativeInch)} kan ook passen. Pas bij twijfel beide in de hand.`,
    );
  } else if (size.basis === 'neighbour') {
    lines.push(
      `Op basis van de lichaamslengte is ${formatInch(size.primaryInch)} een logische maat. ${formatInch(size.alternativeInch)} kan ook passen: maattabellen van merken verschillen onderling.`,
    );
  } else {
    lines.push(
      `In deze lengtegroep komen twee maten voor: ${formatInch(size.primaryInch)} is het uitgangspunt, ${formatInch(size.alternativeInch)} kan ook passen.`,
    );
  }
  if (size.confidence === 'low') {
    lines.push(
      'De lengte is een schatting. Meet de speler na voordat je koopt.',
    );
  }
  if (size.differsFromCurrentInch !== undefined) {
    lines.push(
      `De huidige stick (${formatInch(size.differsFromCurrentInch)}) wijkt meer dan één maat af van dit advies. Controleer de lengte voordat je kiest.`,
    );
  }
  lines.push(GROWTH_WARNING);
  return lines;
}
