import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, LayoutDashboard, Package, Scissors, Trash2 } from 'lucide-react';
import { useShop } from '@/context/ShopContext';
import { supabase } from '@/lib/supabase';
import {
  formatINR,
  type CollectionKey,
  type Customization,
  type Order,
  type OrderItem,
  type Product,
} from '@/lib/types';
import GarmentSvg from '@/components/garment/GarmentSvg';
import { statusLabel } from '@/lib/orderStatus';
import { getMaterial } from '@/config/materialConfig';
import { fabricFromMaterial, garmentTypeFor, resolveLook, selectionFromRow, summaryText } from '@/lib/studioLook';
import {
  DashboardShell,
  EmptyState,
  OrderTrack,
  Panel,
  PAYMENT_LABEL,
  StatCard,
  type DashTab,
} from '@/components/dashboard/DashboardShell';

interface CustomerOrder extends Omit<Order, 'items'> {
  payment_status?: string;
  payment_reference?: string | null;
  rejection_reason?: string | null;
  items?: OrderItem[];
}

type Tab = 'overview' | 'orders' | 'designs' | 'wishlist';

export default function CustomerDashboard() {
  const { user, signOut, wishlist, session } = useShop();
  const [tab, setTab] = useState<Tab>('overview');
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!session) return;
    supabase
      .from('orders')
      .select('*, items:order_items(*)')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setOrders((data ?? []) as unknown as CustomerOrder[]);
        setLoading(false);
      });
  }, [session]);

  const tabs: DashTab[] = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'orders', label: 'My orders', icon: Package, badge: orders.length || undefined },
    { key: 'designs', label: 'Saved designs', icon: Scissors },
    { key: 'wishlist', label: 'Wishlist', icon: Heart, badge: wishlist.length || undefined },
  ];

  const name = user?.email ? user.email.split('@')[0] : '';
  const open = orders.filter((o) => !['delivered', 'cancelled'].includes(o.status)).length;

  return (
    <DashboardShell
      eyebrow="My account"
      title={`Hello${name ? `, ${name}` : ''}`}
      subtitle="Track your orders, payments and saved pieces in one place."
      tabs={tabs}
      active={tab}
      onTab={(k) => setTab(k as Tab)}
      onSignOut={() => void signOut()}
    >
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Orders" value={orders.length} hint={`${open} in progress`} />
            <StatCard label="Saved designs" value="—" hint="Open the tab to see them" />
            <StatCard label="Wishlist" value={wishlist.length} hint="Pieces you saved" />
          </div>
          <Panel title="Updates">
            <UpdatesList />
          </Panel>
          <Panel title="Latest order">
            {loading ? (
              <div className="animate-shimmer h-24 rounded-sm" />
            ) : orders[0] ? (
              <OrderCard order={orders[0]} />
            ) : (
              <EmptyState title="No orders yet" text="Your orders will appear here after your first purchase." />
            )}
          </Panel>
        </div>
      )}

      {tab === 'orders' &&
        (loading ? (
          <div className="animate-shimmer h-40 rounded-sm" />
        ) : orders.length === 0 ? (
          <EmptyState title="No orders yet" text="Browse the boutique to place your first order." />
        ) : (
          <ul className="space-y-4">
            {orders.map((o) => (
              <li key={o.id}>
                <OrderCard order={o} />
              </li>
            ))}
          </ul>
        ))}

      {tab === 'designs' && <SavedDesigns />}

      {tab === 'wishlist' && (
        <Panel
          title="Wishlist"
          action={
            <Link to="/wishlist" className="btn-outline px-4 py-2 text-[11px]">
              Open wishlist
            </Link>
          }
        >
          <p className="text-sm text-ink-500">
            {wishlist.length} saved {wishlist.length === 1 ? 'piece' : 'pieces'}
          </p>
        </Panel>
      )}
    </DashboardShell>
  );
}

