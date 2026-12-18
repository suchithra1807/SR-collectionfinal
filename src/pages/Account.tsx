import { Link } from 'react-router-dom';
import { useShop } from '@/context/ShopContext';
import { useIsSeller } from '@/lib/useIsSeller';
import CustomerDashboard from '@/components/dashboard/CustomerDashboard';
import SellerDashboard from '@/components/seller/SellerDashboard';

/**
 * My account. Customers see their dashboard. Sellers see the seller dashboard instead, with the
 * same layout. The role comes from the database, so no one can change it from the browser.
 */
export default function Account() {
  const { session, authReady } = useShop();
  const role = useIsSeller();

  if (!authReady) {
    return <div className="container-page py-24 text-center text-sm text-ink-400">Loading…</div>;
  }

  if (!session) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="font-display text-3xl text-ivory">My account</h1>
        <p className="mx-auto mt-3 max-w-sm text-sm text-taupe">
          Sign in to view orders, saved designs and your wishlist.
        </p>
        <Link to="/auth?next=/account" className="btn-primary mt-6">
          Sign in
        </Link>
      </div>
    );
  }

  if (role === 'checking') {
    return <div className="container-page py-24 text-center text-sm text-ink-400">Loading…</div>;
  }

  return role === 'yes' ? <SellerDashboard /> : <CustomerDashboard />;
}
