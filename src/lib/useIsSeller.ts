import { useEffect, useState } from 'react';
import { useShop } from '@/context/ShopContext';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export type SellerState = 'checking' | 'yes' | 'no';

/** Asks the database whether the signed-in user is a seller (is_seller() in Supabase). */
export function useIsSeller(): SellerState {
  const { session, authReady } = useShop();
  const [state, setState] = useState<SellerState>('checking');

  useEffect(() => {
    if (!authReady) return;
    if (!session || !isSupabaseConfigured) {
      setState('no');
      return;
    }
    let active = true;
    setState('checking');
    supabase.rpc('is_seller').then(({ data, error }) => {
      if (!active) return;
      setState(!error && data === true ? 'yes' : 'no');
    });
    return () => {
      active = false;
    };
  }, [authReady, session]);

  return state;
}
