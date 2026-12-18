import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useShop } from '@/context/ShopContext';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useIsSeller } from '@/lib/useIsSeller';

/**
 * Seller sign-in. There is no public registration: seller accounts are created by the owner in
 * Supabase and given access with the `sellers` table. Any account that is not a seller is signed
 * out straight away and sees the same message, so the page does not reveal who the sellers are.
 */
export default function SellerLogin() {
  const { session, authReady } = useShop();
  const role = useIsSeller();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!authReady) {
    return <div className="container-page py-24 text-center text-sm text-ink-400">Loading…</div>;
  }
  if (session && role === 'yes') return <Navigate to="/seller" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isSupabaseConfigured) {
      setError('The database is not connected yet.');
      return;
    }
    setBusy(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (signInError) {
      setBusy(false);
      setError('Email or password is incorrect.');
      return;
    }
    const { data, error: roleError } = await supabase.rpc('is_seller');
    setBusy(false);
    if (roleError || data !== true) {
      await supabase.auth.signOut();
      setError('This account does not have seller access.');
      return;
    }
    navigate('/seller', { replace: true });
  };

  return (
    <div className="container-page flex min-h-[70vh] items-center justify-center py-16">
      <div className="card w-full max-w-md p-8">
        <div className="flex items-center gap-2 text-gold-700">
          <Lock size={16} />
          <p className="label-caps text-gold-700">Seller sign in</p>
        </div>
        <h1 className="mt-2 font-display text-3xl font-medium text-ink-950">SR seller dashboard</h1>
        <p className="mt-2 text-sm text-ink-500">Sign in with the email and password your store owner gave you.</p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className="label-caps" htmlFor="seller-email">Email</label>
            <input
              id="seller-email"
              type="email"
              autoComplete="username"
              required
              className="input mt-1.5"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="label-caps" htmlFor="seller-password">Password</label>
            <input
              id="seller-password"
              type="password"
              autoComplete="current-password"
              required
              className="input mt-1.5"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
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
