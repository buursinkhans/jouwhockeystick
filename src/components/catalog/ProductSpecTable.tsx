import Link from '@/components/ui/Link';
import type { Product } from '@/catalog/types';
import { LENGTH_TABLE_PATH } from '@/lib/site';
import {
  BOW_LABELS,
  DISCIPLINE_LABELS,
  EXPERIENCE_LABELS,
  POSITION_LABELS,
  STOCK_LABELS,
} from '@/catalog/labels';
import { SourceBadge, type SourceMeta } from '@/components/ui/SourceBadge';
import { TermHelp } from '@/components/ui/TermHelp';
import type { ReactNode } from 'react';
import { BowMiniFigure } from './BowMiniFigure';
import { CarbonBar } from './CarbonBar';
import type { ShopLengths } from '@/catalog/offers/shopLengths';
import { nlDate } from '@/lib/dates';
import type { TermKey } from '@/content/terms';

export function ProductSpecTable({
  product,
  hasCurrentOffers = false,
  soldOut = false,
  shopLengths = null,
}: {
  product: Product;
  /** "Waar te koop" on the same page shows a current shop price and stock. */
  hasCurrentOffers?: boolean;
  /** Every shop on the page says it is out of stock. */
  soldOut?: boolean;
  /** Lengths a shop has in stock that the product data does not name. */
  shopLengths?: ShopLengths | null;
}) {
  const rows: Array<{ label: string; value: string; sourced: SourceMeta; lengthHelp?: boolean; note?: string; term?: TermKey; visual?: ReactNode }> = [
    {
      label: 'Ervaringsniveau',
      value: EXPERIENCE_LABELS[product.experienceLevel.value],
      sourced: product.experienceLevel,
      term: 'level',
    },
    {
      label: 'Vaak gebruikt op positie',
      value: product.recommendedPositions.value
        .map((p) => POSITION_LABELS[p] ?? p)
        .join(', '),
      sourced: product.recommendedPositions,
    },
  ];

  if (product.discipline) {
    rows.unshift({
      label: 'Soort stick',
      value: DISCIPLINE_LABELS[product.discipline.value],
      sourced: product.discipline,
    });
  }

  if (product.bowProfile) {
    rows.push({
      label: 'Bow-profiel',
      value: BOW_LABELS[product.bowProfile.value],
      sourced: product.bowProfile,
      term: 'bow',
      visual: <BowMiniFigure bow={product.bowProfile.value} label={BOW_LABELS[product.bowProfile.value]} />,
    });
  }

  if (product.carbonPercentage) {
    rows.push({
      label: 'Carbonpercentage',
      value: `${product.carbonPercentage.value}%`,
      sourced: product.carbonPercentage,
      term: 'carbon',
      visual: <CarbonBar percentage={product.carbonPercentage.value} />,
    });
  }

  if (product.weightGrams) {
    rows.push({
      label: 'Gewicht',
      value: `${product.weightGrams.value} gram`,
      sourced: product.weightGrams,
    });
  }

  rows.push({
    label: 'Beschikbare lengtes',
    value: [...product.lengthsInches.value, ...(shopLengths?.lengths ?? [])]
      .sort((a, b) => a - b)
      .map((l) => `${l}"`)
      .join(', '),
    sourced: product.lengthsInches,
    lengthHelp: true,
    // The badge below is the source of the other lengths; these come from the shop feeds.
    ...(shopLengths && {
      note: `${shopLengths.lengths.map((l) => `${l}"`).join(', ')} op voorraad volgens ${shopLengths.shops.join(' en ')}, gelezen op ${nlDate(shopLengths.readAt)}.`,
    }),
  });
  // With a current shop price, "Waar te koop" shows stock per shop and
  // length; the catalog's general status would only contradict it.
  // Sold out everywhere: the same, the older "Beschikbaar" would be wrong.
  if (!hasCurrentOffers && !soldOut) {
    rows.push({
      label: 'Voorraadstatus',
      value: STOCK_LABELS[product.stock.value],
      sourced: product.stock,
    });
  }

  return (
    <table className="w-full border-collapse text-left">
      <caption className="sr-only">Specificaties van {product.name}</caption>
      <tbody>
        {rows.map((row) => (
          <tr key={row.label} className="border-b border-rand">
            <th
              scope="row"
              className="w-1/3 py-3 pr-4 align-top text-sm font-semibold text-inkt/80"
            >
              {row.label}
            </th>
            <td className="py-3">
              <p>{row.value}</p>
              {row.visual}
              {row.note && <p className="mt-1 text-sm text-inkt/80">{row.note}</p>}
              {row.term && <TermHelp terms={[row.term]} />}
              {row.lengthHelp && (
                <p className="mt-1 text-sm text-inkt/80">
                  Welke lengte past bij jou? Bekijk de{' '}
                  <Link href={LENGTH_TABLE_PATH} className="font-semibold text-veld underline hover:no-underline">
                    hockeystick lengte tabel
                  </Link>
                  .
                </p>
              )}
              <SourceBadge sourced={row.sourced} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
