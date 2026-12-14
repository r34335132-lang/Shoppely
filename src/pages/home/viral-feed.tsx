import { Link } from 'wouter';
import { motion } from 'framer-motion';
import { Flame, Plus, Star } from 'lucide-react';
import { toast } from 'sonner';
import type { Product } from '@/lib/types';
import { compareAtPrice, totalStock, unitPrice } from '@/lib/format';
import { useCurrency } from '@/providers/currency';
import { useCart } from '@/providers/cart';
import { cn } from '@/lib/utils';

/** Feed estilo TikTok Shop: foto grande, precio claro y botón de llevar siempre a la vista. */
export function ViralFeed({ products }: { products: Product[] }) {
  const list = products.slice(0, 8);
  if (!list.length) return null;

  return (
    <section className="relative z-20 bg-ink py-14 text-white">
      <div className="page-wrap">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow inline-flex items-center gap-2 text-blush-300">
              <Flame className="h-3.5 w-3.5" /> En tendencia
            </p>
            <h2 className="display mt-2 text-[clamp(2.4rem,6vw,4.8rem)]">
              Lo que más se está <em className="text-blush-300">llevando</em>
            </h2>
            <p className="mt-3 max-w-md text-white/60">Desliza, enamórate y llévalo en un toque. Así de fácil.</p>
          </div>
          <Link href="/tienda?orden=new" className="btn-pink shrink-0">Ver lo nuevo</Link>
        </div>

        <div className="no-scrollbar mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-4">
          {list.map((product, i) => (
            <ViralCard key={product.id} product={product} priority={i < 2} />
          ))}
        </div>
      </div>
    </section>
  );
}

function ViralCard({ product, priority }: { product: Product; priority?: boolean }) {
  const { currency, rate, format } = useCurrency();
  const { add, open } = useCart();
  const price = unitPrice(product, null, currency, rate);
  const compare = compareAtPrice(product, currency, rate);
  const discount = compare && compare > price ? Math.round((1 - price / compare) * 100) : 0;
  const stock = totalStock(product);
  const single = product.variants.length === 1 ? product.variants[0] : null;
  const image = product.images[0] ?? '/images/product-stilllife.jpg';

  const carry = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!single || stock === 0) return;
    add(product, single);
    toast.success('¡Listo! Ya está en tu bolsa', { action: { label: 'Ver bolsa', onClick: open } });
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      className="w-[78vw] shrink-0 snap-center sm:w-auto"
    >
      <Link href={`/producto/${product.slug}`} className="group block overflow-hidden rounded-[28px] bg-white text-ink">
        <div className="relative aspect-[3/4] overflow-hidden bg-blush-100">
          <img
            src={image}
            alt={product.name}
            loading={priority ? 'eager' : 'lazy'}
            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
            onError={(e) => { e.currentTarget.src = '/images/product-stilllife.jpg'; }}
          />
          <div className="absolute left-3 top-3 flex flex-col gap-1.5">
            {product.is_new && <span className="rounded-full bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-wider">Nuevo</span>}
            {discount > 0 && <span className="rounded-full bg-berry-500 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">-{discount}%</span>}
          </div>
          {product.rating_count > 0 && (
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-ink/75 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur">
              <Star className="h-3 w-3 fill-blush-300 text-blush-300" /> {product.rating_avg.toFixed(1)}
            </span>
          )}
        </div>

        <div className="space-y-3 p-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink/40">{product.category?.name ?? product.brand}</p>
            <h3 className="mt-1 line-clamp-2 text-[15px] font-semibold leading-snug">{product.name}</h3>
          </div>
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="text-lg font-bold tabular">{format(price)}</p>
              {discount > 0 && <p className="text-xs text-ink/40 line-through tabular">{format(compare)}</p>}
            </div>
            {stock > 0 ? (
              single ? (
                <button
                  type="button"
                  onClick={carry}
                  className={cn('inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-blush-600')}
                >
                  <Plus className="h-4 w-4" /> Llevar
                </button>
              ) : (
                <span className="rounded-full bg-blush-100 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-blush-700">
                  Ver opciones
                </span>
              )
            ) : (
              <span className="text-xs font-bold uppercase tracking-wider text-ink/40">Agotado</span>
            )}
          </div>
        </div>
      </Link>
    </motion.article>
  );
}
