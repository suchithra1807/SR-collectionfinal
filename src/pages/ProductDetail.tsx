import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Heart, Package, Scissors, ShoppingBag, Zap } from 'lucide-react';
import { fetchProduct } from '@/lib/catalog';
import { supabase } from '@/lib/supabase';
import { formatINR, priceLabel, COLLECTIONS, type Product } from '@/lib/types';
import { hasLiningOption } from '@/lib/lining';
import { fetchPriceBreakdown, type PriceBreakdown } from '@/lib/pricing';
import PriceBreakdownCard from '@/components/PriceBreakdownCard';
import LiningChoice from '@/components/LiningChoice';
import { useShop } from '@/context/ShopContext';
import ProductArt from '@/components/ProductArt';
import ShareButton from '@/components/ShareButton';
import RestockAlert from '@/components/RestockAlert';
import { productLink } from '@/lib/share';

/** Only SR AVELLE pieces are customised. Every other collection is bought as shown. */
const CUSTOMISABLE_COLLECTION = 'SR AVELLE';

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart, wishlistIds, toggleWishlist, showToast, session } = useShop();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [size, setSize] = useState<string | null>(null);
  const [busy, setBusy] = useState<'bag' | 'buy' | null>(null);
  const [view, setView] = useState<'front' | 'back'>('front');
  const [activeImage, setActiveImage] = useState(0);
  const [lining, setLining] = useState<boolean | null>(null);
  const [breakdown, setBreakdown] = useState<PriceBreakdown | null>(null);
  const [liningAmount, setLiningAmount] = useState(0);
  const [availability, setAvailability] = useState<Record<string, { quantity: number; tracked: boolean }>>({});

  useEffect(() => {
    setLoading(true);
    setActiveImage(0);
    setSize(null);
    setLining(null);
    if (!id) return;
    fetchProduct(id)
      .then((p) => setProduct(p))
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [id]);

  // Live size availability from the shared database (sizes only, no seller data).
  useEffect(() => {
    if (!product?.id) return;
    supabase.rpc('product_size_availability', { p_product_id: product.id }).then(({ data }) => {
      const map: Record<string, { quantity: number; tracked: boolean }> = {};
      ((data ?? []) as { size: string; quantity: number; tracked: boolean }[]).forEach((r) => {
        map[r.size] = { quantity: r.quantity, tracked: r.tracked };
      });
      setAvailability(map);
    });
  }, [product?.id]);

  const soldOut = (s: string) => availability[s]?.tracked === true && availability[s].quantity <= 0;

  const liningApplies = !!product && hasLiningOption(product.collection);

  // The price for the chosen size, from the pricing chart in the database.
  useEffect(() => {
    if (!product || !size) {
      setBreakdown(null);
      return;
    }
    let active = true;
    fetchPriceBreakdown(product.id, size, liningApplies && lining === true).then((b) => active && setBreakdown(b));
    return () => {
      active = false;
    };
  }, [product, size, lining, liningApplies]);

  // The lining amount for this piece, shown next to the lining choice.
  useEffect(() => {
    if (!product || !size || !liningApplies) {
      setLiningAmount(0);
      return;
    }
    let active = true;
    fetchPriceBreakdown(product.id, size, true).then((b) => active && setLiningAmount(b?.lining ?? 0));
    return () => {
      active = false;
    };
  }, [product, size, liningApplies]);

  if (loading) {
    return (
      <div className="container-page grid gap-10 py-16 lg:grid-cols-2">
        <div className="animate-shimmer aspect-[4/5] rounded-sm" />
        <div className="animate-shimmer h-96 rounded-sm" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="font-display text-3xl">Piece not found</h1>
        <Link to="/shop" className="btn-primary mt-6">
          Back to boutique
        </Link>
      </div>
    );
  }

  const images = product.images ?? [];
  const saved = wishlistIds.has(product.id);
  const collection = COLLECTIONS.find((c) => c.key === product.collection);
  const isAvelle = product.collection === CUSTOMISABLE_COLLECTION;
  const isMotherDaughter = product.collection === 'MOTHER & DAUGHTER';
  const hasRange = product.price_max != null && product.price_max > product.price;


  /** Adds to the bag. Returns true when the item is in the bag. */
  const addItem = async (kind: 'bag' | 'buy'): Promise<boolean> => {
    if (!size) {
      showToast('Please choose a size first');
      return false;
    }
    if (soldOut(size)) {
      showToast('This size is sold out');
      return false;
    }
    if (liningApplies && lining === null) {
      showToast('Please choose with or without lining');
      return false;
    }
    setBusy(kind);
    const { error } = await addToCart({
      productId: product.id,
      size,
      quantity: 1,
      customizationId: null,
      lining: liningApplies && lining === true,
    });
    setBusy(null);
    if (error) {
      showToast(error);
      if (!session) navigate(`/auth?next=${encodeURIComponent(`/product/${product.id}`)}`);
      return false;
    }
    return true;
  };

  const handleAddToBag = async () => {
    await addItem('bag');
  };

  const handleBuyNow = async () => {
    if (await addItem('buy')) navigate('/checkout');
  };

  const openStudio = () => {
    const q = new URLSearchParams({ product: product.id });
    if (size) q.set('size', size);
    navigate(`/studio?${q.toString()}`);
  };

  return (
    <div className="container-page py-12">
      <nav className="text-xs text-taupe">
        <Link to="/shop" className="hover:text-gold-600">
          Boutique
        </Link>
        <span className="mx-2">/</span>
        <Link to={`/shop?collection=${encodeURIComponent(product.collection)}`} className="hover:text-gold-600">
          {product.collection}
        </Link>
      </nav>

      <div className="mt-6 grid items-start gap-12 lg:grid-cols-2">
        {/* Whole photograph, never cropped */}
        <div>
          <div className="flex items-center justify-center overflow-hidden rounded-sm bg-warm">
            {images[activeImage] ? (
              <img
                src={images[activeImage]}
                alt={product.name}
                className="max-h-[80vh] w-full object-contain"
              />
            ) : (
              <div className="aspect-[3/4] w-full">
                <ProductArt product={product} view={view} />
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {images.map((src, i) => (
                <button
                  key={src}
                  onClick={() => setActiveImage(i)}
                  aria-label={`Photo ${i + 1}`}
                  className={`h-20 w-16 shrink-0 overflow-hidden rounded-sm border bg-warm ${
                    i === activeImage ? 'border-gold-500' : 'border-transparent'
                  }`}
                >
                  <img src={src} alt="" className="h-full w-full object-contain" />
                </button>
              ))}
            </div>
          )}

          {images.length === 0 && (
            <div className="mt-3 flex items-center justify-between">
              <div className="flex gap-1 rounded-sm border border-ink-200 p-0.5">
                {(['front', 'back'] as const).map((v) => (
                  <button
                    key={v}
                    onClick={() => setView(v)}
                    className={`px-4 py-1.5 text-[11px] uppercase tracking-widest2 transition-colors ${
                      view === v ? 'bg-caramel text-mocha border-caramel' : 'text-ink-500 hover:text-ink-950'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <span className="text-[10px] uppercase tracking-widest2 text-taupe">Illustrated preview</span>
            </div>
          )}
        </div>

        <div>
          <p className="label-caps">{collection?.tagline}</p>
          <h1 className="mt-2 font-display text-4xl font-medium text-ivory">{product.name}</h1>
          <p className="mt-3 text-2xl font-medium text-ivory">{breakdown ? formatINR(breakdown.total) : priceLabel(product)}</p>
          {hasRange && (
            <p className="mt-1 text-xs text-taupe">Price range. The final amount is shown at checkout.</p>
          )}
          {product.description && <p className="mt-6 leading-relaxed text-beige">{product.description}</p>}

          {isAvelle && (
            <div className="mt-6 rounded-sm border border-sage-100 bg-sage-100/50 p-4 text-sm text-sage-700">
              Includes material, standard customization and standard sizes XS–XXXL for ₹1,299.
              Delivery charges are additional at checkout.
            </div>
          )}
          {isMotherDaughter && (
            <div className="mt-6 rounded-sm border border-gold-200 bg-beige p-4 text-sm text-gold-800">
              From the Mother & Daughter collection — a dedicated twinning line kept separate from all other SR
              collections.
            </div>
          )}

          <div className="mt-8">
            <p className="label-caps">Select size</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {product.sizes.map((s) => (
                <button
                  key={s}
                  onClick={() => setSize(s)}
                  title={soldOut(s) ? 'Sold out' : undefined}
                  className={`h-10 w-12 rounded-sm border text-sm transition-colors ${
                    size === s
                      ? 'border-gold-400 bg-gold-400 text-mocha'
                      : 'border-caramel/50 text-taupe hover:border-ivory hover:text-ivory'
                  }`}
                >
                  {s}
                  {soldOut(s) && <span className="block text-[9px] uppercase tracking-widest2">Sold out</span>}
                </button>
              ))}
            </div>
          </div>

          {breakdown && (
            <div className="mt-6">
              <PriceBreakdownCard b={breakdown} dressName={product.name} />
            </div>
          )}

          {size && soldOut(size) && (
            <div className="mt-6">
              <RestockAlert productId={product.id} size={size} />
            </div>
          )}

          {liningApplies && (
            <div className="mt-8">
              <LiningChoice value={lining} onChange={setLining} charge={liningAmount} />
            </div>
          )}

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              disabled={busy !== null || (size !== null && soldOut(size))}
              onClick={() => void handleAddToBag()}
              className="btn-primary flex-1"
            >
              <ShoppingBag size={16} /> {busy === 'bag' ? 'Adding…' : 'Add to bag'}
            </button>
            <button
              disabled={busy !== null || (size !== null && soldOut(size))}
              onClick={() => void handleBuyNow()}
              className="btn-gold flex-1"
            >
              <Zap size={16} /> {busy === 'buy' ? 'Please wait…' : 'Buy now'}
            </button>
            <button
              onClick={() => void toggleWishlist(product.id)}
              aria-label="Toggle wishlist"
              className={`btn border px-4 ${saved ? 'border-wine-600 text-wine-600' : 'border-caramel/60 text-beige'}`}
            >
              <Heart size={16} fill={saved ? 'currentColor' : 'none'} />
            </button>
          </div>

          <ShareButton className="mt-4" url={productLink(`/product/${product.id}`)} title={product.name} />

          {isAvelle && product.is_customizable && (
            <button onClick={openStudio} className="btn-outline mt-3 w-full">
              <Scissors size={16} /> Customize in studio
            </button>
          )}

          <div className="mt-10 space-y-4 border-t border-ink-100 pt-8 text-sm text-beige">
            <p className="flex items-start gap-3">
              <Package size={17} strokeWidth={1.5} className="mt-0.5 shrink-0 text-gold-600" />
              Made-to-measure tailoring. Dispatched in 10–14 working days. Delivery charges shown at checkout.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
