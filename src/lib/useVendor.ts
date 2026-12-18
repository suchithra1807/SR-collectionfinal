import { useEffect, useState } from 'react';
import { useShop } from '@/context/ShopContext';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export type VendorState = 'checking' | 'yes' | 'no';

/** Asks the database whether the signed-in user is an active vendor (current_vendor_id()). */
export function useVendorState(): VendorState {
  const { session, authReady } = useShop();
  const [state, setState] = useState<VendorState>('checking');

  useEffect(() => {
    if (!authReady) return;
    if (!session || !isSupabaseConfigured) {
      setState('no');
      return;
    }
    let active = true;
    setState('checking');
    supabase.rpc('current_vendor_id').then(({ data, error }) => {
      if (!active) return;
      setState(!error && data ? 'yes' : 'no');
    });
    return () => {
      active = false;
    };
  }, [authReady, session]);

  return state;
}
