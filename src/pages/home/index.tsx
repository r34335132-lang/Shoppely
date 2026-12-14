import { ScrollStack } from '@/components/motion/scroll-stack';
import { useBanners, useCategories, useProducts } from '@/hooks/queries';
import { demoBanners } from '@/lib/demo-data';
import type { Banner } from '@/lib/types';
import { HeroPanel } from './hero-panel';
import { StoryPanel } from './story-panel';
import { CategoriesPanel } from './categories-panel';
import { ShopFast } from './shop-fast';
import { ViralFeed } from './viral-feed';
import { ProductRail } from './product-rail';
import { ReviewsPanel } from './reviews-panel';
import { ContactPanel } from './contact-panel';

const LOCAL_FALLBACKS = [
  '/images/shoppely-hero.jpg',
  '/images/editorial-look.jpg',
  '/images/product-stilllife.jpg',
  '/images/ivory-blouse.jpg',
];

function resolveBanner(banner: Banner, fallback: string, demo: Banner): Banner {
  const url = banner.image_url?.trim() ?? '';
  const broken = !url || url === 'null' || url === 'undefined' || url.includes('/undefined');
  return {
    ...demo,
    ...banner,
    eyebrow: banner.eyebrow?.trim() || demo.eyebrow,
    title: banner.title?.trim() || demo.title,
    subtitle: banner.subtitle?.trim() || demo.subtitle,
    image_url: broken ? fallback : url,
    cta_label: banner.cta_label?.trim() || demo.cta_label,
    cta_link: banner.cta_link?.trim() || demo.cta_link,
  };
}

export default function HomePage() {
  const { data: banners = demoBanners } = useBanners();
  const { data: categories = [] } = useCategories();
  const { data: featured = [] } = useProducts({ featured: true, limit: 10 });
  const { data: trending = [] } = useProducts({ sort: 'rating', limit: 8 });

  const heroDemo = demoBanners[0];
  const hero = resolveBanner(
    banners.find((b) => b.placement === 'hero') ?? heroDemo,
    LOCAL_FALLBACKS[0],
    heroDemo,
  );

  const storySource = banners.some((b) => b.placement === 'story')
    ? banners.filter((b) => b.placement === 'story')
    : demoBanners.filter((b) => b.placement === 'story');
  const storyDemos = demoBanners.filter((b) => b.placement === 'story');
  const stories = storySource.map((banner, i) =>
    resolveBanner(banner, LOCAL_FALLBACKS[(i + 1) % LOCAL_FALLBACKS.length], storyDemos[i % storyDemos.length] ?? heroDemo),
  );

  const feedProducts = (trending.length ? trending : featured).slice(0, 8);

  return (
    <>
      <ScrollStack overlapNext>
        <HeroPanel banner={hero} />
        {stories.map((banner, i) => (
          <StoryPanel key={banner.id} banner={banner} index={i} total={stories.length} />
        ))}
        {categories.length > 0 && <CategoriesPanel categories={categories} />}
      </ScrollStack>

      <div className="relative z-20 -mt-[100svh] bg-cream">
        <ShopFast categories={categories} />
        <ViralFeed products={feedProducts} />
      </div>

      <ProductRail products={featured} overlap={false} />

      <div className="relative z-20 -mt-[100svh]">
        <ScrollStack>
          <ReviewsPanel />
          <ContactPanel />
        </ScrollStack>
      </div>
    </>
  );
}
