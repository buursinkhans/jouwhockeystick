// Month snapshots of the management KPIs (opdracht 05), added to the sealed sales file.
// Reads the sealed daily figures and the sealed sales file the same workflow just wrote, updates `snapshots`
// (src/kpi/snapshots.ts) and seals the sales file again with the same key. It calls no API. Without the key,
// or when a file cannot be opened, it changes nothing. The log names no value.
// Run with: npm run snapshots:update -- dagcijfers.json verkoop.json
import { readFileSync, writeFileSync } from 'node:fs';
import { seal, unseal, type Sealed } from '../src/marketing/seal';
import { safeError } from '../src/affiliate/safeError';
import { updateSnapshots, type Snapshot } from '../src/kpi/snapshots';
import { coverage, summarize, type Transaction } from '../src/affiliate/transactions';

type Part<T> = { ok: boolean; value?: T };
type Daily = { kpi?: { sessies?: Part<{ dagen: (string | number)[][] }>; google?: Part<{ dagen: [string, number, number][] }>; organisch?: Part<{ dagen: [string, number][] }> } };
type Sales = { affiliate?: { register: Transaction[]; netwerken: Record<string, 'status' | 'totalen' | 'fout' | 'geen'>; vanaf?: string }; snapshots?: Snapshot[] };

const why = (e: unknown) => safeError(e, 120);

function main() {
  const key = process.env.VERKOOP_SLEUTEL;
  const [daily, sales] = [process.argv[2], process.argv[3]];
  if (!key || !daily || !sales) {
    process.stderr.write('Snapshots: sleutel of bestanden ontbreken; niets gewijzigd.\n');
    return;
  }
  try {
    const cijfers = unseal((JSON.parse(readFileSync(daily, 'utf8')) as { versleuteld: Sealed }).versleuteld, key) as Daily;
    const verkoop = unseal(JSON.parse(readFileSync(sales, 'utf8')) as Sealed, key) as Sales;
    const sessies = cijfers.kpi?.sessies;
    const google = cijfers.kpi?.google;
    if (!sessies?.ok || !sessies.value || !google?.ok || !google.value || !verkoop.affiliate) {
      process.stderr.write('Snapshots: een bron ontbreekt of mislukte; snapshots niet bijgewerkt.\n');
      return;
    }
    const register = verkoop.affiliate.register;
    const today = new Date().toISOString().slice(0, 10);
    const volledig = coverage(verkoop.affiliate.netwerken, summarize(register, '2000-01-01', '2100-01-01')).winkels.zonder.length === 0;
    const snapshots = updateSnapshots(verkoop.snapshots ?? [], {
      dagen: sessies.value.dagen,
      google: google.value.dagen,
      organisch: cijfers.kpi?.organisch?.ok ? (cijfers.kpi.organisch.value?.dagen ?? null) : null,
      register,
      registerVolledig: volledig,
      registerVanaf: verkoop.affiliate.vanaf ?? null,
    }, today);
    writeFileSync(sales, `${JSON.stringify(seal({ ...verkoop, snapshots }, key))}\n`);
    process.stdout.write(`Snapshots bijgewerkt: ${snapshots.length} stuks.\n`);
  } catch (e) {
    process.stderr.write(`Snapshots mislukt: ${why(e)}\n`);
    process.exitCode = 2;
  }
}
main();
