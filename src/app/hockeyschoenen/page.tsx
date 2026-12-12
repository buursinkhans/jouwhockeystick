import HockeyschoenenView, { metadata as viewMetadata } from './HockeyschoenenView';

/** Static and rebuilt daily; with choices the address goes to ./gefilterd (src/lib/filterRoutes.ts). */
export const revalidate = 86400;
export const metadata = viewMetadata;

export default function HockeyschoenenPage() {
  return <HockeyschoenenView searchParams={Promise.resolve({})} />;
}
