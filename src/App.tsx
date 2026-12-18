import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import CustomiseBanner from '@/components/CustomiseBanner';
import { Suspense, lazy, useEffect, useState } from 'react';
import { ShopProvider } from '@/context/ShopContext';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Toast from '@/components/Toast';
import { isSupabaseConfigured } from '@/lib/supabase';
import Home from '@/pages/Home';
import Shop from '@/pages/Shop';
import ProductDetail from '@/pages/ProductDetail';
const Studio = lazy(() => import('@/pages/Studio'));
const Seller = lazy(() => import('@/pages/Seller'));
const SellerLogin = lazy(() => import('@/pages/SellerLogin'));
const Vendor = lazy(() => import('@/pages/Vendor'));
const VendorLogin = lazy(() => import('@/pages/VendorLogin'));
import Wishlist from '@/pages/Wishlist';
import Policy from '@/pages/Policy';
import Cart from '@/pages/Cart';
import Checkout from '@/pages/Checkout';
import OrderConfirmed from '@/pages/OrderConfirmed';
import Account from '@/pages/Account';
import Auth from '@/pages/Auth';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function WelcomeIntro() {
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFading(true), 2200);
    const hideTimer = window.setTimeout(() => setVisible(false), 2750);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div className={`sr-welcome-screen${fading ? ' sr-welcome-screen-out' : ''}`} aria-label="Welcome to the world of SR" role="status">
      <div className="sr-welcome-frame">
        <span className="sr-welcome-rule" />
        <img className="sr-welcome-logo" src="/assets/logo/sr-logo-mark.png" alt="SR Collections" />
        <p className="sr-welcome-kicker">SR COLLECTIONS</p>
        <h1>Welcome to the world of SR.</h1>
        <p className="sr-welcome-tagline">Dress beautifully · Always</p>
        <span className="sr-welcome-rule" />
      </div>
    </div>
  );
}

/**
 * The customization banner is for SR AVELLE only: the studio, and the SR AVELLE shop.
 * It is not shown on any other collection.
 */
function showsCustomiseBanner(pathname: string, search: string) {
  if (pathname.startsWith('/studio')) return true;
  return pathname.startsWith('/shop') && new URLSearchParams(search).get('collection') === 'SR AVELLE';
}

function Shell() {
  const { pathname, search } = useLocation();
  return (
    <div className="flex min-h-screen flex-col">
      <WelcomeIntro />
      <ScrollToTop />
      {!isSupabaseConfigured && (
        <div className="bg-beige px-4 py-2 text-center text-xs text-gold-800">
          Preview mode — add your Supabase URL and key to <code>.env</code> to enable sign-in, bag and orders.
        </div>
      )}
      <Header />
      {showsCustomiseBanner(pathname, search) && <CustomiseBanner />}
      <main className="flex-1">
        <Suspense fallback={<div className="container-page py-24 text-center text-sm text-ink-400">Loading…</div>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/studio" element={<Studio />} />
          <Route path="/seller" element={<Seller />} />
          <Route path="/seller/login" element={<SellerLogin />} />
          <Route path="/vendor" element={<Vendor />} />
          <Route path="/vendor/login" element={<VendorLogin />} />
          <Route path="/policies/:section" element={<Policy />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order-confirmed/:orderNumber" element={<OrderConfirmed />} />
          <Route path="/account" element={<Account />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="*" element={<Home />} />
        </Routes>
        </Suspense>
      </main>
      <Footer />
      <Toast />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ShopProvider>
        <Shell />
      </ShopProvider>
    </BrowserRouter>
  );
}
