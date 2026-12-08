import { describe, expect, it } from 'vitest';
import { POSTHOG_INIT_OPTIONS, withoutSharedAnswers } from './posthog';
import { cleanValue, withoutPrivateQuery } from './sensitiveUrls';

// Synthetic words only: no real search text is used or stored (decision log 2026-12-06).
const SITE = 'https://jouwhockeystick.nl';
const TERM = 'testwoord-xyz';

describe('search text and shared answers stay out of the statistics', () => {
  it('is the filter PostHog runs before sending', () => {
    expect(POSTHOG_INIT_OPTIONS.before_send).toBe(withoutSharedAnswers);
  });

  it('drops the whole query of the search page from every address, with or without a host', () => {
    expect(withoutPrivateQuery(`${SITE}/zoeken?q=${TERM}`)).toBe(`${SITE}/zoeken`);
    expect(withoutPrivateQuery(`/zoeken?q=${TERM}&pagina=2`)).toBe('/zoeken');
    expect(withoutPrivateQuery(`${SITE}/zoeken?q=${TERM}#resultaten`)).toBe(`${SITE}/zoeken#resultaten`);
    expect(withoutPrivateQuery(`${SITE}/zoeken?q=` + encodeURIComponent('grays db 8 & "x"'))).toBe(`${SITE}/zoeken`);
  });

  it('cleans $current_url, $referrer, $initial_*, session entry values and nested values', () => {
    const url = `${SITE}/zoeken?q=${TERM}`;
    const event = withoutSharedAnswers({
      event: '$pageview',
      properties: {
        $current_url: url,
        $referrer: url,
        $initial_current_url: url,
        $session_entry_url: url,
        $pathname: '/zoeken',
        nested: { list: [url, { deep: url }] },
        count: 3,
        flag: true,
      },
      $set_once: { $initial_referrer: url },
    });
    expect(JSON.stringify(event)).not.toContain(TERM);
    expect(event?.properties).toMatchObject({ $current_url: `${SITE}/zoeken`, $pathname: '/zoeken', count: 3, flag: true });
    expect((event as { $set_once: Record<string, string> }).$set_once.$initial_referrer).toBe(`${SITE}/zoeken`);
  });

  it('cleans a link inside an autocapture chain without eating what follows it', () => {
    const chain = `a.font-semibold:href="/zoeken?q=${TERM}"nth-child="1"nth-of-type="1";ul:attr__id="lijst"`;
    const out = withoutPrivateQuery(chain);
    expect(out).toBe(`a.font-semibold:href="/zoeken"nth-child="1"nth-of-type="1";ul:attr__id="lijst"`);
  });

  it('still removes the answers of a shared stick or shoe advice, also inside a chain', () => {
    expect(withoutPrivateQuery(`${SITE}/stickwijzer/advies?a=${TERM}`)).toBe(`${SITE}/stickwijzer/advies`);
    expect(withoutPrivateQuery(`${SITE}/hockeyschoenen/wijzer/advies?a=${TERM}`)).toBe(`${SITE}/hockeyschoenen/wijzer/advies`);
    expect(withoutPrivateQuery(`a:href="/stickwijzer/advies?a=${TERM}"nth-child="2"`)).toBe('a:href="/stickwijzer/advies"nth-child="2"');
  });

  it('strips a search-like parameter on another address and keeps the other parameters', () => {
    expect(withoutPrivateQuery(`${SITE}/sticks?q=${TERM}&lengte=36.5`)).toBe(`${SITE}/sticks?lengte=36.5`);
    expect(withoutPrivateQuery(`${SITE}/sticks?lengte=36.5&query=${TERM}`)).toBe(`${SITE}/sticks?lengte=36.5`);
    expect(withoutPrivateQuery(`${SITE}/sticks?search=${TERM}`)).toBe(`${SITE}/sticks`);
  });

  it('keeps every address the reports use: filters, campaign tags, other pages', () => {
    for (const url of [
      `${SITE}/sticks?lengte=36.5&carbon=tot-30&groep=junior#alle-veldsticks`,
      `${SITE}/hockeyschoenen?wie=junior&type=zaal`,
      `${SITE}/?utm_source=instagram&utm_medium=social&utm_campaign=zaal`,
      `${SITE}/stickwijzer?snel&voor=kind`,
      `${SITE}/interesse?source=algemeen`,
      'https://www.google.com/',
      `${SITE}/kennis/hockeystick-lengte-tabel`,
    ]) {
      expect(withoutPrivateQuery(url)).toBe(url);
    }
  });

  it('leaves numbers, booleans, null and strings without an address untouched', () => {
    const values = { a: 1, b: false, c: null, d: 'Grays DB 8 Composite?', e: undefined };
    expect(cleanValue(values)).toEqual(values);
    expect(withoutSharedAnswers(null)).toBeNull();
  });

  it('cleans a value however deep it sits, and drops what is nested absurdly deep or loops back', () => {
    const url = `${SITE}/zoeken?q=${TERM}`;
    let deep: unknown = { href: url };
    for (let level = 0; level < 12; level += 1) deep = { inner: [deep] };
    expect(JSON.stringify(cleanValue(deep))).not.toContain(TERM);
    expect(JSON.stringify(cleanValue(deep))).toContain(`${SITE}/zoeken`);
    let tooDeep: unknown = { href: url };
    for (let level = 0; level < 60; level += 1) tooDeep = { inner: tooDeep };
    expect(JSON.stringify(cleanValue(tooDeep))).not.toContain(TERM);
    const loop: Record<string, unknown> = { href: url };
    loop.self = loop;
    expect(JSON.stringify(cleanValue(loop))).not.toContain(TERM);
  });

  it('does not change the event it was given', () => {
    const event = { properties: { $current_url: `${SITE}/zoeken?q=${TERM}` } };
    withoutSharedAnswers(event);
    expect(event.properties.$current_url).toContain(TERM);
  });
});

// Regression 2026-12-08: the SDK hands before_send an event whose `timestamp` is a Date. Rebuilt as a plain
// object it became `{}`, PostHog answered every event with HTTP 400 and no visitor was counted.
describe('the event still reaches PostHog intact', () => {
  const at = new Date('2026-12-08T10:00:00.000Z');
  const event = { uuid: 'u1', event: '$pageview', properties: { $current_url: `${SITE}/zoeken?q=${TERM}` }, timestamp: at };

  it('keeps the timestamp a Date', () => {
    const cleaned = withoutSharedAnswers(event);
    expect(cleaned?.timestamp).toBeInstanceOf(Date);
    expect(cleaned?.timestamp).toBe(at);
  });

  it('serialises the timestamp as an ISO string, the way PostHog expects it', () => {
    const sent = JSON.parse(JSON.stringify(withoutSharedAnswers(event)));
    expect(sent.timestamp).toBe('2026-12-08T10:00:00.000Z');
    expect(sent.event).toBe('$pageview');
  });

  it('still removes the search text from the same event', () => {
    expect(JSON.stringify(withoutSharedAnswers(event))).not.toContain(TERM);
  });
});
