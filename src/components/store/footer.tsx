import { Link } from 'wouter';
import { Logo } from '@/components/brand/logo';
import { SocialLinks } from './social';
import { useCategories, useSettings } from '@/hooks/queries';

export function Footer() {
  const { data: categories = [] } = useCategories();
  const { data: settings } = useSettings();
  return (
    <footer className="relative z-30 overflow-hidden rounded-t-[48px] bg-gradient-to-b from-blush-100 to-[#f3e4e2] pt-16">
      <div className="page-wrap grid gap-12 pb-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink/60">
            Ropa, maquillaje y accesorios elegidos con amor. Te atendemos por WhatsApp e Instagram.
          </p>
          <SocialLinks className="mt-6" />
        </div>
        <div>
          <p className="eyebrow text-ink/50">Tienda</p>
          <ul className="mt-4 space-y-2.5 text-sm font-medium">
            <li><Link href="/tienda" className="transition hover:text-blush-600">Todo</Link></li>
            {categories.map((c) => (
              <li key={c.id}><Link href={`/tienda?categoria=${c.slug}`} className="transition hover:text-blush-600">{c.name}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <p className="eyebrow text-ink/50">Ayuda</p>
          <ul className="mt-4 space-y-2.5 text-sm font-medium">
            <li><Link href="/cuenta" className="transition hover:text-blush-600">Mis pedidos</Link></li>
            <li><a href={settings?.instagram_url ?? '#'} target="_blank" rel="noreferrer" className="transition hover:text-blush-600">@shoppelystore</a></li>
            <li className="text-ink/70">{settings?.whatsapp}</li>
          </ul>
        </div>
        <div>
          <p className="eyebrow text-ink/50">Pagos</p>
          <ul className="mt-4 space-y-2.5 text-sm font-medium text-ink/70">
            {settings?.transfer_enabled && <li>Transferencia</li>}
            {settings?.mercadopago_enabled && <li>Mercado Pago</li>}
            {settings?.cash_enabled && <li>Efectivo</li>}
          </ul>
        </div>
      </div>
      <p className="font-brand pointer-events-none select-none text-center text-[18vw] font-semibold leading-[0.78] tracking-tighter text-white/90">
        Shoppely
      </p>
      <div className="page-wrap flex flex-col justify-between gap-2 border-t border-ink/10 py-5 text-xs text-ink/50 sm:flex-row">
        <span>© {new Date().getFullYear()} Shoppely Online Store</span>
        <span>Hecho con ♥ para verte brillar</span>
      </div>
    </footer>
  );
}
