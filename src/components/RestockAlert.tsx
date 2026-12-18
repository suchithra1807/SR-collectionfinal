import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useShop } from '@/context/ShopContext';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

/**
 * Shown when a sold-out size is chosen. The customer asks to be told when it is back. The alert
 * appears in their account (notifications). Requires sign-in.
 */
export default function RestockAlert({ productId, size }: { productId: string; size: string }) {
  const { session, showToast } = useShop();
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    setDone(false);
  }, [productId, size]);

  if (!isSupabaseConfigured) return null;

  const ask = async () => {
    if (!session) {
      navigate(`/auth?next=${encodeURIComponent(location.pathname)}`);
      return;
    }
    setBusy(true);
    const { error } = await supabase.rpc('request_restock', { p_product_id: productId, p_size: size });
    setBusy(false);
    if (error) {
      showToast(error.message || 'Could not save your request. Please try again.');
      return;
    }
    setDone(true);
    showToast(`We will tell you when size ${size} is back.`);
  };

  return (
    <div className="rounded-sm border border-caramel/40 bg-mocha/40 p-4 text-sm text-beige">
      <p>Size {size} is sold out.</p>
      {done ? (
        <p className="mt-1 text-taupe">Saved. We will tell you in your account when it is back.</p>
      ) : (
        <button onClick={() => void ask()} disabled={busy} className="btn-outline mt-3 w-full">
          {busy ? 'Saving…' : 'Notify me when it is back'}
        </button>
      )}
    </div>
  );
}
