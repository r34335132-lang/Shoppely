import { useState } from 'react';
import { Link } from 'wouter';
import { motion } from 'framer-motion';
import { Heart, Plus, Star } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { Product } from '@/lib/types';
import { compareAtPrice, totalStock, unitPrice } from '@/lib/format';
import { fetchFavorites, toggleFavorite } from '@/lib/api';
import { useCurrency } from '@/providers/currency';
import { useCart } from '@/providers/cart';
import { useAuth } from '@/providers/auth';
import { cn } from '@/lib/utils';

const FALLBACK = '/images/product-stilllife.jpg';

export function useFavorites() {
  const { profile } = useAuth();
  const userId = profile && !profile.id.startsWith('demo-') ? profile.id : null;
  const qc = useQueryClient();
  const { data: ids = [] } = useQuery({ queryKey: ['favorites', userId], queryFn: () => fetchFavorites(userId) });
  const toggle = async (productId: string) => {
    const isFav = ids.includes(productId);
    qc.setQueryData(['favorites', userId], isFav ? ids.filter((id) => id !== productId) : [...ids, productId]);
    try {
      await toggleFavorite(userId, productId, isFav);
    } catch (e) {
      toast.error((e as Error).message);
      qc.invalidateQueries({ queryKey: ['favorites', userId] });
    }
  };
  return { ids, toggle };
}

export function ProductCard({ product, className, priority = false }: { product: Product; className?: string; priority?: boolean }) {
  const { currency, rate, format } = useCurrency();
  const { add, open } = useCart();
  const { ids, toggle } = useFavorites();
  const [hover, setHover] = useState(false);
  const [broken, setBroken] = useState(false);
  const price = unitPrice(product, null, currency, rate);
  const compare = compareAtPrice(product, currency, rate);
  const stock = totalStock(product);
  const discount = compare && compare > price ? Math.round((1 - price / compare) * 100) : 0;
  const isFav = ids.includes(product.id);
  const singleVariant = product.variants.length === 1 ? product.variants[0] : null;
  const swatches = product.variants.filter((v) => v.color_hex).slice(0, 4);
  const primary = broken ? FALLBACK : (product.images[0] ?? FALLBACK);
  const secondary = !broken && product.images[1] ? product.images[1] : null;

  const quickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!singleVariant) return;
    add(product, singleVariant);
    toast.success('¡Listo! Ya está en tu bolsa', { action: { label: 'Ver bolsa', onClick: open } });
  };

  return (
    <motion.article
      className={cn('group relative', className)}
      onHoverStart={() => setHover(true)}
      onHoverEnd={() => setHover(false)}
      whileTap={{ scale: 0.985 }}
    >
      <Link href={`/producto/${product.slug}`} className="block">
        <div className="relative aspect-[3/4] overflow-hidden rounded-[28px] bg-blush-100 shadow-[0_18px_40px_-28px_rgba(31,21,25,0.45)] transition duration-500 group-hover:-translate-y-1 group-hover:shadow-[0_28px_50px_-24px_rgba(135,68,82,0.35)]">
          <motion.img
            src={primary}
            alt={product.name}
            loading={priority ? 'eager' : 'lazy'}
            className="absolute inset-0 h-full w-full object-cover"
            animate={{ scale: hover ? 1.08 : 1 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            onError={() => setBroken(true)}
          />
          {secondary && (
            <motion.img
              src={secondary}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover"
              initial={false}
              animate={{ opacity: hover ? 1 : 0, scale: hover ? 1 : 1.08 }}
              transition={{ duration: 0.7 }}
            />
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-ink/55 via-ink/10 to-transparent" />

          <div className="absolute left-3 top-3 flex flex-col gap-1.5">
            {product.is_new && <span className="rounded-full bg-white/95 px-3 py-1 text-[10px] font-bold uppercase tracking-wider shadow-sm backdrop-blur">Nuevo</span>}
            {discount > 0 && <span className="rounded-full bg-berry-500 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">-{discount}%</span>}
            {stock === 0 && <span className="rounded-full bg-ink px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">Agotado</span>}
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.8 }}
            onClick={(e) => { e.preventDefault(); void toggle(product.id); }}
            className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-white/90 shadow-sm backdrop-blur"
            aria-label={isFav ? 'Quitar de favoritos' : 'Agregar a favoritos'}
          >
            <motion.span key={String(isFav)} initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 15 }}>
              <Heart className={cn('h-[18px] w-[18px]', isFav ? 'fill-blush-500 text-blush-500' : 'text-ink')} />
            </motion.span>
          </motion.button>

          {/* CTA siempre visible en móvil (estilo TikTok Shop); en desktop también aparece al hover. */}
          {stock > 0 && (
            <div className="absolute inset-x-3 bottom-3">
              {singleVariant ? (
                <button
                  type="button"
                  onClick={quickAdd}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-white py-3 text-xs font-bold uppercase tracking-wider text-ink shadow-md transition hover:bg-ink hover:text-white"
                >
                  <Plus className="h-4 w-4" /> Llevar ahora
                </button>
              ) : (
                <span className="flex w-full items-center justify-center gap-2 rounded-full bg-white/95 py-3 text-xs font-bold uppercase tracking-wider shadow-md backdrop-blur">
                  Elegir {product.variants[0]?.size ? 'talla' : 'tono'}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="mt-4 space-y-1.5 px-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/45">{product.category?.name ?? product.brand}</p>
              <h3 className="mt-1 line-clamp-2 text-[15px] font-semibold leading-snug tracking-tight">{product.name}</h3>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[15px] font-bold tabular">{format(price)}</p>
              {discount > 0 && <p className="text-xs text-ink/40 line-through tabular">{format(compare)}</p>}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            {product.rating_count > 0 ? (
              <p className="flex items-center gap-1 text-xs text-ink/55">
                <Star className="h-3 w-3 fill-blush-500 text-blush-500" /> {product.rating_avg.toFixed(1)}
                <span className="text-ink/35">({product.rating_count})</span>
              </p>
            ) : (
              <span className="text-[11px] font-semibold text-blush-700">Popular ahora</span>
            )}
            {swatches.length > 0 && (
              <div className="flex items-center gap-1" aria-hidden="true">
                {swatches.map((v) => (
                  <span key={v.id} className="h-3.5 w-3.5 rounded-full ring-1 ring-ink/10" style={{ background: v.color_hex ?? undefined }} />
                ))}
                {product.variants.filter((v) => v.color_hex).length > 4 && (
                  <span className="text-[10px] font-semibold text-ink/40">+{product.variants.filter((v) => v.color_hex).length - 4}</span>
                )}
              </div>
            )}
          </div>
        </div>
      </Link>
    </motion.article>
  );
}
