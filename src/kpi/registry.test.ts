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

  it('keeps money out of PostHog and keeps the kinds of money apart (review of opdracht 04)', () => {
    for (const k of KPI_REGISTRY.filter((x) => x.area === 'affiliate' || x.area === 'financieel')) {
      expect(k.source, k.id).not.toBe('posthog');
    }
    const byId = (id: string) => KPI_REGISTRY.find((k) => k.id === id)!;
    expect(byId('FIN-01').limits).toContain('niet van ons');
    // No own product sales is not the same as no own turnover.
    expect(byId('FIN-02').numerator).toContain('geen eigen checkout');
    expect(byId('FIN-02').limits).toContain('niet dat er geen eigen omzet is');
    expect(byId('FIN-03').numerator).toContain('affiliatecommissie');
    expect(byId('FIN-03').numerator).toContain('andere inkomsten');
    expect(byId('FIN-05').numerator).toContain('min directe kosten');
    expect(byId('FIN-05').limits).toContain('Wordt niet getoond');
    expect(KPI_REGISTRY.some((k) => k.id === 'AFF-04')).toBe(false);
  });

  it('does not offer an operating result or costs as available while no source is linked', () => {
    for (const id of ['FIN-03', 'FIN-04', 'FIN-05']) {
      expect(KPI_REGISTRY.find((k) => k.id === id)!.availability).toBe('bron nog niet gekoppeld');
    }
  });

  it('reads approved sales and commission as not yet separable from open ones', () => {
    for (const id of ['AFF-01', 'AFF-02']) {
      const k = KPI_REGISTRY.find((x) => x.id === id)!;
      expect(k.availability, id).toBe('nieuwe data nodig');
      expect(k.numerator, id).toContain('goedgekeurd');
    }
    expect(KPI_REGISTRY.find((k) => k.id === 'AFF-01')!.limits).toContain('Decathlon');
    expect(KPI_REGISTRY.find((k) => k.id === 'AFF-05')!.limits).toContain('Nooit optellen');
  });

  it('keeps the shop measures from before their first day apart and says commercial intent is not a purchase', () => {
    const impressions = KPI_REGISTRY.find((k) => k.id === 'WIN-01')!;
    expect(impressions.since).toMatch(/livegang/);
    expect(KPI_REGISTRY.find((k) => k.id === 'CON-01')!.limits).toContain('geen aankoop');
  });

  it('has exactly the eight primary management KPIs of the owner (2026-12-06) and the rest as detail', () => {
    const management = KPI_REGISTRY.filter((k) => k.tier === 'management').map((k) => k.id).sort();
    expect(management).toEqual(['AFF-01', 'AFF-02', 'CON-01', 'GRO-01', 'SEO-01', 'SEO-02', 'SEO-06', 'WIN-02']);
    expect(KPI_REGISTRY.find((k) => k.id === 'SEO-02')!.name).toBe('Google-vertoningen');
    expect(KPI_REGISTRY.find((k) => k.id === 'SEO-06')!.name).toBe('Google-klikken');
    expect(KPI_REGISTRY.find((k) => k.id === 'GRO-01')!.name).toBe('Relevante sessies');
    expect(KPI_REGISTRY.find((k) => k.id === 'SEO-01')!.name).toBe('Organische sessies (zoekmachines)');
  });

  it('keeps targets and amounts out of this public file', () => {
    expect(readFileSync('src/kpi/registry.ts', 'utf8')).not.toMatch(/€\s?\d|doelstelling/i);
  });
});
