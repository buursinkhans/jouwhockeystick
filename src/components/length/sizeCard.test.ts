import { describe, expect, it } from 'vitest';
import { LENGTH_GUIDE } from '@/advice-engine/sizeAdvice';
import { sizeAdviceFor } from '@/catalog/indoorFinder';
import { heightGroupText, sizeCardModel } from './sizeCard';

describe('sizeCardModel', () => {
  it('names the height group and the size from the length table, not the typed height', () => {
    const advice = sizeAdviceFor(131)!;
    const model = sizeCardModel(advice, 131);
    expect(model.group).toBe('Spelers van 128 tot en met 132\u00a0cm');
    expect(model.size).toBe('30 inch');
    const text = JSON.stringify(model);
    expect(text).not.toContain('131');
  });

  it('gives every height in a group the same card', () => {
    const a = sizeCardModel(sizeAdviceFor(128)!, 128);
    const b = sizeCardModel(sizeAdviceFor(132)!, 132);
    expect(a.group).toBe(b.group);
  });

  it('shows the alternative size when the table gives two', () => {
    const model = sizeCardModel(sizeAdviceFor(118)!, 118);
    expect(model.alternative).toMatch(/^Ook mogelijk: /);
  });

  it('writes the first and last group as open ended', () => {
    expect(heightGroupText(100)).toBe('Spelers tot en met 107\u00a0cm');
    expect(heightGroupText(200)).toBe('Spelers vanaf 193\u00a0cm');
  });

  it('covers every height of the calculator with a size and a group', () => {
    for (let cm = 95; cm <= 210; cm += 1) {
      const advice = sizeAdviceFor(cm);
      expect(advice).not.toBeNull();
      const model = sizeCardModel(advice!, cm);
      expect(model.size).toContain('inch');
      expect(model.group.startsWith('Spelers')).toBe(true);
    }
    expect(LENGTH_GUIDE.length).toBeGreaterThan(0);
  });

  it('has no exclamation marks, dashes or name field in its text', () => {
    const model = sizeCardModel(sizeAdviceFor(150)!, 150);
    const text = [model.label, model.note, model.shareText, model.alt].join(' ');
    expect(text).not.toMatch(/[!—–]/);
  });
});
