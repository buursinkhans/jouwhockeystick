/**
 * The line under "Alle veldsticks (N)" / "Alle zaalsticks in onze catalogus"
 * on /sticks and /zaalsticks: the heading counts every stick, the list
 * starts with the hand-checked ones and the rest loads with the button
 * (decision log 2026-10-24).
 */
export function splitListNote(checked: number, imported: number): string {
  return `Hieronder staan de ${checked} sticks die we met de hand hebben gecontroleerd. De ${imported} sticks uit het aanbod van PassaHockey, Plutosport, HockeyCity, Daka, Decathlon en Jumbo Sports laad je met de knop onder de lijst.`;
}

/** The active filters above a filtered stick list. */
export const LIST_TEXT = {
  active: 'Actieve filters',
  remove: (label: string) => `Verwijder filter ${label}`,
  clear: 'Wis alle filters',
  lengthNote: 'De lengte gaat over de maten waarin een model bestaat. Of een winkel die maat nu op voorraad heeft, zie je op de pagina van de stick of bij de winkel.',
  carbonNote: (count: number) => `Bij ${count} sticks noemt geen merk of winkel een carbonpercentage. Die tellen niet mee in dit filter.`,
};
