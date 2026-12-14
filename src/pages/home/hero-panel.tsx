import { useState } from 'react';
import { Link } from 'wouter';
import { motion, useTransform } from 'framer-motion';
import { ArrowRight, ArrowDown } from 'lucide-react';
import { usePanel } from '@/components/motion/scroll-stack';
import { Marquee } from '@/components/motion/reveal';
import { Sparkle } from '@/components/brand/logo';
import { useIntroDone } from '@/components/store/store-layout';
import type { Banner } from '@/lib/types';

const EASE = [0.16, 1, 0.3, 1] as const;
const HERO_FALLBACK = '/images/shoppely-hero.jpg';
const HERO_ALT = '/images/editorial-hero.jpg';

export function HeroPanel({ banner }: { banner: Banner }) {
  const ready = useIntroDone();
  const { exit } = usePanel();
  const imageY = useTransform(exit, [0, 1], ['0%', '18%']);
  const textY = useTransform(exit, [0, 1], [0, -160]);
  const textOpacity = useTransform(exit, [0, 0.7], [1, 0]);
  const [src, setSrc] = useState(() => {
    const url = banner.image_url?.trim();
    if (!url || url.startsWith('blob:') || url.includes('undefined')) return HERO_FALLBACK;
    return url;
  });

  const eyebrow = banner.eyebrow?.trim() || 'Nueva temporada';
  const title = banner.title?.trim() || 'Tu estilo, tu brillo';
  const subtitle = banner.subtitle?.trim() || 'Ropa, maquillaje y accesorios elegidos con amor para ti.';
  const words = title.split(/\s+/).filter(Boolean);

  return (
    <section className="relative h-full w-full overflow-hidden bg-[#f3e6e4]">
      {/* Capa base siempre visible: aunque falle el banner de la DB, hay foto. */}
      <div
        className="absolute inset-0 bg-cover bg-[position:62%_40%]"
        style={{ backgroundImage: `url(${HERO_FALLBACK})` }}
        aria-hidden
      />

      <motion.div style={{ y: imageY }} className="absolute inset-x-0 -top-[20%] h-[120%]">
        <motion.img
          src={src}
          alt=""
          className="h-full w-full object-cover object-[62%_40%]"
          initial={{ scale: 1.28, opacity: 0 }}
          animate={ready ? { scale: 1, opacity: 1 } : undefined}
          transition={{ duration: 2.2, ease: EASE }}
          onError={() => setSrc((current) => (current === HERO_FALLBACK ? HERO_ALT : HERO_FALLBACK))}
        />
      </motion.div>

      <div className="absolute inset-0 bg-gradient-to-t from-cream via-cream/45 to-cream/10 sm:bg-gradient-to-r sm:from-cream/95 sm:via-cream/55 sm:to-transparent" />
      <div className="absolute inset-y-0 left-0 hidden w-[42%] bg-gradient-to-r from-cream/80 to-transparent sm:block" />

      <motion.div style={{ y: textY, opacity: textOpacity }} className="page-wrap relative z-10 flex h-full flex-col justify-end pb-28 sm:justify-center sm:pb-0">
        <motion.p
          className="font-brand text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
          initial={{ opacity: 0, y: 18 }}
          animate={ready ? { opacity: 1, y: 0 } : undefined}
          transition={{ delay: 0.2, duration: 0.8, ease: EASE }}
        >
          Shoppely<span className="text-blush-500">+</span>
        </motion.p>

        <motion.span
          className="eyebrow mt-4 inline-flex w-fit items-center gap-2 rounded-full bg-white/85 px-4 py-2 text-ink shadow-sm backdrop-blur"
          initial={{ opacity: 0, y: 20 }}
          animate={ready ? { opacity: 1, y: 0 } : undefined}
          transition={{ delay: 0.35, duration: 0.8, ease: EASE }}
        >
          <span className="h-2 w-2 animate-pulse rounded-full bg-blush-500" /> {eyebrow}
        </motion.span>

        <motion.h1
          className="display mt-5 max-w-[12ch] text-[clamp(3.4rem,10vw,9rem)] text-ink"
          initial="hidden"
          animate={ready ? 'show' : 'hidden'}
          transition={{ staggerChildren: 0.09, delayChildren: 0.45 }}
          aria-label={title}
        >
          {words.map((word, i) => (
            <span key={`${word}-${i}`} className="mr-[0.18em] inline-block overflow-hidden pb-[0.08em] align-bottom" aria-hidden="true">
              <motion.span
                className={i === words.length - 1 ? 'inline-block italic text-blush-600' : 'inline-block'}
                variants={{ hidden: { y: '115%', rotate: 8 }, show: { y: '0%', rotate: 0, transition: { duration: 1.05, ease: EASE } } }}
              >
                {word}
              </motion.span>
            </span>
          ))}
        </motion.h1>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={ready ? { opacity: 1, y: 0 } : undefined}
          transition={{ delay: 0.95, duration: 0.9, ease: EASE }}
        >
          <p className="mt-5 max-w-md text-base text-ink/70 sm:text-lg">{subtitle}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={banner.cta_link ?? '/tienda'} className="btn-dark group py-4 pl-7 pr-5 text-base shadow-[0_18px_40px_-18px_rgba(31,21,25,0.55)]">
              {banner.cta_label ?? 'Empieza a comprar'}
              <span className="grid h-7 w-7 place-items-center rounded-full bg-white/15 transition group-hover:translate-x-1">
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
            <Link href="/tienda?categoria=maquillaje" className="btn-pink py-4 text-base shadow-sm">Ver maquillaje</Link>
            <Link href="/tienda?orden=new" className="btn-light py-4 text-base shadow-sm">Lo nuevo</Link>
          </div>
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-ink/45">3 pasos · elige · lleva · paga</p>
        </motion.div>
      </motion.div>

      <Sparkle className="absolute right-[12%] top-[18%] h-10 w-10 animate-float text-blush-400" />
      <Sparkle className="absolute right-[30%] top-[30%] hidden h-5 w-5 animate-twinkle text-blush-300 sm:block" />
      <Sparkle className="absolute bottom-[30%] right-[8%] h-7 w-7 animate-twinkle text-blush-400" style={{ animationDelay: '0.8s' }} />

      <motion.div
        className="absolute bottom-20 right-24 hidden flex-col items-center gap-2 text-[10px] font-bold uppercase tracking-[0.3em] text-ink/60 sm:flex"
        initial={{ opacity: 0 }}
        animate={ready ? { opacity: 1 } : undefined}
        transition={{ delay: 1.6 }}
      >
        <span className="[writing-mode:vertical-rl]">Desliza</span>
        <motion.span animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 1.6 }}>
          <ArrowDown className="h-4 w-4" />
        </motion.span>
      </motion.div>

      <div className="absolute inset-x-0 bottom-0 bg-ink py-3 text-sm font-semibold uppercase tracking-[0.25em] text-blush-300">
        <Marquee items={['Ropa', 'Maquillaje', 'Skincare', 'Accesorios', 'Envíos a todo el país', 'Paga como quieras']} />
      </div>
    </section>
  );
}
