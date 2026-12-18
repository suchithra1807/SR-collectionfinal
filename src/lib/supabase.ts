import { createClient } from '@supabase/supabase-js';

// Supabase supports both the newer publishable key and the legacy anon key.
// Either key is safe to use in a browser when Row Level Security is configured.
const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const publicKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() ||
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ||
  '';

export const isSupabaseConfigured = Boolean(url && publicKey);

// The fallback keeps the storefront preview renderable before credentials are added.
// Authentication and customer data operations are guarded by isSupabaseConfigured.
export const supabase = createClient(
  url || 'http://127.0.0.1:54321',
  publicKey || 'preview-mode-public-key-not-configured',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      // Required for Supabase email confirmation and password recovery links.
      detectSessionInUrl: true,
    },
  }
);
