'use client';

import { useEffect, useState } from 'react';
import type { SizeAdvice } from '@/advice-engine/sizeAdvice';
import { trackEvent } from '@/lib/analytics/track';
import { renderSizeCard, sizeCardModel, SIZE_CARD_HEIGHT, SIZE_CARD_WIDTH } from './sizeCard';

/**
 * The shareable size card under the calculator's advice. The image is drawn in
 * the browser and goes nowhere on its own: the visitor shares or saves it. It
 * shows the height group and the size, never the typed height or a name. The
 * image is made as soon as the advice shows, so the share sheet opens straight
 * from the tap (iOS Safari needs that).
 */
export function SizeCardShare({ advice, heightCm, sourcePage }: { advice: SizeAdvice; heightCm: number; sourcePage: string }) {
  const model = sizeCardModel(advice, heightCm);
  // The card only depends on the sizes and the height group (all in `alt`), so typing within a group does not redraw it.
  const key = model.alt;
  const [rendered, setRendered] = useState<{ key: string; blob: Blob | null; url?: string } | null>(null);
  const [status, setStatus] = useState<{ key: string; text: string } | null>(null);

  useEffect(() => {
    const cardModel = sizeCardModel(advice, heightCm);
    let cancelled = false;
    let url: string | undefined;
    renderSizeCard(cardModel).then((blob) => {
      if (cancelled) return;
      url = blob ? URL.createObjectURL(blob) : undefined;
      setRendered({ key, blob, url });
    });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands for the advice and the height group
  }, [key]);

  // A result for an earlier card (the visitor moved to another height group) is not shown.
  const current = rendered?.key === key ? rendered : null;
  if (current && !current.blob) return null;
  const image = current?.blob && current.url ? { blob: current.blob, url: current.url } : null;
  const statusText = status?.key === key ? status.text : '';

  const track = (method: 'share' | 'download') =>
    trackEvent({ name: 'size_card_share', sourcePage, lengthInch: String(advice.primaryInch), method });

  function download() {
    if (!image) return;
    const link = document.createElement('a');
    link.href = image.url;
    link.download = model.fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    track('download');
    setStatus({ key, text: 'De maatkaart is opgeslagen op je toestel.' });
  }

  async function share() {
    if (!image) return;
    const file = new File([image.blob], model.fileName, { type: 'image/png' });
    if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: model.label, text: model.shareText });
        track('share');
      } catch (error) {
        // A closed share sheet is not an error; anything else falls back to saving the image.
        if (!(error instanceof DOMException && error.name === 'AbortError')) download();
      }
      return;
    }
    download();
  }

  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div className="mt-4 border-t border-rand pt-4" data-component="maatkaart">
      <p className="text-base font-semibold text-inkt">Deel de maat met je team</p>
      <p className="mt-1 text-sm text-inkt/80">
        Een afbeelding met de maat en de lengtegroep, klaar voor de teamapp. Er staat geen naam op en je lengte staat er niet op.
      </p>
      <div className="mt-3 flex flex-wrap items-start gap-4">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image.url}
            alt={model.alt}
            width={SIZE_CARD_WIDTH}
            height={SIZE_CARD_HEIGHT}
            className="h-auto w-40 rounded-lg border border-rand"
          />
        ) : (
          <div className="aspect-[4/5] w-40 rounded-lg bg-mist" aria-hidden="true" />
        )}
        <div className="flex flex-col items-start gap-2">
          <button type="button" onClick={share} disabled={!image} className="min-h-11 rounded-xl bg-veld px-5 text-base font-semibold text-white hover:bg-veld/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-veld disabled:opacity-60">
            {canShare ? 'Deel de maatkaart' : 'Bewaar de maatkaart'}
          </button>
          {canShare && (
            <button type="button" onClick={download} disabled={!image} className="min-h-11 font-semibold text-veld underline underline-offset-2">
              Bewaar als afbeelding
            </button>
          )}
          <p className="text-sm text-inkt/80" role="status">
            {statusText}
          </p>
        </div>
      </div>
    </div>
  );
}
