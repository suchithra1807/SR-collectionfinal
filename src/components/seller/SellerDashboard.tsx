import { useEffect, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { AlertTriangle, Boxes, IndianRupee, LayoutDashboard, Package, Palette, Pencil, Plus, Trash2, Truck, User } from 'lucide-react';
import { useShop } from '@/context/ShopContext';
import { supabase } from '@/lib/supabase';
import { COLLECTIONS, SIZE_ORDER, formatINR, type CollectionKey, type Product } from '@/lib/types';
import CatalogueManager from '@/components/seller/CatalogueManager';
import FioraDesignsManager from '@/components/seller/FioraDesignsManager';
import PricingManager from '@/components/seller/PricingManager';
import OrdersPanel from '@/components/seller/OrdersPanel';
import VendorsPanel from '@/components/seller/VendorsPanel';
import AlertsPanel from '@/components/seller/AlertsPanel';
import {
  DashboardShell,
  EmptyState,
  Panel,
  PAYMENT_LABEL,
  StatCard,
  type DashTab,
} from '@/components/dashboard/DashboardShell';

type Tab = 'overview' | 'products' | 'stock' | 'designs' | 'pricing' | 'orders' | 'vendors' | 'profile';
type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
const ORDER_STATUSES: OrderStatus[] = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
/** Products with this many pieces or fewer (across all sizes and colours) are flagged as low stock. */
const LOW_STOCK = 3;

interface StockRow {
  product_id: string;
  size: string;
  color: string;
  quantity: number;
}

interface SellerOrderItem {
  id: string;
  product_name: string;
  product_collection: string;
  unit_price: number;
  quantity: number;
  size: string | null;
  color: string | null;
  customization_id: string | null;
}

interface SellerOrder {
  id: string;
  order_number: string | null;
  status: OrderStatus;
  total: number;
  shipping_address: Record<string, unknown>;
  payment_method: string;
  payment_status: string;
  payment_reference: string | null;
  created_at: string;
  order_items: SellerOrderItem[];
}

const cellKey = (productId: string, size: string, color: string) => `${productId}|${size}|${color}`;
/** Colour keys used for a product: its colours, or one unnamed row when it has none. */
const colourKeys = (p: Product): string[] => (p.colors && p.colors.length ? p.colors : ['']);

const TONE: Record<string, string> = {
  out: 'border-wine-100 bg-wine-100 text-wine-700',
  low: 'border-gold-200 bg-beige text-gold-800',
  in: 'border-success-100 bg-success-100 text-success-600',
  none: 'border-ink-200 bg-beige text-ink-500',
  hidden: 'border-ink-200 bg-beige text-ink-500',
};

function Pill({ tone, children }: { tone: string; children: ReactNode }) {
  return (
    <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] uppercase tracking-widest2 ${TONE[tone]}`}>
      {children}
    </span>
  );
}

const fieldClass =
  'mt-1.5 h-11 w-full rounded-sm border border-ink-200 bg-taupe px-3 text-sm text-ink-900 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500';

async function uploadProductImage(file: File): Promise<string> {
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `${Date.now()}-${safe}`;
  const { error } = await supabase.storage
    .from('product-images')
    .upload(path, file, { upsert: false, contentType: file.type || undefined });
  if (error) throw error;
  return supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl;
}

function errorText(err: unknown, fallback: string) {
  return (err as { message?: string })?.message || fallback;
}

export default function SellerDashboard() {
  const { signOut, showToast } = useShop();
  const [tab, setTab] = useState<Tab>('overview');
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [stockRows, setStockRows] = useState<StockRow[]>([]);
  const [orders, setOrders] = useState<SellerOrder[]>([]);

  const loadAll = async () => {
    const [p, s, o] = await Promise.all([
      supabase.from('products').select('*').order('collection').order('sort_order'),
      supabase.from('product_stock').select('product_id, size, color, quantity'),
      supabase.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }),
    ]);
    if (p.error) showToast(errorText(p.error, 'Could not load products'));
    if (s.error) showToast(errorText(s.error, 'Could not load stock'));
    if (o.error) showToast(errorText(o.error, 'Could not load orders'));
    setProducts((p.data ?? []) as unknown as Product[]);
    setStockRows((s.data ?? []) as unknown as StockRow[]);
    setOrders((o.data ?? []) as unknown as SellerOrder[]);
  };

  useEffect(() => {
    void loadAll().finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Total pieces per product, and whether the product has any stock record (is "tracked"). */
  const byProduct = useMemo(() => {
    const map: Record<string, { total: number; tracked: boolean }> = {};
    stockRows.forEach((r) => {
      const cur = map[r.product_id] ?? { total: 0, tracked: true };
      map[r.product_id] = { total: cur.total + r.quantity, tracked: true };
    });
    return map;
  }, [stockRows]);

  const totals = useMemo(() => {
    const info = products.map((p) => ({ p, ...(byProduct[p.id] ?? { total: 0, tracked: false }) }));
    return {
      products: products.length,
      stock: info.reduce((sum, x) => sum + x.total, 0),
      low: info.filter((x) => x.tracked && x.total > 0 && x.total <= LOW_STOCK),
      out: info.filter((x) => x.tracked && x.total === 0),
      untracked: info.filter((x) => !x.tracked).length,
    };
  }, [products, byProduct]);

  const tabs: DashTab[] = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'products', label: 'Products', icon: Package },
    { key: 'stock', label: 'Stock', icon: Boxes, badge: totals.out.length || undefined },
    { key: 'designs', label: 'Designs', icon: Palette },
    { key: 'pricing', label: 'Pricing', icon: IndianRupee },
    { key: 'vendors', label: 'Vendors', icon: Truck },
    {
      key: 'orders',
      label: 'Orders',
      icon: Plus,
      badge: orders.filter((o) => o.status === 'pending').length || undefined,
    },
    { key: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <DashboardShell
      eyebrow="Seller dashboard"
      title="Your shop"
      subtitle="Products, stock, orders and payments for the SR boutique."
      tabs={tabs}
      active={tab}
      onTab={(k) => setTab(k as Tab)}
      onSignOut={() => void signOut()}
    >
      {loading ? (
        <div className="animate-shimmer h-64 rounded-sm" />
      ) : (
        <>
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <StatCard
                  label="Awaiting your approval"
                  value={orders.filter((o) => o.status === 'pending').length}
                  hint="Review these in Orders"
                />
                <StatCard label="In progress" value={orders.filter((o) => !['pending', 'delivered', 'cancelled'].includes(o.status)).length} hint="Approved and not yet delivered" />
              </div>
              <AlertsPanel />
              <OverviewTab totals={totals} products={products} orders={orders} />
            </div>
          )}
          {tab === 'products' && (
            <ProductsTab products={products} byProduct={byProduct} stockRows={stockRows} onChanged={loadAll} />
          )}
          {tab === 'stock' && (
            <StockTab products={products} stockRows={stockRows} onChanged={loadAll} />
          )}
          {tab === 'designs' && (
            <div className="space-y-12">
              <section>
                <p className="label-caps mb-4">Design display: SR FIORA and SR ZIVELLE</p>
                <FioraDesignsManager />
              </section>
              <section>
                <p className="label-caps mb-4">Photo catalogue</p>
                <CatalogueManager />
              </section>
            </div>
          )}
          {tab === 'pricing' && <PricingManager />}
          {tab === 'vendors' && <VendorsPanel onChanged={loadAll} />}
          {tab === 'orders' && <OrdersPanel orders={orders} onChanged={loadAll} />}
          {tab === 'profile' && <ProfileTab />}
        </>
      )}
    </DashboardShell>
  );
}

/* ------------------------------------------------------------------ overview */

function OverviewTab({
  totals,
  products,
  orders,
}: {
  totals: {
    products: number;
    stock: number;
    low: { p: Product; total: number }[];
    out: { p: Product; total: number }[];
    untracked: number;
  };
  products: Product[];
  orders: SellerOrder[];
}) {
  const paid = orders
    .filter((o) => o.payment_status === 'paid' && o.status !== 'cancelled')
    .reduce((sum, o) => sum + Number(o.total ?? 0), 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total products" value={totals.products} hint={`${products.filter((p) => p.is_active).length} shown in store`} />
        <StatCard label="Available stock" value={totals.stock} hint="Pieces across all sizes and colours" />
        <StatCard label="Low stock" value={totals.low.length} hint={`${LOW_STOCK} pieces or fewer`} />
        <StatCard
          label="Out of stock"
          value={totals.out.length}
          hint={totals.untracked ? `${totals.untracked} product(s) have no stock set yet` : 'Sold out until restocked'}
        />
      </div>

      {(totals.low.length > 0 || totals.out.length > 0) && (
        <Panel title="Stock alerts">
          <ul className="divide-y divide-ink-100">
            {totals.out.map(({ p }) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span className="text-ink-900">{p.name}</span>
                <Pill tone="out">Out of stock</Pill>
              </li>
            ))}
            {totals.low.map(({ p, total }) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span className="flex items-center gap-2 text-ink-900">
                  <AlertTriangle size={14} className="text-gold-600" /> {p.name}
                </span>
                <Pill tone="low">{total} left</Pill>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel title="Paid revenue">
        <p className="font-display text-4xl text-ink-950">{formatINR(paid)}</p>
        <p className="mt-1 text-xs text-ink-400">Orders marked as paid, excluding cancelled orders.</p>
      </Panel>

      <Panel title="Latest orders">
        {orders.length === 0 ? (
          <EmptyState title="No orders yet" text="Orders from customers will appear here." />
        ) : (
          <ul className="divide-y divide-ink-100">
            {orders.slice(0, 5).map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <span className="font-medium text-ink-900">{o.order_number ?? o.id.slice(0, 8)}</span>
                <span className="text-ink-500">
                  {PAYMENT_LABEL[o.payment_status] ?? o.payment_status} · {o.status}
                </span>
                <span className="font-medium">{formatINR(o.total)}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

/* ------------------------------------------------------------------ products */

function ProductsTab({
  products,
  byProduct,
  stockRows,
  onChanged,
}: {
  products: Product[];
  byProduct: Record<string, { total: number; tracked: boolean }>;
  stockRows: StockRow[];
  onChanged: () => Promise<void>;
}) {
  const { showToast } = useShop();
  const [query, setQuery] = useState('');
  const [collection, setCollection] = useState<'all' | CollectionKey>('all');
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const visible = products.filter(
    (p) =>
      (collection === 'all' || p.collection === collection) &&
      p.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  const toggleActive = async (p: Product) => {
    setBusyId(p.id);
    const { error } = await supabase.from('products').update({ is_active: !p.is_active }).eq('id', p.id);
    setBusyId(null);
    if (error) return showToast(errorText(error, 'Could not change the product'));
    showToast(p.is_active ? 'Hidden from the store' : 'Shown in the store');
    await onChanged();
  };

  const remove = async (p: Product) => {
    setBusyId(p.id);
    const { error } = await supabase.from('products').delete().eq('id', p.id);
    setBusyId(null);
    setConfirmId(null);
    if (error) return showToast(errorText(error, 'Could not delete the product'));
    showToast('Product deleted');
    await onChanged();
  };

  return (
    <div className="space-y-6">
      {editing && (
        <ProductForm
          key={editing === 'new' ? 'new' : editing.id}
          initial={editing === 'new' ? null : editing}
          existingStock={stockRows}
          onCancel={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await onChanged();
          }}
        />
      )}

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name"
            className={`${fieldClass} mt-0 sm:max-w-xs`}
          />
          <select
            value={collection}
            onChange={(e) => setCollection(e.target.value as 'all' | CollectionKey)}
            className={`${fieldClass} mt-0 sm:max-w-xs`}
          >
            <option value="all">All categories</option>
            {COLLECTIONS.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <button onClick={() => setEditing('new')} className="btn-gold px-5">
          <Plus size={15} /> Add product
        </button>
      </div>

      {visible.length === 0 ? (
        <EmptyState title="No products found" text="Try another search, or add a new product." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-ink-100 text-[10px] uppercase tracking-widest2 text-ink-400">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Colours</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Store</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {visible.map((p) => {
                const info = byProduct[p.id];
                const stockTone = !info?.tracked ? 'none' : info.total === 0 ? 'out' : info.total <= LOW_STOCK ? 'low' : 'in';
                const stockLabel = !info?.tracked ? 'Not set' : info.total === 0 ? 'Out of stock' : `${info.total} pcs`;
                return (
                  <tr key={p.id} className="align-middle">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {p.images?.[0] ? (
                          <img src={p.images[0]} alt="" className="h-14 w-11 rounded-sm object-cover" />
                        ) : (
                          <div className="flex h-14 w-11 items-center justify-center rounded-sm bg-warm text-[9px] text-ink-400">
                            No image
                          </div>
                        )}
                        <span className="font-medium text-ink-900">{p.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-ink-600">{p.collection}</td>
                    <td className="px-4 py-3 text-ink-900">{formatINR(p.price)}</td>
                    <td className="px-4 py-3 text-ink-600">{p.colors?.length ? p.colors.join(', ') : '—'}</td>
                    <td className="px-4 py-3">
                      <Pill tone={stockTone}>{stockLabel}</Pill>
                    </td>
                    <td className="px-4 py-3">
                      <Pill tone={p.is_active ? 'in' : 'hidden'}>{p.is_active ? 'Shown' : 'Hidden'}</Pill>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-2">
                        <button onClick={() => setEditing(p)} className="btn-ghost px-3 py-2 text-[11px]">
                          <Pencil size={13} /> Edit
                        </button>
                        <button
                          onClick={() => void toggleActive(p)}
                          disabled={busyId === p.id}
                          className="btn-ghost px-3 py-2 text-[11px]"
                        >
                          {p.is_active ? 'Hide' : 'Show'}
                        </button>
                        {confirmId === p.id ? (
                          <>
                            <button
                              onClick={() => void remove(p)}
                              disabled={busyId === p.id}
                              className="rounded-sm bg-wine-600 px-3 py-2 text-[11px] uppercase tracking-widest2 text-ivory"
                            >
                              Confirm delete
                            </button>
                            <button onClick={() => setConfirmId(null)} className="btn-ghost px-3 py-2 text-[11px]">
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => setConfirmId(p.id)}
                            className="btn-ghost px-3 py-2 text-[11px] text-wine-600"
                          >
                            <Trash2 size={13} /> Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function ProductForm({
  initial,
  existingStock,
  onCancel,
  onSaved,
}: {
  initial: Product | null;
  existingStock: StockRow[];
  onCancel: () => void;
  onSaved: () => Promise<void>;
}) {
  const { showToast } = useShop();
  const [name, setName] = useState(initial?.name ?? '');
  const [collection, setCollection] = useState<CollectionKey>(initial?.collection ?? 'SR FIORA');
  const [price, setPrice] = useState(initial ? String(initial.price) : '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [sizes, setSizes] = useState<string[]>(initial?.sizes ?? []);
  const [colours, setColours] = useState((initial?.colors ?? []).join(', '));
  const [imageUrl, setImageUrl] = useState(initial?.images?.[0] ?? '');
  const [file, setFile] = useState<File | null>(null);
  const [customisable, setCustomisable] = useState(initial?.is_customizable ?? true);
  const [active, setActive] = useState(initial?.is_active ?? true);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const priceNumber = Number(price);
    if (!name.trim()) return showToast('Enter the product name');
    if (!Number.isInteger(priceNumber) || priceNumber < 0) return showToast('Enter the price in whole rupees');
    if (sizes.length === 0) return showToast('Choose at least one size');
    const colourList = Array.from(new Set(colours.split(',').map((c) => c.trim()).filter(Boolean)));

    setBusy(true);
    try {
      let images = imageUrl.trim() ? [imageUrl.trim()] : [];
      if (file) images = [await uploadProductImage(file)];

      const payload = {
        collection,
        name: name.trim(),
        description: description.trim(),
        price: priceNumber,
        images,
        sizes,
        colors: colourList,
        is_customizable: customisable,
        is_active: active,
      };

      let productId = initial?.id ?? '';
      if (initial) {
        const { error } = await supabase.from('products').update(payload).eq('id', initial.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from('products')
          .insert({ ...payload, sort_order: 999 })
          .select('id')
          .single();
        if (error || !data) throw error ?? new Error('Could not add the product');
        productId = (data as { id: string }).id;
      }

      // Stock records follow the sizes and colours. Existing quantities are kept.
      const keys = colourList.length ? colourList : [''];
      const wanted = sizes.flatMap((s) => keys.map((c) => ({ product_id: productId, size: s, color: c, quantity: 0 })));
      const obsolete = existingStock.filter(
        (r) => r.product_id === productId && !wanted.some((w) => w.size === r.size && w.color === r.color)
      );
      await Promise.all(
        obsolete.map((r) =>
          supabase.from('product_stock').delete().eq('product_id', r.product_id).eq('size', r.size).eq('color', r.color)
        )
      );
      const { error: stockError } = await supabase
        .from('product_stock')
        .upsert(wanted, { onConflict: 'product_id,size,color', ignoreDuplicates: true });
      if (stockError) throw stockError;

      showToast(initial ? 'Product updated' : 'Product added. Set its stock in the Stock tab.');
      await onSaved();
    } catch (err) {
      showToast(errorText(err, 'Could not save the product'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title={initial ? `Edit ${initial.name}` : 'Add a product'}>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-[11px] uppercase tracking-widest2 text-ink-500 sm:col-span-2">
          Product name
          <input className={fieldClass} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="block text-[11px] uppercase tracking-widest2 text-ink-500">
          Category
          <select className={fieldClass} value={collection} onChange={(e) => setCollection(e.target.value as CollectionKey)}>
            {COLLECTIONS.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-[11px] uppercase tracking-widest2 text-ink-500">
          Price (₹)
          <input type="number" min={0} step={1} className={fieldClass} value={price} onChange={(e) => setPrice(e.target.value)} />
        </label>
        <label className="block text-[11px] uppercase tracking-widest2 text-ink-500 sm:col-span-2">
          Colours (comma separated, optional)
          <input className={fieldClass} value={colours} onChange={(e) => setColours(e.target.value)} placeholder="Ivory, Sage, Wine" />
        </label>
        <label className="block text-[11px] uppercase tracking-widest2 text-ink-500 sm:col-span-2">
          Description
          <textarea
            rows={3}
            className="mt-1.5 w-full rounded-sm border border-ink-200 bg-taupe px-3 py-2 text-sm"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <div className="sm:col-span-2">
          <p className="text-[11px] uppercase tracking-widest2 text-ink-500">Product image</p>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
            {(file || imageUrl) && (
              <img
                src={file ? URL.createObjectURL(file) : imageUrl}
                alt=""
                className="h-20 w-16 rounded-sm object-cover"
              />
            )}
            <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-sm" />
          </div>
          <input
            className={`${fieldClass} mt-3`}
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="…or paste an image link (https://…)"
          />
        </div>
      </div>

      <div className="mt-6">
        <p className="text-[11px] uppercase tracking-widest2 text-ink-500">Sizes offered</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {SIZE_ORDER.map((s) => {
            const on = sizes.includes(s);
            return (
              <button
                key={s}
                type="button"
                onClick={() => setSizes((list) => (on ? list.filter((x) => x !== s) : [...list, s]))}
                className={`h-10 w-14 rounded-sm border text-sm transition-colors ${
                  on ? 'border-ink-950 bg-ink-950 text-ivory' : 'border-ink-200 text-ink-600 hover:border-ink-950'
                }`}
              >
                {s}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-6 text-sm text-ink-700">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={customisable} onChange={(e) => setCustomisable(e.target.checked)} />
          Available in the studio
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
          Shown in the store
        </label>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <button onClick={() => void save()} disabled={busy} className="btn-gold px-6">
          {busy ? 'Saving…' : initial ? 'Save changes' : 'Add product'}
        </button>
        <button onClick={onCancel} className="btn-ghost">
          Cancel
        </button>
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------------ stock */

function StockTab({
  products,
  stockRows,
  onChanged,
}: {
  products: Product[];
  stockRows: StockRow[];
  onChanged: () => Promise<void>;
}) {
  const quantities = useMemo(() => {
    const map: Record<string, number> = {};
    stockRows.forEach((r) => {
      map[cellKey(r.product_id, r.size, r.color)] = r.quantity;
    });
    return map;
  }, [stockRows]);

  if (products.length === 0) {
    return <EmptyState title="No products yet" text="Add a product first, then set its stock here." />;
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-ink-500">
        Enter the pieces you have for each size{' '}
        {products.some((p) => p.colors?.length) ? 'and colour' : ''}, then click Update stock. A size at 0 is
        marked sold out on the website. Stock can never go below zero.
      </p>
      {products.map((p) => (
        <StockCard key={p.id} product={p} quantities={quantities} onSaved={onChanged} />
      ))}
    </div>
  );
}

function StockCard({
  product,
  quantities,
  onSaved,
}: {
  product: Product;
  quantities: Record<string, number>;
  onSaved: () => Promise<void>;
}) {
  const { showToast } = useShop();
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const keys = colourKeys(product);

  const current = (size: string, colour: string) => {
    const k = cellKey(product.id, size, colour);
    if (draft[k] !== undefined) return draft[k];
    return String(quantities[k] ?? 0);
  };

  const total = keys.reduce(
    (sum, c) => sum + (product.sizes ?? []).reduce((s, size) => s + Number(current(size, c) || 0), 0),
    0
  );
  const tone = total === 0 ? 'out' : total <= LOW_STOCK ? 'low' : 'in';
  const label = total === 0 ? 'Out of stock' : total <= LOW_STOCK ? `Low stock · ${total}` : `In stock · ${total}`;

  const save = async () => {
    const changes: { product_id: string; size: string; color: string; quantity: number }[] = [];
    for (const c of keys) {
      for (const size of product.sizes ?? []) {
        const k = cellKey(product.id, size, c);
        if (draft[k] === undefined) continue;
        const n = Number(draft[k]);
        if (draft[k].trim() === '' || !Number.isInteger(n) || n < 0) {
          return showToast(`Enter a whole number, 0 or more, for ${product.name} (${size})`);
        }
        if (quantities[k] !== n) changes.push({ product_id: product.id, size, color: c, quantity: n });
      }
    }
    if (changes.length === 0) return showToast('No stock changes to update');

    setBusy(true);
    const { error } = await supabase
      .from('product_stock')
      .upsert(changes, { onConflict: 'product_id,size,color' });
    setBusy(false);
    if (error) return showToast(errorText(error, 'Could not update the stock. Please try again.'));
    setDraft({});
    showToast(`Stock updated for ${product.name}`);
    await onSaved();
  };

  return (
    <div className="card p-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-display text-xl font-medium text-ink-950">{product.name}</p>
          <p className="text-[11px] uppercase tracking-widest2 text-ink-400">
            {product.collection}
            {!product.is_active && ' · hidden from store'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Pill tone={tone}>{label}</Pill>
          <button onClick={() => void save()} disabled={busy} className="btn-gold px-5 py-2.5 text-[11px]">
            {busy ? 'Updating…' : 'Update stock'}
          </button>
        </div>
      </div>

      {!product.sizes?.length ? (
        <p className="mt-4 text-sm text-ink-500">This product has no sizes. Edit it in the Products tab.</p>
      ) : (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-widest2 text-ink-400">
                <th className="py-2 pr-3 font-normal">Colour</th>
                {product.sizes.map((s) => (
                  <th key={s} className="px-1 py-2 text-center font-normal">
                    {s}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {keys.map((c) => (
                <tr key={c || 'all'} className="border-t border-ink-100">
                  <td className="py-2 pr-3 text-ink-900">{c || 'All colours'}</td>
                  {product.sizes.map((s) => {
                    const k = cellKey(product.id, s, c);
                    const changed = draft[k] !== undefined && Number(draft[k]) !== quantities[k];
                    const zero = Number(current(s, c)) === 0;
                    return (
                      <td key={s} className="px-1 py-2">
                        <input
                          type="number"
                          min={0}
                          step={1}
                          inputMode="numeric"
                          value={current(s, c)}
                          onChange={(e) => setDraft((d) => ({ ...d, [k]: e.target.value }))}
                          aria-label={`${product.name} ${c} size ${s} stock`}
                          className={`h-10 w-full min-w-[56px] rounded-sm border bg-taupe px-2 text-center text-sm ${
                            changed ? 'border-gold-500' : zero ? 'border-wine-100 text-wine-600' : 'border-ink-200'
                          }`}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ profile */

function ProfileTab() {
  const { user, session, showToast } = useShop();
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!session) return;
    supabase
      .from('sellers')
      .select('display_name')
      .eq('user_id', session.user.id)
      .maybeSingle()
      .then(({ data }) => setDisplayName((data as { display_name?: string } | null)?.display_name ?? ''));
  }, [session]);

  const changePassword = async () => {
    if (password.length < 8) return showToast('Use at least 8 characters for the password');
    if (password !== confirm) return showToast('The two passwords do not match');
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return showToast(errorText(error, 'Could not change the password'));
    setPassword('');
    setConfirm('');
    showToast('Password changed');
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="Seller profile">
        <dl className="space-y-4 text-sm">
          <div>
            <dt className="label-caps">Email</dt>
            <dd className="mt-1 text-ink-900">{user?.email ?? '—'}</dd>
          </div>
          <div>
            <dt className="label-caps">Display name</dt>
            <dd className="mt-1 text-ink-900">{displayName || 'SR Seller'}</dd>
          </div>
          <div>
            <dt className="label-caps">Role</dt>
            <dd className="mt-1 text-ink-900">Seller</dd>
          </div>
        </dl>
      </Panel>

      <Panel title="Change password">
        <div className="space-y-4">
          <label className="block text-[11px] uppercase tracking-widest2 text-ink-500">
            New password
            <input type="password" className={fieldClass} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
          </label>
          <label className="block text-[11px] uppercase tracking-widest2 text-ink-500">
            Confirm new password
            <input type="password" className={fieldClass} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
          </label>
          <button onClick={() => void changePassword()} disabled={busy} className="btn-gold px-5">
            {busy ? 'Saving…' : 'Change password'}
          </button>
        </div>
      </Panel>
    </div>
  );
}
