/**
 * Fetching a planned run within its request budget. Separate from the script so it can be tested with a fake provider.
 * Every HTTP attempt (retries included) counts. A request only starts while at least one attempt is left, and gets at most
 * the attempts that are left, so the run can never use more than its budget.
 */
import type { KeywordConfig } from './config';
import { MAX_ATTEMPTS, type GroupSeries, type Related, type TrendsProvider } from './provider';
import type { Plan } from './state';

export type Fetched = { groepen: GroupSeries[]; gerelateerd: Related[]; pogingen: number; fouten: string[] };

export async function fetchPlanned(provider: TrendsProvider, config: KeywordConfig, plan: Extract<Plan, { doen: true }>): Promise<Fetched> {
  const settings = { regio: config.instellingen.regio, categorie: config.instellingen.categorie, taal: config.instellingen.taal, periode: config.instellingen.periode };
  const out: Fetched = { groepen: [], gerelateerd: [], pogingen: 0, fouten: [] };
  const left = () => plan.maxPogingen - out.pogingen;
  const fits = () => left() >= 1;
  for (const g of plan.groepen) {
    if (!fits()) break;
    const r = await provider.timeseries(g.id, g.termen, settings, Math.min(MAX_ATTEMPTS, left()));
    out.pogingen += r.pogingen;
    if (r.ok) out.groepen.push(r.value);
    else out.fouten.push(`Groep ${g.id}: ${r.reden}`);
    // A refused key or a full limit will not get better within this run.
    if (!r.ok && /sleutel|limiet/i.test(r.reden)) return out;
  }
  for (const term of plan.gerelateerd) {
    if (!fits()) break;
    const r = await provider.related(term, settings, Math.min(MAX_ATTEMPTS, left()));
    out.pogingen += r.pogingen;
    if (r.ok) out.gerelateerd.push(r.value);
    else out.fouten.push(`Gerelateerd bij een term: ${r.reden}`);
    if (!r.ok && /sleutel|limiet/i.test(r.reden)) return out;
  }
  return out;
}
