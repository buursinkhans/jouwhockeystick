import { lengthCounts } from '@/catalog/lengthCounts';
import { STICK_LIST } from '@/catalog/productLinks';
import { LENGTH_HELP } from '@/content/lengthHelp';
import { LENGTH_TABLE_PATH } from '@/lib/site';
import { HeightAdvice } from './HeightAdvice';

/** The calculator below the length table: the same rules as the table, with a link to the sticks. */
export function LengthCalculator() {
  const now = new Date();
  const targets = (['veld', 'zaal'] as const).map((category) => ({
    category,
    path: STICK_LIST[category].path,
    anchor: STICK_LIST[category].anchor,
    counts: lengthCounts(STICK_LIST[category].products(now, { includeImported: true })),
  }));
  return (
    <div className="card mt-6 p-4 sm:p-5">
      <p className="mb-3 text-lg font-bold text-inkt">{LENGTH_HELP.title}</p>
      <HeightAdvice inputId="rekenhulp-lengte" sourcePage={LENGTH_TABLE_PATH} targets={targets} shareCard />
    </div>
  );
}
