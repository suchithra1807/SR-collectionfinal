import { useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { CollectionKey } from '@/lib/types';

/**
 * Lining option. SR AVELLE coords can be ordered with or without lining (₹200, from the pricing chart).
 * SR FIORA, SR ZIVELLE and SR STYLE are not offered with lining.
 */
export const LINING_COLLECTIONS: CollectionKey[] = ['SR AVELLE'];

export const hasLiningOption = (collection: CollectionKey | null | undefined): boolean =>
  !!collection && LINING_COLLECTIONS.includes(collection);

let chargeRequest: Promise<number> | null = null;

/** The lining charge per piece, in rupees. Read once per visit. Falls back to 0 if unavailable. */
export function fetchLiningCharge(): Promise<number> {
  if (!isSupabaseConfigured) return Promise.resolve(0);
  if (!chargeRequest) {
    chargeRequest = (async () => {
      const { data, error } = await supabase.rpc('lining_charge');
      if (error) throw error;
      return Number(data ?? 0);
    })().catch(() => {
      chargeRequest = null;
      return 0;
    });
  }
  return chargeRequest;
}

export function useLiningCharge(): number {
  const [charge, setCharge] = useState(0);
  useEffect(() => {
    let active = true;
    void fetchLiningCharge().then((c) => active && setCharge(c));
    return () => {
      active = false;
    };
  }, []);
  return charge;
}

/** The price of one piece, including lining when chosen. */
export function unitPrice(item: { price: number }, lining: boolean, charge: number): number {
  return item.price + (lining ? charge : 0);
}
