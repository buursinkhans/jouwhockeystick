import SticksView, { generateMetadata as viewMetadata } from './SticksView';

/** Static and rebuilt daily; with filters the address goes to ./gefilterd (src/lib/filterRoutes.ts). */
export const revalidate = 86400;
export const generateMetadata = viewMetadata;

export default function SticksPage() {
  return <SticksView searchParams={Promise.resolve({})} />;
}
