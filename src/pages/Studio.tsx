import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Bookmark, Eye, ShoppingBag } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { fetchCustomizableProducts, fetchProduct } from '@/lib/catalog';
import { useShop } from '@/context/ShopContext';
import { StudioProvider, selectionToRow, useStudio } from '@/context/StudioContext';
import Mannequin2dPreview from '@/components/studio/Mannequin2dPreview';
import MaterialGallery from '@/components/studio/MaterialGallery';
import CatalogueStudio from '@/components/studio/CatalogueStudio';
import { isCatalogueCollection } from '@/lib/catalogue';
import DesignGallery from '@/components/studio/DesignGallery';
import ProductArt from '@/components/ProductArt';
import { selectionFromRow } from '@/lib/studioLook';
import {
  COLLECTIONS,
  SIZE_ORDER,
  formatINR,
  type CollectionKey,
  type Customization,
  type Product,
} from '@/lib/types';

/** The studio is for SR AVELLE only. Other collections are bought as shown, with no customization. */
const STUDIO_COLLECTION: CollectionKey = 'SR AVELLE';
const COLLECTION_KEYS: CollectionKey[] = [STUDIO_COLLECTION];

function PiecePicker({ products, loading }: { products: Product[]; loading: boolean }) {
  const { collection, setCollection, productId, setProductId } = useStudio();

  return (
    <section>
      <div className="mb-4">
        <h3 className="font-display text-2xl font-medium text-ivory">Choose your fabric and piece</h3>
        <p className="mt-1 text-xs text-taupe">Pick a piece, then choose its fabric and details.</p>
      </div>
      <div className="mb-5 flex flex-wrap gap-1.5">
        {COLLECTIONS.filter((c) => c.key === STUDIO_COLLECTION).map((c) => (
          <button
            key={c.key}
            onClick={() => c.key !== collection && setCollection(c.key)}
            className={`rounded-full border px-4 py-1.5 text-[11px] uppercase tracking-widest2 transition-colors ${
              collection === c.key
                ? 'border-gold-400 bg-gold-400 text-mocha'
                : 'border-caramel/50 text-taupe hover:border-ivory hover:text-ivory'
            }`}
          >
            {c.label} · {c.tagline}
          </button>
        ))}
      </div>
      {loading ? (
        <div className="animate-shimmer h-32 rounded-sm" />
      ) : products.length === 0 ? null : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {products.map((p) => (
            <button
              key={p.id}
              onClick={() => setProductId(p.id)}
              className={`card overflow-hidden text-left transition-all ${
                productId === p.id ? 'ring-2 ring-gold-500' : 'hover:shadow-md'
              }`}
            >
              <div className="aspect-[4/5] w-full overflow-hidden bg-warm">
                {p.images?.[0] ? (
                  <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover" />
                ) : (
                  <ProductArt product={p} />
                )}
              </div>
              <div className="p-2.5">
                <p className="truncate font-display text-sm font-medium text-ink-950">{p.name}</p>
                <p className="text-[11px] text-ink-500">{formatINR(p.price)}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function StudioInner() {
  const {
    selection,
    setSize,
    reset,
    summary,
    collection,
    setCollection,
    productId,
    setProductId,
    loadSelection,
  } = useStudio();
  const { session, authReady, showToast, addToCart } = useShop();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [busy, setBusy] = useState<'save' | 'bag' | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [pending, setPending] = useState<Product | null>(null);
  const initialised = useRef(false);

  const productParam = params.get('product');
  const designParam = params.get('design');
  const sizeParam = params.get('size');

  // Load the piece / saved design the page was opened with (once).
  useEffect(() => {
    if (initialised.current) return;
    if (designParam && !authReady) return;
    initialised.current = true;

    const applyProduct = async (id: string) => {
      const p = await fetchProduct(id).catch(() => null);
      if (p) {
        setCollection(p.collection);
        setProductId(p.id);
        setPending(p);
      }
    };

    if (designParam && session) {
      supabase
        .from('customizations')
        .select('*')
        .eq('id', designParam)
        .maybeSingle()
        .then(async ({ data }) => {
          if (!data) return;
          const row = data as unknown as Customization;
          loadSelection(selectionFromRow(row));
          if (row.product_id) await applyProduct(row.product_id);
          else if (row.collection) setCollection(row.collection);
          showToast('Design loaded');
        });
    } else if (productParam) {
      void applyProduct(productParam).then(() => {
        if (sizeParam) setSize(sizeParam);
      });
    } else {
      const c = params.get('collection') as CollectionKey | null;
      if (c && COLLECTION_KEYS.includes(c)) setCollection(c);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, session]);

  useEffect(() => {
    let active = true;
    setLoadingProducts(true);
    fetchCustomizableProducts(collection)
      .then((list) => {
        if (!active) return;
        setProducts(list);
        setLoadingProducts(false);
      })
      .catch(() => {
        if (!active) return;
        setProducts([]);
        setLoadingProducts(false);
      });
    return () => {
      active = false;
    };
  }, [collection]);

  // Default to the first piece when nothing has been chosen.
  useEffect(() => {
    if (!loadingProducts && !productId && products.length && !productParam && !designParam) {
      setProductId(products[0].id);
    }
  }, [loadingProducts, productId, products, productParam, designParam, setProductId]);

  const selectedProduct =
    products.find((p) => p.id === productId) ?? (pending?.id === productId ? pending : null);

  const requireSession = (): boolean => {
    if (session) return true;
    showToast('Sign in to continue');
    const next = productId ? `/studio?product=${productId}` : '/studio';
    navigate(`/auth?next=${encodeURIComponent(next)}`);
    return false;
  };

  const insertCustomization = async (title: string, withProduct: boolean) => {
    const row = selectionToRow(
      selection,
      title,
      withProduct ? productId : null,
      collection
    );
    return supabase.from('customizations').insert(row).select('id').single();
  };

  const saveDesign = async () => {
    if (!requireSession()) return;
    setBusy('save');
    const title = `${selectedProduct?.name ?? collection} — ${new Date().toLocaleDateString('en-IN')}`;
    const { error } = await insertCustomization(title, true);
    setBusy(null);
    if (error) showToast('Could not save the design — please try again');
    else showToast('Design saved to your account');
  };

  const addToBag = async () => {
    if (!selectedProduct) {
      showToast('Choose a piece to customize first');
      return;
    }
    if (!selection.size) {
      showToast('Please choose a size');
      return;
    }
    if (!requireSession()) return;
    setBusy('bag');
    const { data, error } = await insertCustomization(`${selectedProduct.name} — custom`, true);
    if (error || !data) {
      setBusy(null);
      showToast('Could not save your design — please try again');
      return;
    }
    const res = await addToCart({
      productId: selectedProduct.id,
      size: selection.size,
      quantity: 1,
      customizationId: (data as { id: string }).id,
    });
    setBusy(null);
    if (res.error) showToast(res.error);
    else navigate('/cart');
  };

  return (
    <div className="container-page py-10">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="label-caps text-taupe">Customization Studio</p>
          <h1 className="mt-1 font-display text-4xl font-medium text-ivory">Design your piece</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-taupe">
            Choose a piece, a fabric and your design details. The mannequin stays fixed while the
            garment changes live in the preview, from front, side and back.
          </p>
        </div>
        <button onClick={reset} className="btn-ghost self-start md:self-auto">
          Clear all
        </button>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(320px,440px)_1fr]">
        {/* Preview column */}
        <div className="lg:sticky lg:top-32 lg:self-start">
          <div className="card p-4">
            <div className="mb-4 flex items-center gap-1.5 text-[11px] uppercase tracking-widest2 text-ink-500">
              <Eye size={13} /> Preview
            </div>
            <div className="h-[560px]">
              <Mannequin2dPreview />
            </div>

            <div className="mt-4 border-t border-ink-100 pt-4">
              <p className="label-caps">Size (standard XS–XXXL)</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {SIZE_ORDER.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSize(selection.size === s ? null : s)}
                    className={`h-9 w-11 rounded-sm border text-xs transition-colors ${
                      selection.size === s
                        ? 'border-gold-400 bg-gold-400 text-mocha'
                        : 'border-caramel/60 text-mocha hover:bg-beige'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 border-t border-ink-100 pt-4">
              <p className="label-caps">Your selections</p>
              <ul className="mt-2 space-y-1.5">
                {summary.map((line) => (
                  <li key={line.label} className="flex items-baseline justify-between gap-3 text-xs">
                    <span className="text-ink-400">{line.label}</span>
                    <span
                      className={`text-right ${
                        line.status === 'selected' ? 'font-medium text-ink-800' : 'italic text-ink-400'
                      }`}
                    >
                      {line.value}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4 border-t border-ink-100 pt-4">
              <div className="flex items-baseline justify-between">
                <p className="text-xs text-ink-500">{selectedProduct?.name ?? 'No piece selected'}</p>
                <p className="font-display text-2xl text-ink-950">
                  {selectedProduct ? formatINR(selectedProduct.price) : '—'}
                </p>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  onClick={() => void saveDesign()}
                  disabled={busy !== null}
                  className="btn-outline px-3"
                >
                  <Bookmark size={15} /> {busy === 'save' ? 'Saving…' : 'Save'}
                </button>
                <button
                  onClick={() => void addToBag()}
                  disabled={busy !== null}
                  className="btn-gold px-3"
                >
                  <ShoppingBag size={15} /> {busy === 'bag' ? 'Adding…' : 'Add to bag'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Selection column */}
        <div className="space-y-12">
          <PiecePicker products={products} loading={loadingProducts} />
          {isCatalogueCollection(collection) ? (
            <div className="border-t border-ink-100 pt-10">
              <CatalogueStudio product={selectedProduct} />
            </div>
          ) : (
            <>
              <div className="border-t border-ink-100 pt-10">
                <MaterialGallery />
              </div>
              <div className="border-t border-ink-100 pt-10">
                <DesignGallery collection={collection} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Studio() {
  const [params] = useSearchParams();
  const c = params.get('collection') as CollectionKey | null;
  const initial = c && COLLECTION_KEYS.includes(c) ? c : STUDIO_COLLECTION;
  return (
    <StudioProvider initialCollection={initial}>
      <StudioInner />
    </StudioProvider>
  );
}
