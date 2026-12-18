import { Navigate } from 'react-router-dom';
import { useShop } from '@/context/ShopContext';
import { useVendorState } from '@/lib/useVendor';
import VendorDashboard from '@/components/vendor/VendorDashboard';

/** Vendor-only route. Not signed in → vendor login. Signed in but not a vendor → home page. */
export default function Vendor() {
  const { session, authReady } = useShop();
  const state = useVendorState();

  if (!authReady || (session && state === 'checking')) {
    return <div className="container-page py-24 text-center text-sm text-ink-400">Loading…</div>;
  }
  if (!session) return <Navigate to="/vendor/login" replace />;
  if (state !== 'yes') return <Navigate to="/" replace />;
  return <VendorDashboard />;
}
