import { LENGTH_GUIDE, type SizeAdvice } from '@/advice-engine/sizeAdvice';
import { formatInch } from '@/content/stickwijzer/sizeCopy';
import { LENGTH_TABLE_PATH } from '@/lib/site';

/**
 * The shareable size card (decision log 2026-12-24). The card is drawn in the
 * browser from a size advice and names the height group of the length table
 * (for example 128 to 132 cm), never the height that was typed, and it has no
 * name. The module is free of catalog data: it runs in the browser bundle of
 * the calculator.
 */

export type SizeCardModel = {
  /** Small label above the size. */
  label: string;
  /** "30 inch". */
  size: string;
  /** "Ook mogelijk: 29 inch", or undefined when the table gives one size. */
  alternative?: string;
  /** The height group, from the length table: "Spelers van 128 tot en met 132 cm". */
  group: string;
  note: string;
  linkLabel: string;
  linkText: string;
  /** Text next to the image in a share sheet. */
  shareText: string;
  fileName: string;
  /** Description of the image for the page (alt text). */
  alt: string;
};

export const SIZE_CARD_WIDTH = 1080;
export const SIZE_CARD_HEIGHT = 1350;

const LINK = `jouwhockeystick.nl${LENGTH_TABLE_PATH}`;

/** The height group of the length table for a height in whole cm (the guide has no gaps between bands). */
export function heightGroupText(heightCm: number): string {
  const band = LENGTH_GUIDE.find((candidate) => heightCm <= candidate.maxCm) ?? LENGTH_GUIDE[LENGTH_GUIDE.length - 1]!;
  const first = LENGTH_GUIDE[0]!;
  const last = LENGTH_GUIDE[LENGTH_GUIDE.length - 1]!;
  if (band === last) return `Spelers vanaf ${band.minCm}\u00a0cm`;
  if (band === first) return `Spelers tot en met ${band.maxCm}\u00a0cm`;
  return `Spelers van ${band.minCm} tot en met ${band.maxCm}\u00a0cm`;
}

export function sizeCardModel(advice: SizeAdvice, heightCm: number): SizeCardModel {
  const size = formatInch(advice.primaryInch);
  const alternative = advice.alternativeInch === undefined ? undefined : `Ook mogelijk: ${formatInch(advice.alternativeInch)}`;
  const group = heightGroupText(heightCm);
  return {
    label: 'Hockeystick-maat',
    size,
    ...(alternative !== undefined && { alternative }),
    group,
    note: 'Maten verschillen per merk. Pas bij twijfel beide in de hand en koop niet extra groot op de groei.',
    linkLabel: 'Lengtetabel en rekenhulp',
    linkText: LINK,
    shareText: `Welke hockeystick past bij een speler? ${group.replace('Spelers', 'Bij spelers')}: ${size}. Lengtetabel en rekenhulp: https://${LINK}`,
    fileName: `hockeystick-maat-${String(advice.primaryInch).replace('.', '-')}-inch.png`,
    alt: [`Maatkaart: ${size}`, alternative, group].filter(Boolean).join('. '),
  };
}

const COLORS = { veld: '#1846a3', veldDonker: '#12378a', inkt: '#0d1b2e', bal: '#ff8a1f', wit: '#ffffff', zacht: '#c9d6f0' } as const;
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line === '' ? word : `${line} ${word}`;
    if (line !== '' && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

/** Draws the card on a canvas of SIZE_CARD_WIDTH by SIZE_CARD_HEIGHT. */
export function drawSizeCard(ctx: CanvasRenderingContext2D, model: SizeCardModel): void {
  const w = SIZE_CARD_WIDTH;
  const h = SIZE_CARD_HEIGHT;
  const pad = 90;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  ctx.fillStyle = COLORS.veld;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = COLORS.veldDonker;
  ctx.fillRect(0, h - 250, w, 250);
  ctx.fillStyle = COLORS.bal;
  ctx.fillRect(pad, 130, 120, 12);

  ctx.fillStyle = COLORS.zacht;
  ctx.font = `600 48px ${FONT}`;
  ctx.fillText(model.label, pad, 215);

  // The size is the one thing on the card that has to read at a glance.
  ctx.fillStyle = COLORS.wit;
  let fontSize = 220;
  ctx.font = `800 ${fontSize}px ${FONT}`;
  while (ctx.measureText(model.size).width > w - pad * 2 && fontSize > 80) {
    fontSize -= 10;
    ctx.font = `800 ${fontSize}px ${FONT}`;
  }
  ctx.fillText(model.size, pad, 470);

  let y = 560;
  if (model.alternative) {
    ctx.fillStyle = COLORS.bal;
    ctx.font = `700 56px ${FONT}`;
    ctx.fillText(model.alternative, pad, y);
    y += 100;
  }

  ctx.fillStyle = COLORS.wit;
  ctx.font = `600 54px ${FONT}`;
  for (const line of wrap(ctx, `${model.group}, zonder schoenen`, w - pad * 2)) {
    ctx.fillText(line, pad, y);
    y += 70;
  }

  y += 40;
  ctx.fillStyle = COLORS.zacht;
  ctx.font = `400 42px ${FONT}`;
  for (const line of wrap(ctx, model.note, w - pad * 2)) {
    ctx.fillText(line, pad, y);
    y += 58;
  }

  ctx.fillStyle = COLORS.zacht;
  ctx.font = `400 36px ${FONT}`;
  ctx.fillText(model.linkLabel, pad, h - 150);
  ctx.fillStyle = COLORS.wit;
  ctx.font = `700 38px ${FONT}`;
  let linkSize = 38;
  while (ctx.measureText(model.linkText).width > w - pad * 2 && linkSize > 24) {
    linkSize -= 2;
    ctx.font = `700 ${linkSize}px ${FONT}`;
  }
  ctx.fillText(model.linkText, pad, h - 90);
}

/** Renders the card to a PNG, or null when the browser cannot draw or encode it. */
export function renderSizeCard(model: SizeCardModel): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE_CARD_WIDTH;
  canvas.height = SIZE_CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.resolve(null);
  drawSizeCard(ctx, model);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
