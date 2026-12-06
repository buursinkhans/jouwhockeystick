/**
 * When is a shop button an impression? (decision log 2026-12-06, opdracht 03)
 *
 * One definition for every shop button on the site: at least half of the button is inside the viewport
 * for at least half a second, while the page is in the foreground. Four things are kept apart:
 *   - the shop is available (it is in the catalog and in the offers of a product),
 *   - it is in an offer block (counted by `offerCount` on the click and `offer_block_view`),
 *   - its button is on screen (this file; one `retailer_impression`),
 *   - it is clicked (`retailer_click`).
 * A button that is not rendered (a folded row) or not laid out (a closed `<details>`, `display: none`)
 * is never half inside the viewport, so it never counts until the visitor opens it.
 *
 * One IntersectionObserver serves all buttons. Nothing is stored: the dedupe set lives in module memory
 * and is emptied when the visitor leaves the page, so there is no visitor id, cookie or storage.
 *
 * What counts as the same impression, within one pageview: the same shop, product, place, position and
 * amount shown (`impressionKey`). Scrolling away and back, a re-render, React StrictMode, switching tabs
 * and a remount of the same component do not repeat it. A different key is a different thing seen: after
 * a size choice the amount or the position of a shop changes, and that is registered once more.
 */

/** At least this part of the button must be inside the viewport. */
export const VISIBLE_RATIO = 0.5;
/** ... for at least this long (milliseconds), with the document visible. */
export const VISIBLE_MS = 500;

export type ImpressionTrigger = 'visible' | 'click';
export type ImpressionEmit = (trigger: ImpressionTrigger) => void;

type Watched = {
  scope: string;
  key: string;
  emit: ImpressionEmit;
  /** Half of the button is inside the viewport right now. */
  inView: boolean;
  timer: ReturnType<typeof setTimeout> | null;
};

const watched = new Map<Element, Watched>();
const seen = new Set<string>();
let observer: IntersectionObserver | null = null;
let visibilityListening = false;
let currentScope: string | null = null;
let clearScheduled = false;

const seenKey = (scope: string, key: string) => `${scope}\u0000${key}`;

function documentVisible(): boolean {
  return typeof document === 'undefined' || document.visibilityState === 'visible';
}

/** Registers the impression once per pageview; false when it was registered before. */
function register(entry: Pick<Watched, 'scope' | 'key' | 'emit'>, trigger: ImpressionTrigger): boolean {
  const id = seenKey(entry.scope, entry.key);
  if (seen.has(id)) return false;
  seen.add(id);
  entry.emit(trigger);
  return true;
}

function stopTimer(entry: Watched): void {
  if (entry.timer !== null) {
    clearTimeout(entry.timer);
    entry.timer = null;
  }
}

/** Starts or stops the half-second timer from what is true now: in view, and the page in the foreground. */
function evaluate(entry: Watched): void {
  if (entry.inView && documentVisible()) {
    if (entry.timer === null) {
      entry.timer = setTimeout(() => {
        entry.timer = null;
        register(entry, 'visible');
      }, VISIBLE_MS);
    }
  } else {
    stopTimer(entry);
  }
}

function onIntersect(entries: IntersectionObserverEntry[]): void {
  for (const change of entries) {
    const entry = watched.get(change.target);
    if (!entry) continue;
    entry.inView = change.isIntersecting && change.intersectionRatio >= VISIBLE_RATIO;
    evaluate(entry);
  }
}

function onVisibilityChange(): void {
  for (const entry of watched.values()) evaluate(entry);
}

/**
 * Starts watching a shop button. `scope` is the page (its path) and `key` what the button shows. Returns
 * the function that stops watching, for the effect's cleanup. Without IntersectionObserver nothing is
 * watched; a click still registers its impression (`impressionOnClick`).
 */
export function watchImpression(element: Element, scope: string, key: string, emit: ImpressionEmit): () => void {
  if (typeof IntersectionObserver === 'undefined') return () => {};

  // A new page: what was seen on the previous one is forgotten.
  if (currentScope !== null && currentScope !== scope) seen.clear();
  currentScope = scope;

  observer ??= new IntersectionObserver(onIntersect, { threshold: [VISIBLE_RATIO] });
  if (!visibilityListening) {
    document.addEventListener('visibilitychange', onVisibilityChange);
    visibilityListening = true;
  }

  const entry: Watched = { scope, key, emit, inView: false, timer: null };
  watched.set(element, entry);
  observer.observe(element);

  return () => {
    stopTimer(entry);
    if (watched.get(element) === entry) watched.delete(element);
    observer?.unobserve(element);
    // Nothing watched any more and nothing new within the same tick: the visitor left the page, so a
    // later visit to it is a new pageview. A re-render or StrictMode remount adds its watch in the same tick.
    if (watched.size === 0 && !clearScheduled) {
      clearScheduled = true;
      setTimeout(() => {
        clearScheduled = false;
        if (watched.size === 0) {
          seen.clear();
          currentScope = null;
        }
      }, 0);
    }
  };
}

/**
 * The visitor clicked the button. A click is only possible on a button that is on screen, so when the
 * half second has not passed yet, the impression is registered now, just before the click: no click
 * without its impression, and never twice.
 */
export function impressionOnClick(scope: string, key: string, emit: ImpressionEmit): void {
  register({ scope, key, emit }, 'click');
}

/** Tests only. */
export function resetImpressions(): void {
  for (const entry of watched.values()) stopTimer(entry);
  watched.clear();
  seen.clear();
  observer?.disconnect();
  observer = null;
  if (visibilityListening && typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibilityChange);
  visibilityListening = false;
  currentScope = null;
  clearScheduled = false;
}
