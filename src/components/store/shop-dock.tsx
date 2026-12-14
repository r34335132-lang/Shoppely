import { Link, useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { Home, Search, ShoppingBag, Store } from 'lucide-react';
import { useCart } from '@/providers/cart';
import { cn } from '@/lib/utils';

/** Dock inferior estilo app: ayuda a quien no sabe navegar a encontrar compra rápido. */
export function ShopDock({ onSearch }: { onSearch: () => void }) {
  const [location] = useLocation();
  const { count, open } = useCart();
  const hide = location.startsWith('/checkout') || location.startsWith('/panel') || location.startsWith('/login') || location.startsWith('/registro');
  if (hide) return null;

  const items = [
    { href: '/', label: 'Inicio', icon: Home, active: location === '/' },
    { href: '/tienda', label: 'Tienda', icon: Store, active: location.startsWith('/tienda') || location.startsWith('/producto') },
    { label: 'Buscar', icon: Search, onClick: onSearch },
    { label: 'Bolsa', icon: ShoppingBag, onClick: open, badge: count },
  ] as const;

  return (
    <motion.nav
      initial={{ y: 80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-between rounded-full bg-ink/95 p-1.5 text-white shadow-[0_18px_50px_-12px_rgba(31,21,25,0.7)] backdrop-blur-xl lg:hidden"
      aria-label="Navegación rápida"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const className = cn(
          'relative flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-full px-2 py-2 text-[10px] font-bold uppercase tracking-wider transition',
          'active' in item && item.active ? 'bg-white text-ink' : 'text-white/70',
        );
        if ('href' in item && item.href) {
          return (
            <Link key={item.label} href={item.href} className={className}>
              <Icon className="h-5 w-5" />
              {item.label}
            </Link>
          );
        }
        return (
          <button key={item.label} type="button" onClick={'onClick' in item ? item.onClick : undefined} className={className}>
            <span className="relative">
              <Icon className="h-5 w-5" />
              {'badge' in item && item.badge > 0 && (
                <span className="absolute -right-2 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-blush-400 px-1 text-[9px] font-bold text-ink">
                  {item.badge}
                </span>
              )}
            </span>
            {item.label}
          </button>
        );
      })}
    </motion.nav>
  );
}
