import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { controleer, uitsluiting, vervolledig, type Result } from './learning';

const result = (kanaal: string, over: Partial<Result> = {}): Result => ({ id: 'a', kanaal, datum: '2026-12-01', labels: {}, waarde: 0, meting: 'gemeten', ...over });

describe('reach 0 that Metricool does not report', () => {
  it('stays out for Facebook and TikTok, also when stored as measured', () => {
    for (const kanaal of ['fb', 'facebook', 'tiktok']) expect(uitsluiting(result(kanaal))).toBe('nul-niet-gemeld');
    expect(controleer([result('fb'), result('insta')]).uitgesloten['nul-niet-gemeld']).toBe(1);
  });

  it('keeps a measured zero elsewhere', () => {
    expect(uitsluiting(result('insta'))).toBeNull();
    expect(uitsluiting(result('fb', { waarde: 12 }))).toBeNull();
  });

  it('never overwrites a missing value with such a zero', () => {
    const old = result('tiktok', { waarde: null, meting: 'ontbreekt' });
    expect(vervolledig({ 'tiktok/a': old }, { 'tiktok/a': result('tiktok') })).toEqual({});
  });
});

describe('the owner\'s frames reach the routines', () => {
  it.each(['social-planner', 'onderzoeker', 'weekrapport'])('%s.md points at kaders.md', (name) => {
    expect(readFileSync(`docs/marketing/${name}.md`, 'utf8')).toContain('docs/marketing/kaders.md');
  });
});
