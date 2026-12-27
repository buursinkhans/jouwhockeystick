import Link from '@/components/ui/Link';
import { brandSlug, getIndexedShoeBrands, shoeBrandPath } from '@/catalog/shoes/brands';

/** From a stick brand to the shoes of the same brand; nothing when that shoe page is not indexed. */
export function ShoeBrandCrossLink({ brand, className }: { brand: string; className?: string }) {
  const shoes = getIndexedShoeBrands().find((b) => b.slug === brandSlug(brand));
  if (!shoes) return null;
  return (
    <p className={className}>
      <Link href={shoeBrandPath(shoes.brand)} className="font-semibold text-veld hover:underline">
        Bekijk ook de hockeyschoenen van {brand}
      </Link>
    </p>
  );
}
