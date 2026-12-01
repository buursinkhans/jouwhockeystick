import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { odysseyAdvertiserId, odysseyDate, odysseyMoney, odysseySales } from './odyssey';
import { odysseyAdvertiser, odysseyGet, odysseyPerContentRaw } from './partnerApi';
import { formatSalesReport } from './sales';

// Made-up answers, after the documented fields of the Data API (read 2026-12-01).
const row = (conversions: number, returned = 0) => ({
  advertiser: 'Decathlon NL',
  total_sessions: 9,
  conversions,
  returned_transactions: returned,
  revenue: 123.45,
  gross_commission: 6.17,
  pending_commission: 6.17,
});

describe('odysseySales', () => {
  it('reads an empty answer as no sales', () => {
    expect(odysseySales({})).toEqual([]);
    expect(odysseySales([])).toEqual([]);
    expect(odysseySales(null)).toEqual([]);
    expect(odysseyMoney({})).toEqual({ kliks: null, orders: 0, omzet: null, commissie: null });
  });

  it('reads one sale per utm_content from the documented per-content answer, without amounts', () => {
    const body = { productpagina: row(1), stickwijzer: row(0) };
    expect(odysseySales(body)).toEqual([
      { reference: 'productpagina', clicks: 0, sales: 1 },
      { reference: 'stickwijzer', clicks: 0, sales: 0 },
    ]);
    const money = odysseyMoney(body);
    expect(money).toEqual({ kliks: null, orders: 1, omzet: null, commissie: null });
    expect(JSON.stringify(money)).not.toMatch(/123|6\.17/);
  });

  it('also reads the answer wrapped in data, and rows with a utm_content field', () => {
    expect(odysseySales({ data: { catalogus: row(2) } })).toEqual([{ reference: 'catalogus', clicks: 0, sales: 2 }]);
    expect(odysseySales([{ ...row(1), utm_content: 'vergelijk' }])).toEqual([{ reference: 'vergelijk', clicks: 0, sales: 1 }]);
  });

  it('subtracts returned transactions and never goes below zero', () => {
    expect(odysseySales({ productpagina: row(3, 1) })).toEqual([{ reference: 'productpagina', clicks: 0, sales: 2 }]);
    expect(odysseySales({ productpagina: row(1, 2) })).toEqual([{ reference: 'productpagina', clicks: 0, sales: 0 }]);
  });

  it('counts open and approved transactions, not rejected, cancelled, deleted or an unknown status', () => {
    const body = [
      { utm_content: 'productpagina', status: 'pending' },
      { utm_content: 'productpagina', status: 'Approved' },
      { utm_content: 'productpagina', status: 'open' },
      { utm_content: 'productpagina', status: 'rejected' },
      { utm_content: 'productpagina', status: 'cancelled' },
      { utm_content: 'productpagina', status: 'deleted' },
      { utm_content: 'stickwijzer', status: 'weird-status' },
    ];
    expect(odysseySales(body)).toEqual([
      { reference: 'productpagina', clicks: 0, sales: 3 },
      { reference: 'stickwijzer', clicks: 0, sales: 0 },
    ]);
    expect(odysseyMoney(body).orders).toBe(3);
  });
});

describe('odysseyAdvertiserId', () => {
  it('finds the advertiser by our contract id', () => {
    const body = [
      { id: 7, name: 'Other shop', website: 'https://other.nl', contract: { id: 99 } },
      { id: 41, name: 'Decathlon NL', website: 'https://www.decathlon.nl', contract: { id: 1318 } },
    ];
    expect(odysseyAdvertiserId(body, '1318', 'www.decathlon.nl', 'Decathlon NL')).toBe('41');
  });

  it('falls back on the website, then on the name', () => {
    expect(odysseyAdvertiserId({ data: [{ id: 41, website: 'decathlon.nl', contract: {} }] }, '1318', 'www.decathlon.nl', 'Decathlon NL')).toBe('41');
    expect(odysseyAdvertiserId([{ advertiser_id: 41, name: 'decathlon nl' }], '1318', 'www.decathlon.nl', 'Decathlon NL')).toBe('41');
  });

  it('returns null when nothing matches', () => {
    expect(odysseyAdvertiserId(null, '1318', 'www.decathlon.nl', 'Decathlon NL')).toBeNull();
    expect(odysseyAdvertiserId([{ id: 7, name: 'Other shop' }], '1318', 'www.decathlon.nl', 'Decathlon NL')).toBeNull();
  });
});

it('writes dates as dd-mm-yyyy', () => {
  expect(odysseyDate('2026-12-01')).toBe('01-12-2026');
});

