import { ScrollStack } from '@/components/motion/scroll-stack';
import { useBanners, useCategories, useProducts } from '@/hooks/queries';
import { demoBanners } from '@/lib/demo-data';
import type { Banner } from '@/lib/types';
import { HeroPanel } from './hero-panel';
import { StoryPanel } from './story-panel';
import { CategoriesPanel } from './categories-panel';
import { ProductRail } from './product-rail';
import { ReviewsPanel } from './reviews-panel';
import { ContactPanel } from './contact-panel';

const FALLBACK_IMAGES = [
  '/images/editorial-hero.jpg',
  '/images/editorial-look.jpg',
  '/images/product-stilllife.jpg',
  '/images/ivory-blouse.jpg',
];

function withImage(banner: Banner, fallback: string): Banner {
  const url = banner.image_url?.trim();
  if (url) return banner;
  return { ...banner, image_url: fallback };
}

export default function HomePage() {
  const { data: banners = demoBanners } = useBanners();
  const { data: categories = [] } = useCategories();
  const { data: featured = [] } = useProducts({ featured: true, limit: 10 });

  const hero = withImage(
    banners.find((b) => b.placement === 'hero') ?? demoBanners[0],
    FALLBACK_IMAGES[0],
  );
  const stories = (banners.filter((b) => b.placement === 'story').length
    ? banners.filter((b) => b.placement === 'story')
    : demoBanners.filter((b) => b.placement === 'story')
  ).map((banner, i) => withImage(banner, FALLBACK_IMAGES[(i + 1) % FALLBACK_IMAGES.length]));

  return (
    <>
      <ScrollStack overlapNext>
        <HeroPanel banner={hero} />
        {stories.map((banner, i) => (
          <StoryPanel key={banner.id} banner={banner} index={i} total={stories.length} />
        ))}
        {categories.length > 0 && <CategoriesPanel categories={categories} />}
      </ScrollStack>

      <ProductRail products={featured} />

      <div className="relative z-20 -mt-[100svh]">
        <ScrollStack>
          <ReviewsPanel />
          <ContactPanel />
        </ScrollStack>
      </div>
    </>
  );
}
