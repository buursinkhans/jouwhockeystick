import ShoeBrandView, { generateMetadata as viewMetadata, generateStaticParams as viewParams } from './ShoeBrandView';

/** One static page per brand, rebuilt daily; with choices the address goes to ./gefilterd (src/lib/filterRoutes.ts). Any other brand is a 404. */
export const dynamicParams = false;
export const revalidate = 86400;
export const generateStaticParams = viewParams;
export const generateMetadata = viewMetadata;

export default function ShoeBrandPage({ params }: { params: Promise<{ merk: string }> }) {
  return <ShoeBrandView params={params} searchParams={Promise.resolve({})} />;
}
