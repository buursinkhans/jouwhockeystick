import { describe, expect, it } from 'vitest';
import { datesInText, nlDate } from './dates';

describe('dates on the site are written dd-mm-yyyy (decision log 2026-12-03)', () => {
  it('formats an ISO date', () => {
    expect(nlDate('2026-11-04')).toBe('04-11-2026');
    expect(nlDate('2026-12-03T08:00:00Z')).toBe('03-12-2026');
  });

  it('rewrites ISO and written dates inside a source label', () => {
    expect(datesInText('Voorraad volgens de feed op 2026-10-28.')).toBe('Voorraad volgens de feed op 28-10-2026.');
    expect(datesInText('Gelezen op 4 november 2026 (en 2026-10-19).')).toBe('Gelezen op 04-11-2026 (en 19-10-2026).');
  });

  it('leaves web addresses, month names without a day and other numbers alone', () => {
    const text = 'https://example.com/a/2026-10-28/x?d=2026-10-28 sinds november 2026, artikel 2026-1028';
    expect(datesInText(text)).toBe(text);
  });
});
