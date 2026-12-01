import type { TrustFacts } from '@/catalog/trustFacts';
import { TrackedCompareLink } from '@/components/compare/TrackedCompareLink';

const DUTCH_DATE = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/**
 * Four counted facts in a row (two on a phone); every number comes from getTrustFacts. The number of
 * partner shops comes from src/lib/retailers.ts and the number of sticks that can be compared from the
 * same offers as "Waar te koop" (decision log 2026-12-01). The date of the last feed read stands under the row.
 */
export function ProofFacts({ facts }: { facts: TrustFacts }) {
  const items = [
    { value: String(facts.fieldSticks), label: 'veldsticks vergeleken' },
    // The hero counts field brands only ("540 veldsticks van 20 merken"); say which count this is.
    { value: String(facts.brands), label: 'merken, veld en zaal' },
    // The label links to /prijsvergelijker (2026-12-01): the number invites the question "hoe vergelijken jullie?".
    { value: String(facts.shops), label: 'partnerwinkels naast elkaar', compare: true },
    { value: String(facts.comparableSticks), label: 'sticks bij 2 of meer winkels te vergelijken' },
  ];
  const readOn = facts.pricesReadOn ? DUTCH_DATE.format(new Date(`${facts.pricesReadOn}T00:00:00Z`)).replace(/\.$/, '') : null;
  return (
    <>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-rand bg-rand sm:grid-cols-4">
        {items.map((item) => (
          <div key={item.label} className="flex flex-col-reverse justify-end bg-white px-4 py-4 sm:px-5">
            <dt className="mt-1 text-sm text-lijngrijs">
              {'compare' in item ? (
                <TrackedCompareLink placement="facts_bar" className="underline decoration-rand underline-offset-2 hover:text-veld">
                  {item.label}
                </TrackedCompareLink>
              ) : (
                item.label
              )}
            </dt>
            <dd className="font-heading text-2xl font-extrabold text-inkt tabular-nums sm:text-3xl">{item.value}</dd>
          </div>
        ))}
      </dl>
      {readOn && <p className="mt-2 text-xs text-lijngrijs">Prijzen wekelijks bijgewerkt, laatst {readOn}.</p>}
    </>
  );
}
