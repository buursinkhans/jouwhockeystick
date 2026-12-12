import ZaalsticksView, { metadata as viewMetadata } from './ZaalsticksView';

/** Static and rebuilt daily; with filters the address goes to ./gefilterd (src/lib/filterRoutes.ts). */
export const revalidate = 86400;
export const metadata = viewMetadata;

export default function ZaalsticksPage() {
  return <ZaalsticksView searchParams={Promise.resolve({})} />;
}
