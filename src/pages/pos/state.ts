import { useCallback, useEffect, useState } from 'react';
import { unitPrice } from '@/lib/format';
import type { AdminProduct, Currency, Variant } from '@/lib/types';

/** Línea de catálogo (con variante) o artículo común sin registrar. */
export type CartLine =
  | { kind: 'variant'; variantId: string; qty: number }
  | { kind: 'custom'; id: string; name: string; unit: number; qty: number };

export interface Discount {
  kind: 'amount' | 'percent';
  value: number;
}

export interface Customer {
  name: string;
  phone: string;
}

export interface ParkedSale {
  id: string;
  at: string;
  cart: CartLine[];
  customer: Customer;
  discount: Discount | null;
  currency: Currency;
}

export interface ResolvedLine {
  key: string;
  qty: number;
  unit: number;
  total: number;
  name: string;
  detail: string;
  image: string | null;
  isCustom: boolean;
  variantId?: string;
  product?: AdminProduct;
  variant?: Variant;
  maxStock?: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Compat: ventas apartadas antes de artículo común solo tenían variantId. */
export function normalizeCartLine(raw: CartLine | { variantId: string; qty: number; kind?: undefined }): CartLine {
  if ('kind' in raw && raw.kind === 'custom') return raw;
  if ('kind' in raw && raw.kind === 'variant') return raw;
  return { kind: 'variant', variantId: (raw as { variantId: string }).variantId, qty: raw.qty };
}

export function lineKey(line: CartLine) {
  return line.kind === 'custom' ? line.id : line.variantId;
}

export function resolveCart(cart: CartLine[], products: AdminProduct[], currency: Currency, rate: number): ResolvedLine[] {
  const index = new Map<string, { product: AdminProduct; variant: Variant }>();
  for (const product of products) for (const variant of product.variants) index.set(variant.id, { product, variant });

  const resolved: ResolvedLine[] = [];
  for (const raw of cart) {
    const line = normalizeCartLine(raw);
    if (line.kind === 'custom') {
      resolved.push({
        key: line.id,
        qty: line.qty,
        unit: line.unit,
        total: round2(line.unit * line.qty),
        name: line.name,
        detail: 'Artículo común',
        image: null,
        isCustom: true,
      });
      continue;
    }
    const hit = index.get(line.variantId);
    if (!hit) continue;
    const unit = unitPrice(hit.product, hit.variant, currency, rate);
    resolved.push({
      key: line.variantId,
      qty: line.qty,
      unit,
      total: round2(unit * line.qty),
      name: hit.product.name,
      detail: hit.variant.name,
      image: hit.product.images[0] ?? null,
      isCustom: false,
      variantId: line.variantId,
      product: hit.product,
      variant: hit.variant,
      maxStock: hit.variant.stock,
    });
  }
  return resolved;
}

export function totals(lines: ResolvedLine[], discount: Discount | null) {
  const subtotal = round2(lines.reduce((s, l) => s + l.total, 0));
  const raw = !discount ? 0 : discount.kind === 'percent' ? (subtotal * Math.min(discount.value, 100)) / 100 : discount.value;
  const discountAmount = round2(Math.min(Math.max(raw, 0), subtotal));
  return { subtotal, discount: discountAmount, total: round2(subtotal - discountAmount), items: lines.reduce((s, l) => s + l.qty, 0) };
}

const PARKED_KEY = 'shoppely-pos-parked';

function readParked(): ParkedSale[] {
  try {
    const list = JSON.parse(localStorage.getItem(PARKED_KEY) ?? '[]') as ParkedSale[];
    return list.map((sale) => ({ ...sale, cart: sale.cart.map((l) => normalizeCartLine(l as CartLine)) }));
  } catch {
    return [];
  }
}

/** Ventas en espera: se guardan en el dispositivo para retomarlas después. */
export function useParked() {
  const [parked, setParked] = useState<ParkedSale[]>(readParked);
  useEffect(() => localStorage.setItem(PARKED_KEY, JSON.stringify(parked)), [parked]);
  const park = useCallback((sale: Omit<ParkedSale, 'id' | 'at'>) =>
    setParked((list) => [{ ...sale, id: `${Date.now()}`, at: new Date().toISOString() }, ...list]), []);
  const take = useCallback((id: string) => {
    const sale = parked.find((p) => p.id === id) ?? null;
    setParked((list) => list.filter((p) => p.id !== id));
    return sale;
  }, [parked]);
  const drop = useCallback((id: string) => setParked((list) => list.filter((p) => p.id !== id)), []);
  return { parked, park, take, drop };
}
