import { useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

/**
 * The price of one piece, from the same pricing function the checkout uses (price_breakdown in the
 * database). Shown on product pages, in the bag and at checkout, so the figures always match.
 */
export interface PriceBreakdown {
  category: string;
  fabric: string;
  size: string;
  metres: number;        // whole metres
  rate: number;          // rate per metre
  fabric_cost: number;   // rate × metres
  stitching: number;
  additional: number;    // extra charge + fixed charge
  lining: number;        // SR AVELLE coords only
  total: number;         // price of one piece
}

/** The price breakdown for one piece in one size, with or without lining. Null if not priced. */
export async function fetchPriceBreakdown(productId: string, size: string, lining: boolean): Promise<PriceBreakdown | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase.rpc('price_breakdown', { p_product_id: productId, p_size: size, p_lining: lining });
  if (error || !data) return null;
  return data as PriceBreakdown;
}

interface BagLine {
  product_id: string;
  size: string | null;
  lining?: boolean;
  quantity: number;
  product?: { price: number } | null;
}

const keyOf = (i: BagLine) => `${i.product_id}|${i.size ?? ''}|${i.lining ? 1 : 0}`;

/**
 * Totals for a list of bag lines. Each line uses its breakdown from the database. If a line has no
 * breakdown (for example a piece without a fabric), its own price is used.
 */
export function useLineTotals(items: BagLine[]) {
  const [prices, setPrices] = useState<Record<string, PriceBreakdown | null>>({});
  const key = items.map(keyOf).join(',');

  useEffect(() => {
    let active = true;
    Promise.all(
      items.map(async (i) => [keyOf(i), await fetchPriceBreakdown(i.product_id, i.size ?? '', !!i.lining)] as const)
    ).then((entries) => {
      if (active) setPrices(Object.fromEntries(entries));
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const unit = (i: BagLine) => prices[keyOf(i)]?.total ?? i.product?.price ?? 0;
  const lineTotal = (i: BagLine) => unit(i) * i.quantity;
  const subtotal = items.reduce((sum, i) => sum + lineTotal(i), 0);
  const breakdownOf = (i: BagLine) => prices[keyOf(i)] ?? null;
  return { unit, lineTotal, subtotal, breakdownOf };
}
