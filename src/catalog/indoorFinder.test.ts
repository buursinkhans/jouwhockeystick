import { describe, expect, it } from 'vitest';
import { sizeAdviceFor, sizeOptions } from './indoorFinder';

// "Weet je je maat niet?" on /zaalsticks (2026-12-04).
describe('the length helper', () => {
  it('uses the length method of the stickwijzer and refuses heights outside it', () => {
    expect(sizeAdviceFor(94)).toBeNull();
    expect(sizeAdviceFor(211)).toBeNull();
    expect(sizeAdviceFor(130.5)).toBeNull();
    expect(sizeAdviceFor(130)?.primaryInch).toBe(30);
    expect(sizeAdviceFor(178)?.primaryInch).toBe(36.5);
  });

  it('marks a length the catalog has as available', () => {
    expect(sizeOptions(sizeAdviceFor(178)!, [36.5, 37.5])[0]).toEqual({ inch: 36.5, available: true });
  });

  it('offers one size shorter, never longer, when the advised length is missing', () => {
    expect(sizeOptions(sizeAdviceFor(130)!, [29, 31])[0]).toEqual({ inch: 30, available: false, shorter: 29 });
    expect(sizeOptions(sizeAdviceFor(130)!, [31])[0]).toEqual({ inch: 30, available: false });
  });
});
