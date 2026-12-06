import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { KPI_REGISTRY } from './registry';

const eventsSource = readFileSync('src/lib/analytics/events.ts', 'utf8');

describe('KPI registry (opdracht 04)', () => {
  it('has unique ids and every required field filled in', () => {
    const ids = KPI_REGISTRY.map((k) => k.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const k of KPI_REGISTRY) {
      for (const field of ['name', 'numerator', 'denominator', 'calculation', 'trafficFilter', 'period', 'since', 'definitionVersion', 'limits'] as const) {
        expect(k[field].length, `${k.id}.${field}`).toBeGreaterThan(0);
      }
    }
  });

  it('names only events the site can send, except the built-in $pageview', () => {
    for (const k of KPI_REGISTRY) {
      for (const event of k.events) {
        if (event === '$pageview') continue;
        expect(eventsSource, `${k.id}: ${event}`).toContain(`name: '${event}'`);
      }
    }
  });

  it('gives every PostHog KPI a visitor filter or an explicit all-groups reading', () => {
    for (const k of KPI_REGISTRY.filter((x) => x.source === 'posthog')) {
      expect(k.trafficFilter, k.id).toMatch(/visitor|alle groepen/);
    }
  });

  it('keeps money out of PostHog and never mixes the three kinds', () => {
    for (const k of KPI_REGISTRY.filter((x) => x.area === 'affiliate' && x.id !== 'AFF-04')) {
      expect(k.source, k.id).toBe('affiliate-netwerken');
    }
    const own = KPI_REGISTRY.find((k) => k.id === 'AFF-04')!;
    expect(own.numerator).toContain('verkoopt niets');
    expect(KPI_REGISTRY.find((k) => k.id === 'AFF-03')!.limits).toContain('niet van ons');
  });

  it('keeps the shop measures from before their first day apart and says commercial intent is not a purchase', () => {
    const impressions = KPI_REGISTRY.find((k) => k.id === 'WIN-01')!;
    expect(impressions.since).toMatch(/livegang/);
    expect(KPI_REGISTRY.find((k) => k.id === 'CON-01')!.limits).toContain('geen aankoop');
  });

  it('marks a handful of management KPIs, not everything', () => {
    const management = KPI_REGISTRY.filter((k) => k.tier === 'management');
    expect(management.length).toBeGreaterThan(5);
    expect(management.length).toBeLessThan(KPI_REGISTRY.length);
  });

  it('keeps targets and amounts out of this public file', () => {
    expect(readFileSync('src/kpi/registry.ts', 'utf8')).not.toMatch(/€\s?\d|doelstelling/i);
  });
});
