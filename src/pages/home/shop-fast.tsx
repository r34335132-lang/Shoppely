import { Link } from 'wouter';
import { motion } from 'framer-motion';
import { Hand, Search, ShoppingBag, Sparkles } from 'lucide-react';
import type { Category } from '@/lib/types';

const STEPS = [
  { icon: Search, title: '1. Elige', text: 'Toca una categoría o busca lo que te gusta.' },
  { icon: Hand, title: '2. Llévalo', text: 'Agrega a tu bolsa con un toque. Sin complicaciones.' },
  { icon: ShoppingBag, title: '3. Paga', text: 'Transferencia, Mercado Pago o efectivo. Tú decides.' },
];

const LOOKS = [
  { slug: 'maquillaje', label: 'Maquillaje', hint: 'Labios, mejillas y glow', image: '/images/rose-lipstick.jpg', tone: 'from-berry-600/80' },
  { slug: 'skincare', label: 'Skincare', hint: 'Piel luminosa', image: '/images/vitamin-serum.jpg', tone: 'from-mint-500/70' },
  { slug: 'ropa', label: 'Ropa', hint: 'Looks del día', image: '/images/ivory-blouse.jpg', tone: 'from-ink/70' },
  { slug: 'accesorios', label: 'Accesorios', hint: 'El toque final', image: '/images/mini-bag.jpg', tone: 'from-blush-700/75' },
];

export function ShopFast({ categories }: { categories: Category[] }) {
  const looks = LOOKS.map((look) => {
    const match = categories.find((c) => c.slug === look.slug || c.name.toLowerCase().includes(look.label.toLowerCase()));
    return { ...look, href: `/tienda?categoria=${match?.slug ?? look.slug}`, image: match?.image_url || look.image };
  });

  return (
    <section className="relative z-20 bg-cream px-0 pb-6 pt-10">
      <div className="page-wrap">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow inline-flex items-center gap-2 text-blush-700">
              <Sparkles className="h-3.5 w-3.5" /> Compra fácil
            </p>
            <h2 className="display mt-2 max-w-xl text-[clamp(2.4rem,6vw,4.5rem)]">
              No sabes por dónde empezar? <em className="text-blush-600">Te guiamos</em>
            </h2>
          </div>
          <Link href="/tienda" className="btn-dark shrink-0 py-3.5 text-sm">
            Ver toda la tienda
          </Link>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ delay: i * 0.08, duration: 0.5 }}
              className="flex items-start gap-3 rounded-[24px] bg-white p-4 shadow-[0_16px_40px_-28px_rgba(31,21,25,0.35)]"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-blush-100 text-blush-700">
                <step.icon className="h-5 w-5" />
              </span>
              <div>
                <p className="font-bold">{step.title}</p>
                <p className="mt-0.5 text-sm text-ink/60">{step.text}</p>
              </div>
            </motion.div>
          ))}
        </div>

        <p className="mt-10 text-sm font-bold uppercase tracking-[0.18em] text-ink/45">Empieza por un look</p>
        <div className="no-scrollbar mt-3 flex gap-3 overflow-x-auto pb-2 sm:grid sm:grid-cols-4 sm:overflow-visible">
          {looks.map((look, i) => (
            <motion.div
              key={look.label}
              initial={{ opacity: 0, scale: 0.94 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06 }}
              className="w-[72vw] shrink-0 sm:w-auto"
            >
              <Link href={look.href} className="group relative block aspect-[4/5] overflow-hidden rounded-[28px]">
                <img src={look.image} alt="" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" onError={(e) => { e.currentTarget.src = '/images/product-stilllife.jpg'; }} />
                <div className={`absolute inset-0 bg-gradient-to-t ${look.tone} via-transparent to-transparent`} />
                <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                  <p className="display text-3xl">{look.label}</p>
                  <p className="mt-1 text-sm text-white/80">{look.hint}</p>
                  <span className="mt-4 inline-flex rounded-full bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-ink transition group-hover:bg-blush-300">
                    Comprar ahora
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
