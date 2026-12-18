import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Truck } from 'lucide-react';
import { useShop } from '@/context/ShopContext';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useVendorState } from '@/lib/useVendor';

/** Vendor sign-in. Accounts are created by the owner and linked to a vendor. */
export default function VendorLogin() {
  const { session, authReady } = useShop();
  const state = useVendorState();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!authReady) return <div className="container-page py-24 text-center text-sm text-ink-400">Loading…</div>;
  if (session && state === 'yes') return <Navigate to="/vendor" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isSupabaseConfigured) return setError('The database is not connected yet.');
    setBusy(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (signInError) {
      setBusy(false);
      return setError('Email or password is incorrect.');
    }
    const { data, error: vendorError } = await supabase.rpc('current_vendor_id');
    setBusy(false);
    if (vendorError || !data) {
      await supabase.auth.signOut();
      return setError('This account does not have vendor access.');
    }
    navigate('/vendor', { replace: true });
  };

  return (
    <div className="container-page flex min-h-[70vh] items-center justify-center py-16">
      <div className="card w-full max-w-md p-8">
        <div className="flex items-center gap-2 text-gold-700">
          <Truck size={16} />
          <p className="label-caps text-gold-700">Vendor sign in</p>
        </div>
        <h1 className="mt-2 font-display text-3xl font-medium text-ink-950">SR vendor portal</h1>
        <p className="mt-2 text-sm text-ink-500">Sign in with the email and password from the SR team.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className="label-caps" htmlFor="vendor-email">Email</label>
            <input id="vendor-email" type="email" required autoComplete="username" className="input mt-1.5" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="label-caps" htmlFor="vendor-password">Password</label>
            <input id="vendor-password" type="password" required autoComplete="current-password" className="input mt-1.5" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          {error && <p className="text-sm text-wine-600">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
}
