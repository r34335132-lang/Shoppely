import { Link } from 'wouter';
import { motion, useTransform } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { usePanel } from '@/components/motion/scroll-stack';
import { SplitReveal } from '@/components/motion/reveal';
import type { Banner } from '@/lib/types';
import { cn } from '@/lib/utils';

const EASE = [0.16, 1, 0.3, 1] as const;

export function StoryPanel({ banner, index, total }: { banner: Banner; index: number; total: number }) {
  const { enter, exit } = usePanel();
  const imageScale = useTransform(enter, [0, 1], [1.35, 1]);
  const imageY = useTransform(exit, [0, 1], ['0%', '12%']);
  const counter = `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
  const fallback = index % 2 === 0 ? '/images/editorial-look.jpg' : '/images/product-stilllife.jpg';

  if (banner.theme === 'dark') {
    return (
      <section className="relative h-full w-full overflow-hidden bg-ink text-white">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${fallback})` }} aria-hidden />
        <motion.img
          src={banner.image_url || fallback}
          alt=""
          style={{ scale: imageScale, y: imageY }}
          className="absolute inset-x-0 -top-[15%] h-[115%] w-full object-cover object-[50%_12%]"
          onError={(e) => { e.currentTarget.src = fallback; }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/35 to-ink/10" />
        <div className="page-wrap relative flex h-full flex-col justify-end pb-16 sm:pb-20">
          <StoryText banner={banner} counter={counter} light />
        </div>
      </section>
    );
  }

  const reversed = index % 2 === 1;
  const pink = banner.theme === 'pink';

  return (
    <section className={cn('grain relative grid h-full w-full grid-rows-[1.15fr_1fr] overflow-hidden md:grid-cols-2 md:grid-rows-1', pink ? 'bg-blush-300' : 'bg-cream')}>
      <div className={cn('relative overflow-hidden', reversed && 'md:order-2')}>
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${fallback})` }} aria-hidden />
        <motion.img
          src={banner.image_url || fallback}
          alt=""
          style={{ scale: imageScale, y: imageY }}
          className="absolute inset-x-0 -top-[15%] h-[115%] w-full object-cover object-[50%_30%]"
          onError={(e) => { e.currentTarget.src = fallback; }}
        />
      </div>
      <div className="relative flex flex-col justify-center px-6 py-8 sm:px-12 lg:px-20">
        <StoryText banner={banner} counter={counter} />
        <motion.span
          className="display pointer-events-none absolute -bottom-6 right-4 select-none text-[28vw] leading-none text-white/40 md:text-[16vw]"
          initial={{ opacity: 0, x: 40 }}
          whileInView={{ opacity: 1, x: 0 }}
          transition={{ duration: 1, ease: EASE }}
          aria-hidden
        >
          {String(index + 1).padStart(2, '0')}
        </motion.span>
      </div>
    </section>
  );
}

function StoryText({ banner, counter, light }: { banner: Banner; counter: string; light?: boolean }) {
  return (
    <>
      <p className={cn('eyebrow', light ? 'text-blush-300' : 'text-ink/55')}>{counter} · {banner.eyebrow}</p>
      <SplitReveal text={banner.title} once={false} className={cn('display mt-4 max-w-[14ch] text-[clamp(2.6rem,6vw,5.5rem)]', light && 'text-white')} />
      {banner.subtitle && <p className={cn('mt-4 max-w-md text-base sm:text-lg', light ? 'text-white/75' : 'text-ink/65')}>{banner.subtitle}</p>}
      {banner.cta_link && (
        <Link href={banner.cta_link} className={cn('group mt-8 inline-flex w-fit items-center gap-2 text-sm font-bold uppercase tracking-[0.18em]', light ? 'text-white' : 'text-ink')}>
          {banner.cta_label ?? 'Explorar'}
          <span className={cn('grid h-9 w-9 place-items-center rounded-full transition group-hover:rotate-45', light ? 'bg-white/15' : 'bg-ink text-white')}>
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </Link>
      )}
    </>
  );
}
