import { getAllProducts } from '@/catalog';
import { getCatalogStats } from '@/catalog/stats';
import { isIndoorSeason, type HomeIntroVariant } from '@/content/home';
import { Hero } from './Hero';
import { StickwijzerExplainer } from './StickwijzerExplainer';
import { MethodBand } from './MethodBand';
import { FeaturedProducts } from './FeaturedProducts';
import { SeasonBand } from './SeasonBand';
import { BuyingIntro } from './BuyingIntro';
import { InstagramFeed } from './InstagramFeed';
import { WhyUs } from './WhyUs';
import { QuickFind } from './QuickFind';
import { ProofStrip } from './ProofStrip';
import { ClosingCta } from './ClosingCta';

export function HomePage({ variant }: { variant: HomeIntroVariant }) {
  const products = getAllProducts();
  // The stickwijzer advises field sticks only, from the whole catalog
  // including the PassaHockey import: count exactly those.
  const adviceCount = getCatalogStats().fieldSticks;
  return (
    <>
      <Hero />
      {/*
        Under the hero (owner, 2026-11-18): the compact indoor block, which
        follows the season and the homepage variant. The Black Friday card
        (CampaignBand) left the homepage on 2026-11-30 (owner).
      */}
      {variant === 'season' && isIndoorSeason() && <SeasonBand />}
      <QuickFind />
      <ProofStrip />
      {variant === 'buying' && <BuyingIntro />}
      <StickwijzerExplainer productCount={adviceCount} />
      <MethodBand />
      <WhyUs />
      <FeaturedProducts products={products.slice(0, 3)} />
      <InstagramFeed />
      <ClosingCta />
    </>
  );
}
