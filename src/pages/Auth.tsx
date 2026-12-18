import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useShop } from '@/context/ShopContext';
import { isSupabaseConfigured } from '@/lib/supabase';

export default function Auth() {
  const { signIn, signUp } = useShop();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const next = params.get('next') ?? '/account';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const result =
        mode === 'signin'
          ? await signIn(email, password)
          : await signUp(email, password, fullName.trim());
      if (result.error) setError(result.error);
      else if ('needsConfirmation' in result && result.needsConfirmation)
        setNotice('Your account was created, but Supabase is still requiring email confirmation. To allow immediate sign-in, turn off Confirm email in your Supabase dashboard under Authentication → Sign In / Providers → Email.');
      else navigate(next, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container-page flex justify-center py-16">
      <div className="card w-full max-w-md p-8">
        <p className="label-caps">{mode === 'signin' ? 'Welcome back' : 'Join the boutique'}</p>
        <h1 className="mt-2 font-display text-3xl font-medium text-ink-950">
          {mode === 'signin' ? 'Sign in' : 'Create your account'}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-500">
          {mode === 'signin'
            ? 'Access your wishlist, saved designs, orders and bag.'
            : 'Save designs from the studio, keep a wishlist and track orders.'}
        </p>
        {!isSupabaseConfigured && (
          <div className="mt-5 rounded-sm border border-gold-200 bg-beige p-3 text-sm text-ink-700">
            Sign-in is ready in this website, but the Supabase backend is not connected yet.
            Add your project URL and publishable key to <code>.env.local</code> to activate real customer accounts.
          </div>
        )}

        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="label-caps" htmlFor="fullName">
                Full name
              </label>
              <input
                id="fullName"
                className="input mt-1.5"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                autoComplete="name"
                required
                placeholder="Your name"
              />
            </div>
          )}
          <div>
            <label className="label-caps" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              type="email"
              className="input mt-1.5"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="label-caps" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              className="input mt-1.5"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              required
              minLength={6}
              placeholder="At least 6 characters"
            />
          </div>
          {error && <p className="text-sm text-error-600">{error}</p>}
          {notice && <p className="rounded-sm bg-success-100 p-3 text-sm text-success-600">{notice}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-ink-500">
          {mode === 'signin' ? "Don't have an account? " : 'Already registered? '}
          <button
            onClick={() => {
              setMode(mode === 'signin' ? 'signup' : 'signin');
              setError(null);
              setNotice(null);
            }}
            className="font-medium text-gold-700 hover:underline"
          >
            {mode === 'signin' ? 'Create one' : 'Sign in'}
          </button>
        </p>
        <p className="mt-2 text-center text-xs text-ink-400">
          <Link to="/shop" className="hover:text-gold-600">
            Continue browsing the boutique
          </Link>
        </p>
      </div>
    </div>
  );
}
