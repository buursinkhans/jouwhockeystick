/**
 * The KPI register as a file for the Marketingstudio (opdracht 05). The studio is a separate page that cannot
 * import TypeScript, so `social/studio/kpi-registry.js` is generated from src/kpi/registry.ts and a test fails
 * when the two differ. One definition per KPI: the studio reads names, numerators, denominators, limits, the
 * definition version and the validation state from this file and keeps only its own calculations.
 */
import { KPI_REGISTRY, MEASUREMENT_MOMENTS, OVERVIEW_ROWS, QUERY_VALIDATION, STUDIO_GATE_ALIAS, STUDIO_KEYS, effectiveValidation } from './registry';
import { COMPARISON_DEFINITION_FROM } from './definitions';
import { FUNNELS, INTELLIGENCE_QUERIES } from './intelligence';
import { SHOP_QUERIES } from './shopQueries';

export function studioRegistry() {
  return {
    kpis: Object.fromEntries(KPI_REGISTRY.map((k) => [k.id, { ...k, validatie: effectiveValidation(k.id) }])),
    overzicht: OVERVIEW_ROWS,
    studioKeys: STUDIO_KEYS,
    gateAlias: STUDIO_GATE_ALIAS,
    meetmomenten: MEASUREMENT_MOMENTS,
    vergelijkDefinitieVanaf: COMPARISON_DEFINITION_FROM,
    queries: Object.fromEntries([
      ['GP', { titel: 'Groeikansen per landingspagina', vraag: 'Welke landingspagina krijgt een groeikans?', let_op: 'Google en PostHog alleen op pagina en periode samengevoegd.', validatie: QUERY_VALIDATION.GP }],
      ...FUNNELS.map((f) => [f.id, { titel: f.name, vraag: f.name, let_op: f.note, validatie: QUERY_VALIDATION[f.id] }]),
      ...SHOP_QUERIES.map((q) => [q.id, { titel: q.titel, vraag: q.titel, let_op: 'Alleen vanaf de eerste volle dag na de livegang van de vertoningen; klikken van daarvoor staan er niet in. Onder 100 vertoningen of 10 klikken is het indicatief; geen significantietoets.', validatie: QUERY_VALIDATION[q.id] }]),
      ...INTELLIGENCE_QUERIES.map((q) => [q.id, { titel: q.title, vraag: q.question, let_op: q.caveat, validatie: QUERY_VALIDATION[q.id] }]),
    ]),
  };
}

/** Every non-ASCII character as a backslash-u escape, so the file reads the same whatever charset the host serves it with. */
const NON_ASCII = new RegExp(`[${String.fromCharCode(0x80)}-${String.fromCharCode(0xffff)}]`, 'g');
const ascii = (json: string) => json.replace(NON_ASCII, (c) => `${String.fromCharCode(92)}u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);

export function studioRegistrySource(): string {
  return `/* Generated from src/kpi/registry.ts by scripts/build-studio-registry.ts. Do not edit by hand: a test fails when it differs. */\nwindow.JhsRegistry = ${ascii(JSON.stringify(studioRegistry(), null, 1))};\n`;
}
