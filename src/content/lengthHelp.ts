/** Texts of the height calculator, on the length table article and on /zaalsticks. */
export const LENGTH_HELP = {
  title: 'Welke sticklengte past bij jou?',
  heightLabel: 'Lichaamslengte',
  heightUnit: 'cm, zonder schoenen',
  help: 'We gebruiken dezelfde lengtetabel als de stickwijzer. Je lichaamslengte blijft in je browser.',
  noScript: 'De rekenhulp werkt met JavaScript. De lengtetabel geeft hetzelfde advies.',
  invalid: (min: number, max: number) => `Vul een hele lengte in tussen ${min} en ${max} cm.`,
  advice: 'Lengteadvies',
  noun: { veld: 'veldsticks', zaal: 'zaalsticks' },
  show: (count: number, noun: string, size: string) => `Bekijk ${count} ${noun} in ${size}`,
  none: (noun: string, size: string) => `In ${size} hebben we op dit moment geen ${noun}.`,
  shorter: (count: number, noun: string, size: string) => `Bekijk ${count} ${noun} één maat korter: ${size}`,
  shorterNote: 'Pas een kortere stick bij voorkeur eerst in de hand. Een langere stick raden we niet aan.',
  table: 'Bekijk de lengtetabel',
};
