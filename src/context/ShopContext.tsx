import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { CartItem, Product, WishlistItem } from '@/lib/types';

interface ShopState {
  session: Session | null;
  user: User | null;
  authReady: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (
    email: string,
    password: string,
    fullName: string
  ) => Promise<{ error: string | null; needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  wishlist: WishlistItem[];
  wishlistIds: Set<string>;
  toggleWishlist: (productId: string) => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  addToCart: (input: {
    productId: string;
    size: string | null;
    quantity: number;
    customizationId: string | null;
    lining?: boolean;
  }) => Promise<{ error: string | null }>;
  updateCartQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeFromCart: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  refreshCart: () => Promise<void>;
  refreshWishlist: () => Promise<void>;
  toast: string | null;
  showToast: (message: string) => void;
}

export const NOT_CONFIGURED =
  'The store backend is not connected yet. Add your Supabase URL and key to .env to enable accounts and orders.';

const ShopContext = createContext<ShopState | null>(null);

export function ShopProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast((t) => (t === message ? null : t)), 2600);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthReady(true);
      return;
    }

    let mounted = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted) {
        setSession(nextSession);
        setAuthReady(true);
      }
    });

    // Subscribe first so an auth callback cannot be overwritten by a late getSession result.
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) console.error('Could not restore the sign-in session:', error.message);
      setSession(data.session);
      setAuthReady(true);
    }).catch((error: unknown) => {
      if (!mounted) return;
      console.error('Could not restore the sign-in session:', error);
      setAuthReady(true);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const refreshWishlist = useCallback(async () => {
    if (!session) {
      setWishlist([]);
      return;
    }
    const { data, error } = await supabase
      .from('wishlist')
      .select('id, product_id, product:products(*)')
      .order('created_at', { ascending: false });
    if (!error && data) setWishlist(data as unknown as WishlistItem[]);
  }, [session]);

  const refreshCart = useCallback(async () => {
    if (!session) {
      setCart([]);
      return;
    }
    const { data, error } = await supabase
      .from('cart_items')
      .select(
        'id, product_id, quantity, size, customization_id, lining, product:products(*), customization:customizations(*)'
      )
      .order('created_at', { ascending: true });
    if (!error && data) setCart(data as unknown as CartItem[]);
  }, [session]);

  useEffect(() => {
    void refreshWishlist();
    void refreshCart();
  }, [refreshWishlist, refreshCart]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (!isSupabaseConfigured) return { error: NOT_CONFIGURED };
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) return { error: error.message };
      showToast('Welcome back to SR Collection');
      return { error: null };
    },
    [showToast]
  );

  const signUp = useCallback(
    async (email: string, password: string, fullName: string) => {
      if (!isSupabaseConfigured) return { error: NOT_CONFIGURED, needsConfirmation: false };
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: { data: { full_name: fullName } },
      });
      if (error) return { error: error.message, needsConfirmation: false };
      const needsConfirmation = !data.session;
      showToast(
        needsConfirmation
          ? 'Account created. Email verification is still enabled in Supabase.'
          : 'Account created — welcome to SR Collection'
      );
      return { error: null, needsConfirmation };
    },
    [showToast]
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setWishlist([]);
    setCart([]);
  }, []);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (!session) {
        showToast('Sign in to save favourites');
        return;
      }
      const existing = wishlist.find((w) => w.product_id === productId);
      if (existing) {
        const { error } = await supabase.from('wishlist').delete().eq('id', existing.id);
        if (!error) {
          setWishlist((w) => w.filter((x) => x.product_id !== productId));
          showToast('Removed from wishlist');
        }
      } else {
        const { error } = await supabase.from('wishlist').insert({ product_id: productId });
        if (!error) {
          void refreshWishlist();
          showToast('Saved to wishlist');
        }
      }
    },
    [session, wishlist, refreshWishlist, showToast]
  );

  const addToCart = useCallback(
    async (input: {
      productId: string;
      size: string | null;
      quantity: number;
      customizationId: string | null;
      lining?: boolean;
    }) => {
      if (!isSupabaseConfigured) return { error: NOT_CONFIGURED };
      if (!session) return { error: 'Please sign in to add items to your bag.' };
      const lining = input.lining ?? false;
      const existing = cart.find(
        (i) =>
          i.product_id === input.productId &&
          (i.size ?? null) === (input.size ?? null) &&
          (i.customization_id ?? null) === (input.customizationId ?? null) &&
          (i.lining ?? false) === lining
      );
      const { error } = existing
        ? await supabase
            .from('cart_items')
            .update({ quantity: existing.quantity + input.quantity })
            .eq('id', existing.id)
        : await supabase.from('cart_items').insert({
            product_id: input.productId,
            size: input.size,
            customization_id: input.customizationId,
            quantity: input.quantity,
            lining,
          });
      if (error) return { error: error.message };
      await refreshCart();
      showToast('Added to your bag');
      return { error: null };
    },
    [session, cart, refreshCart, showToast]
  );

  const updateCartQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      if (quantity < 1) return;
      const { error } = await supabase.from('cart_items').update({ quantity }).eq('id', itemId);
      if (!error) setCart((c) => c.map((i) => (i.id === itemId ? { ...i, quantity } : i)));
    },
    []
  );

  const removeFromCart = useCallback(async (itemId: string) => {
    const { error } = await supabase.from('cart_items').delete().eq('id', itemId);
    if (!error) setCart((c) => c.filter((i) => i.id !== itemId));
  }, []);

  const clearCart = useCallback(async () => {
    await supabase.from('cart_items').delete().not('id', 'is', null);
    setCart([]);
  }, []);

  const wishlistIds = useMemo(
    () => new Set(wishlist.map((w) => w.product_id)),
    [wishlist]
  );

  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + i.quantity, 0), [cart]);

  const value: ShopState = {
    session,
    user: session?.user ?? null,
    authReady,
    signIn,
    signUp,
    signOut,
    wishlist,
    wishlistIds,
    toggleWishlist,
    cart,
    cartCount,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    refreshCart,
    refreshWishlist,
    toast,
    showToast,
  };

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop(): ShopState {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error('useShop must be used within ShopProvider');
  return ctx;
}
