import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useShop } from '@/context/ShopContext';
import { supabase } from '@/lib/supabase';
import { uploadPhoto } from '@/lib/catalogue';
import { DESIGN_COLLECTIONS, MATERIAL_ORDER, type DesignCollection, type MaterialId } from '@/lib/fioraCatalog';
import { Panel, EmptyState } from '@/components/dashboard/DashboardShell';

/**
 * Seller tool: SR FIORA products.
 * Each product is one photograph, shown to customers as it is. Products belong to a design, and
 * designs belong to a fabric type (Viscose, Satin or Crepe).
 */

interface DesignRow {
  id: string;
  material: MaterialId;
  name: string;
  sort_order: number;
  is_active: boolean;
}
interface ProductRow {
  id: string;
  design_id: string;
  name: string;
  image_url: string;
  sort_order: number;
  is_active: boolean;
  product_id: string | null;
}

const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

const NEW_DESIGN = '__new__';
const fieldClass =
  'mt-1.5 h-11 w-full rounded-sm border border-ink-200 bg-taupe px-3 text-sm text-ink-900 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500';

function errorText(err: unknown, fallback: string) {
  return (err as { message?: string })?.message || fallback;
}

export default function FioraDesignsManager() {
  const { showToast } = useShop();
  const [collection, setCollection] = useState<DesignCollection>('SR FIORA');
  const [material, setMaterial] = useState<MaterialId>('viscose');
  const [designs, setDesigns] = useState<DesignRow[]>([]);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [designChoice, setDesignChoice] = useState<string>(NEW_DESIGN);
  const [newDesignName, setNewDesignName] = useState('');
  const [productName, setProductName] = useState('');
  const [priceMin, setPriceMin] = useState('');
  const [priceMax, setPriceMax] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const [d, p] = await Promise.all([
      supabase.from('fiora_designs').select('id, material, name, sort_order, is_active').eq('collection', collection).eq('material', material).order('sort_order').order('name'),
      supabase.from('fiora_products').select('id, design_id, name, image_url, sort_order, is_active, product_id').order('sort_order').order('name'),
    ]);
    if (d.error || p.error) showToast(errorText(d.error ?? p.error, 'Could not load the products'));
    const ds = (d.data ?? []) as DesignRow[];
    setDesigns(ds);
    setProducts(((p.data ?? []) as ProductRow[]).filter((x) => ds.some((dd) => dd.id === x.design_id)));
    setDesignChoice(ds.length > 0 ? ds[0].id : NEW_DESIGN);
    setLoading(false);
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collection, material]);

  const addProduct = async () => {
    if (!productName.trim()) return showToast('Enter the product name, for example Navy Astral Frock');
    if (!photo) return showToast('Add the product photograph');
    const min = Number(priceMin);
    const max = priceMax.trim() === '' ? min : Number(priceMax);
    if (!Number.isInteger(min) || min <= 0) return showToast('Enter the lower price in whole rupees');
    if (!Number.isInteger(max) || max < min) return showToast('The higher price must be whole rupees and not less than the lower price');
    const creatingDesign = designChoice === NEW_DESIGN;
    if (creatingDesign && !newDesignName.trim()) return showToast('Enter a name for the new design, for example Design 04');

    setBusy(true);
    try {
      let designId = designChoice;
      if (creatingDesign) {
        const { data, error } = await supabase
          .from('fiora_designs')
          .insert({ collection, material, name: newDesignName.trim(), sort_order: designs.length + 1 })
          .select('id')
          .single();
        if (error) throw error;
        designId = data.id as string;
      }
      const image_url = await uploadPhoto('studio-catalogue', photo);

      // The sellable product: the customer's bag and checkout use this row.
      const { data: created, error: productError } = await supabase
        .from('products')
        .insert({
          collection,
          fabric: material,
          name: productName.trim(),
          description: '',
          price: min,
          price_max: max > min ? max : null,
          images: [image_url],
          sizes: ALL_SIZES,
          is_active: true,
          sort_order: products.length + 1,
        })
        .select('id')
        .single();
      if (productError) throw productError;

      // The design photograph that links to it.
      const productsInDesign = products.filter((p) => p.design_id === designId).length;
      const { error } = await supabase.from('fiora_products').insert({
        design_id: designId,
        name: productName.trim(),
        image_url,
        sort_order: productsInDesign + 1,
        product_id: created.id as string,
      });
      if (error) throw error;
      setPriceMin('');
      setPriceMax('');
      setProductName('');
      setNewDesignName('');
      setPhoto(null);
      showToast('Product added');
      await load();
    } catch (err) {
      showToast(errorText(err, 'Could not add the product'));
    } finally {
      setBusy(false);
    }
  };

  // Hiding a design also takes its products off sale, and showing it puts them back.
  const toggleDesign = async (d: DesignRow) => {
    const next = !d.is_active;
    const { error } = await supabase.from('fiora_designs').update({ is_active: next }).eq('id', d.id);
    if (error) return showToast(errorText(error, 'Could not change it'));
    const linked = products.filter((p) => p.design_id === d.id && p.product_id).map((p) => p.product_id as string);
    if (linked.length) {
      const { error: pErr } = await supabase.from('products').update({ is_active: next }).in('id', linked);
      if (pErr) return showToast(errorText(pErr, 'Could not change the products'));
    }
    await load();
  };

  // Deleting a product takes it off sale and removes its photograph from the design.
  const removeProduct = async (p: ProductRow) => {
    const { error } = await supabase.from('fiora_products').delete().eq('id', p.id);
    setConfirm(null);
    if (error) return showToast(errorText(error, 'Could not delete the product'));
    if (p.product_id) await supabase.from('products').update({ is_active: false }).eq('id', p.product_id);
    showToast('Product deleted');
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-1.5">
        {DESIGN_COLLECTIONS.map((c) => (
          <button
            key={c}
            onClick={() => setCollection(c)}
            className={`rounded-full border px-4 py-1.5 text-[11px] uppercase tracking-widest2 transition-colors ${
              collection === c ? 'border-gold-500 bg-gold-500 text-mocha' : 'border-ink-200 text-ink-600 hover:border-ink-950'
            }`}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {MATERIAL_ORDER.map((id) => (
          <button
            key={id}
            onClick={() => setMaterial(id)}
            className={`rounded-full border px-4 py-1.5 text-[11px] uppercase tracking-widest2 transition-colors ${
              material === id ? 'border-ink-950 bg-ink-950 text-ivory' : 'border-ink-200 text-ink-600 hover:border-ink-950'
            }`}
          >
            SR FIORA · {id}
          </button>
        ))}
      </div>

      <Panel title="Add a product">
        <p className="mb-4 text-sm text-ink-500">
          Each product is one photograph, shown to customers as it is. Add its design, or create a new design.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-[11px] uppercase tracking-widest2 text-ink-500">
            Design
            <select className={fieldClass} value={designChoice} onChange={(e) => setDesignChoice(e.target.value)}>
              {designs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
              <option value={NEW_DESIGN}>+ New design</option>
            </select>
          </label>
          {designChoice === NEW_DESIGN && (
            <label className="block text-[11px] uppercase tracking-widest2 text-ink-500">
              New design name
              <input className={fieldClass} value={newDesignName} onChange={(e) => setNewDesignName(e.target.value)} placeholder={`Design ${designs.length + 1}`} />
            </label>
          )}
          <label className="block text-[11px] uppercase tracking-widest2 text-ink-500">
            Product name
            <input className={fieldClass} value={productName} onChange={(e) => setProductName(e.target.value)} placeholder="Navy Astral Frock" />
          </label>
          <label className="block text-[11px] uppercase tracking-widest2 text-ink-500">
            Lower price (₹)
            <input type="number" min={1} step={1} className={fieldClass} value={priceMin} onChange={(e) => setPriceMin(e.target.value)} placeholder="2295" />
          </label>
          <label className="block text-[11px] uppercase tracking-widest2 text-ink-500">
            Higher price (₹, leave empty if fixed)
            <input type="number" min={1} step={1} className={fieldClass} value={priceMax} onChange={(e) => setPriceMax(e.target.value)} placeholder="2544" />
          </label>
          <label className="block text-[11px] uppercase tracking-widest2 text-ink-500">
            Product photograph (JPG or PNG)
            <input type="file" accept="image/jpeg,image/png,image/webp" className="mt-1.5 block text-sm" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
          </label>
        </div>
        <div className="mt-5">
          <button onClick={() => void addProduct()} disabled={busy} className="btn-gold px-5">
            <Plus size={15} /> {busy ? 'Saving…' : 'Add product'}
          </button>
        </div>
      </Panel>

      {loading ? (
        <div className="animate-shimmer h-40 rounded-sm" />
      ) : designs.length === 0 ? (
        <EmptyState title={`No ${material} designs yet`} text="Add the first product above." />
      ) : (
        designs.map((d) => {
          const list = products.filter((p) => p.design_id === d.id);
          return (
            <section key={d.id} className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="font-display text-xl text-ink-950">
                  {d.name} <span className="text-sm text-ink-500">· {list.length} {list.length === 1 ? 'product' : 'products'}</span>
                  {!d.is_active && <span className="ml-2 text-xs text-wine-600">Hidden</span>}
                </p>
                <button onClick={() => void toggleDesign(d)} className="text-xs text-ink-600 hover:text-ink-950">
                  {d.is_active ? 'Hide design' : 'Show design'}
                </button>
              </div>
              {list.length === 0 ? (
                <p className="text-sm text-ink-500">No products in this design yet.</p>
              ) : (
                <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                  {list.map((p) => (
                    <li key={p.id} className="text-sm">
                      <div className="aspect-[4/5] overflow-hidden rounded-sm bg-warm">
                        <img src={p.image_url} alt={p.name} className="h-full w-full object-contain" />
                      </div>
                      <p className="mt-2 truncate text-ink-900">{p.name}</p>
                      <div className="mt-1 flex justify-end text-[11px]">
                        {confirm === p.id ? (
                          <button onClick={() => void removeProduct(p)} className="text-wine-600">
                            Confirm delete
                          </button>
                        ) : (
                          <button onClick={() => setConfirm(p.id)} className="inline-flex items-center gap-1 text-ink-400 hover:text-wine-600">
                            <Trash2 size={12} /> Delete
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })
      )}
    </div>
  );
}
