/**
 * One date notation on the whole site: dd-mm-yyyy (owner, 2026-12-03). Only what visitors read changes;
 * <time dateTime>, structured data, the sitemap and the catalog keep YYYY-MM-DD.
 */
export const nlDate = (isoDate: string): string => `${isoDate.slice(8, 10)}-${isoDate.slice(5, 7)}-${isoDate.slice(0, 4)}`;

const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
const ISO = /(?<![\w/=-])(\d{4})-(\d{2})-(\d{2})(?![\w/-])/g;
const WRITTEN = new RegExp(`(?<![\\w-])(\\d{1,2}) (${MONTHS.join('|')}) (\\d{4})(?!\\d)`, 'gi');

/**
 * Rewrites the full dates inside a stored text, such as a source label ("gelezen op 4 november 2026",
 * "Voorraad ... op 2026-10-28"), to dd-mm-yyyy. For display only; never use it on a URL.
 */
export function datesInText(text: string): string {
  return text
    .replace(ISO, '$3-$2-$1')
    .replace(WRITTEN, (_, day: string, month: string, year: string) => `${day.padStart(2, '0')}-${String(MONTHS.indexOf(month.toLowerCase()) + 1).padStart(2, '0')}-${year}`);
}
