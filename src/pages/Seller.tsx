import { Navigate } from 'react-router-dom';
import { useShop } from '@/context/ShopContext';
import { useIsSeller } from '@/lib/useIsSeller';
import SellerDashboard from '@/components/seller/SellerDashboard';

/**
 * Seller-only route. Not signed in → seller login. Signed in but not a seller → home page.
 * The database enforces the same rule on every read and write.
 */
export default function Seller() {
  const { session, authReady } = useShop();
  const role = useIsSeller();

  if (!authReady || (session && role === 'checking')) {
    return <div className="container-page py-24 text-center text-sm text-ink-400">Loading…</div>;
  }
  if (!session) return <Navigate to="/seller/login" replace />;
  if (role !== 'yes') return <Navigate to="/" replace />;
  return <SellerDashboard />;
}