function OrderCard({ order }: { order: CustomerOrder }) {
  const paymentLabel = PAYMENT_LABEL[order.payment_status ?? 'pending'] ?? 'Payment pending';
  return (
    <div className="card p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-medium text-ink-950">{order.order_number}</p>
          <p className="text-xs text-ink-400">
            {new Date(order.created_at).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>
        </div>
        <div className="text-right">
          <p className="font-medium text-ink-950">{formatINR(order.total)}</p>
          <p className="text-[11px] text-ink-500">{paymentLabel}</p>
        </div>
      </div>

      <p className="mt-4 text-sm font-medium text-ink-800">{statusLabel(order.status)}</p>
      {order.status === 'cancelled' && order.rejection_reason && (
        <p className="mt-1 text-sm text-wine-700">Reason: {order.rejection_reason}</p>
      )}

      <div className="mt-5">
        <OrderTrack status={order.status} />
      </div>

      <ul className="mt-5 space-y-1.5 border-t border-ink-100 pt-4 text-sm text-ink-600">
        {(order.items ?? []).map((it) => (
          <li key={it.id} className="flex justify-between gap-3">
            <span>
              {it.product_name} × {it.quantity}
              {it.size ? ` · ${it.size}` : ''}
              {it.customization_summary && (
                <span className="mt-0.5 block text-[11px] text-ink-400">{it.customization_summary}</span>
              )}
            </span>
            <span>{formatINR(it.unit_price * it.quantity)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SavedDesigns() {
  const [designs, setDesigns] = useState<(Customization & { product?: Product | null })[]>([]);
  const [loading, setLoading] = useState(true);
  const { session, showToast } = useShop();

  useEffect(() => {
    if (!session) return;
    supabase
      .from('customizations')
      .select('*, product:products(id, name, collection, tags, price, images)')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setDesigns((data ?? []) as unknown as typeof designs);
        setLoading(false);
      });
  }, [session]);

  const remove = async (id: string) => {
    const { error } = await supabase.from('customizations').delete().eq('id', id);
    if (error) showToast('Could not delete the design');
    else {
      setDesigns((d) => d.filter((x) => x.id !== id));
      showToast('Design deleted');
    }
  };

  if (loading) return <div className="animate-shimmer h-40 rounded-sm" />;
  if (designs.length === 0)
    return <EmptyState title="No saved designs" text="Compose a look in the studio and save it here." />;

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {designs.map((d) => {
        const sel = selectionFromRow(d);
        const collection = (d.product?.collection ?? d.collection ?? 'SR FIORA') as CollectionKey;
        return (
          <li key={d.id} className="card overflow-hidden">
            <div className="aspect-[4/3] bg-gradient-to-b from-cream to-sand/60">
              <GarmentSvg
                type={garmentTypeFor(collection)}
                look={resolveLook(sel)}
                fabric={fabricFromMaterial(getMaterial(sel.materialId))}
                twin={collection === 'MOTHER & DAUGHTER'}
                viewBox={collection === 'MOTHER & DAUGHTER' ? '20 15 320 510' : '35 15 230 510'}
                className="h-full w-full p-2"
                title={d.title}
              />
            </div>
            <div className="p-5">
              <p className="font-medium text-ink-950">{d.title}</p>
              <p className="mt-1 text-xs text-ink-400">
                {new Date(d.created_at).toLocaleDateString('en-IN')}
                {d.size ? ` · Size ${d.size}` : ''}
              </p>
              <p className="mt-2 line-clamp-3 text-[11px] leading-relaxed text-ink-500">
                {summaryText({ ...sel, size: null }) || 'No options chosen yet'}
              </p>
              <div className="mt-4 flex items-center justify-between">
                <Link to={`/studio?design=${d.id}`} className="btn-ghost px-0 text-gold-700">
                  Continue editing
                </Link>
                <button
                  onClick={() => void remove(d.id)}
                  className="flex items-center gap-1 text-xs text-ink-400 transition-colors hover:text-wine-600"
                >
                  <Trash2 size={13} /> Delete
                </button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

interface CustomerUpdate {
  id: string;
  title: string;
  body: string | null;
  created_at: string;
}

/** The customer's own order updates (approval, progress, dispatch). */
function UpdatesList() {
  const [items, setItems] = useState<CustomerUpdate[] | null>(null);

  useEffect(() => {
    supabase
      .from('notifications')
      .select('id, title, body, created_at')
      .eq('recipient_role', 'customer')
      .order('created_at', { ascending: false })
      .limit(10)
      .then(({ data }) => setItems((data ?? []) as CustomerUpdate[]));
  }, []);

  if (items === null) return <div className="animate-shimmer h-16 rounded-sm" />;
  if (items.length === 0)
    return <p className="text-sm text-ink-500">No updates yet. We will tell you here when your order moves forward.</p>;

  return (
    <ul className="divide-y divide-ink-100">
      {items.map((u) => (
        <li key={u.id} className="py-3">
          <p className="text-sm font-medium text-ink-900">{u.title}</p>
          {u.body && <p className="text-xs text-ink-500">{u.body}</p>}
          <p className="mt-0.5 text-[11px] text-ink-400">{new Date(u.created_at).toLocaleString('en-IN')}</p>
        </li>
      ))}
    </ul>
  );
}