describe('Odyssey calls', () => {
  const TOKEN = 'secret-odyssey-token-123';
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('sends the token only in the Authorization header and the dates in the query', async () => {
    vi.stubEnv('ODYSSEY_API_TOKEN', TOKEN);
    const fetch = vi.fn(async () => new Response(JSON.stringify({ productpagina: row(1) }), { status: 200 }));
    vi.stubGlobal('fetch', fetch);
    await odysseyPerContentRaw('41', { from: '2026-11-24', to: '2026-11-30' });
    const [url, init] = fetch.mock.calls[0] as unknown as [URL, RequestInit];
    expect(String(url)).toBe(
      'https://partnerships.odysseyattribution.co/data-api/publishers/2715/advertisers/41/per-content?from=24-11-2026&to=30-11-2026',
    );
    expect(String(url)).not.toContain(TOKEN);
    expect((init.headers as Record<string, string>).Authorization).toBe(`Bearer ${TOKEN}`);
  });

  it.each([401, 500])('names only the HTTP status on %i, never the token or the answer', async (status) => {
    vi.stubEnv('ODYSSEY_API_TOKEN', TOKEN);
    vi.stubGlobal('fetch', vi.fn(async () => new Response(`invalid token ${TOKEN}`, { status })));
    const error = (await odysseyGet('publishers/2715/contracts').catch((e: unknown) => e)) as Error;
    expect(error.message).toBe(`Odyssey gaf HTTP ${status}`);
    expect(error.message).not.toContain(TOKEN);
  });

  it('fails without the secret and without calling the API', async () => {
    vi.stubEnv('ODYSSEY_API_TOKEN', '');
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    await expect(odysseyGet('publishers/2715/contracts')).rejects.toThrow('sleutel ontbreekt in GitHub Secrets');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('names a network failure without details', async () => {
    vi.stubEnv('ODYSSEY_API_TOKEN', TOKEN);
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error(`connect failed with ${TOKEN}`); }));
    const error = (await odysseyGet('publishers/2715/contracts').catch((e: unknown) => e)) as Error;
    expect(error.message).toBe('Odyssey was niet bereikbaar');
  });

  it('says so when our contract is not in the contracts list', async () => {
    vi.stubEnv('ODYSSEY_API_TOKEN', TOKEN);
    vi.stubGlobal('fetch', vi.fn(async () => new Response('[]', { status: 200 })));
    await expect(odysseyAdvertiser()).rejects.toThrow('contract 1318 niet gevonden bij Odyssey');
  });
});

describe('formatSalesReport with Decathlon (decision log 2026-12-01)', () => {
  const base = {
    current: { from: '2026-11-23', to: '2026-11-29' },
    previous: { from: '2026-11-16', to: '2026-11-22' },
    bol: { current: { rows: [] }, previous: { rows: [] } },
    passa: { current: { rows: [] }, previous: { rows: [] } },
  };

  it('shows the sales per place as provisional, with the clicks in PostHog', () => {
    const report = formatSalesReport({
      ...base,
      decathlon: { current: { rows: [{ reference: 'productpagina', clicks: 0, sales: 1 }] }, previous: { rows: [] } },
    });
    expect(report).toContain('- **Decathlon:** kliks onbekend (zie PostHog), 1 verkopen (voorlopig) (nieuw).');
    expect(report).toContain('Decathlon kliks | Decathlon verkopen');
    expect(report).toMatch(/\| Stickpagina \(oude plek, tot 1 dec\) \| 0 \| 0 \| 0 \| 0 \| – \| 1 \|/);
  });

  it('lets only Decathlon fail, with the reason', () => {
    const report = formatSalesReport({
      ...base,
      decathlon: { current: { error: 'Odyssey gaf HTTP 401' }, previous: { error: 'Odyssey gaf HTTP 401' } },
    });
    expect(report).toContain('- **Decathlon:** kon niet worden opgehaald (Odyssey gaf HTTP 401).');
    expect(report).toContain('- **bol.com:** 0 kliks, 0 bestellingen.');
  });
});

describe('the token stays out of code and workflows', () => {
  it('is read from the secret in both sales workflows', () => {
    for (const file of ['.github/workflows/sales-report.yml', '.github/workflows/dagcijfers.yml']) {
      const workflow = readFileSync(file, 'utf8');
      expect(workflow).toContain('ODYSSEY_API_TOKEN: ${{ secrets.ODYSSEY_API_TOKEN }}');
      expect(workflow).not.toMatch(/echo .*ODYSSEY_API_TOKEN/);
    }
  });
});
