import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ShoppingBag, Zap } from 'lucide-react';
import { useShop } from '@/context/ShopContext';
import type { FioraProduct } from '@/lib/fioraCatalog';
import { formatINR } from '@/lib/types';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import ShareButton from '@/components/ShareButton';
import RestockAlert from '@/components/RestockAlert';
import { productLink } from '@/lib/share';
import { fetchPriceBreakdown, type PriceBreakdown } from '@/lib/pricing';
import PriceBreakdownCard from '@/components/PriceBreakdownCard';

const DEFAULT_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

function priceText(p: FioraProduct): string {
  if (p.price == null) return 'Price coming soon';
  if (p.priceMax != null && p.priceMax > p.price) return `${formatINR(p.price)} – ${formatINR(p.priceMax)}`;
  return formatINR(p.price);
}

/**
 * A single SR FIORA product, opened from its design. It shows the whole photograph, the size, and
 * the Add to bag and Buy now actions, on the same page.
 */
export default function FioraProductView({
  product,
  designName,
  collectionLabel = 'SR FIORA',
  onBack,
}: {
  product: FioraProduct;
  designName: string;
  collectionLabel?: string;
  onBack: () => void;
}) {
  const { addToCart, showToast, session } = useShop();
  const navigate = useNavigate();
  const [size, setSize] = useState<string | null>(null);
  const [busy, setBusy] = useState<'bag' | 'buy' | null>(null);
  const [availability, setAvailability] = useState<Record<string, { quantity: number; tracked: boolean }>>({});

  // Live size availability, from the shared database (sizes and counts only).
  useEffect(() => {
    if (!isSupabaseConfigured || !product.productId) return;
    supabase.rpc('product_size_availability', { p_product_id: product.productId }).then(({ data }) => {
      const map: Record<string, { quantity: number; tracked: boolean }> = {};
      ((data ?? []) as { size: string; quantity: number; tracked: boolean }[]).forEach((r) => {
        map[r.size] = { quantity: r.quantity, tracked: r.tracked };
      });
      setAvailability(map);
    });
  }, [product.productId]);

  const soldOut = (s: string) => availability[s]?.tracked === true && availability[s].quantity <= 0;

  // The price for the chosen size, from the pricing chart in the database.
  const [breakdown, setBreakdown] = useState<PriceBreakdown | null>(null);
  useEffect(() => {
    if (!product.productId || !size) {
      setBreakdown(null);
      return;
    }
    let active = true;
    fetchPriceBreakdown(product.productId, size, false).then((b) => active && setBreakdown(b));
    return () => {
      active = false;
    };
  }, [product.productId, size]);

  const sizes = product.sizes.length > 0 ? product.sizes : DEFAULT_SIZES;
  const canBuy = product.productId != null;

  /** Adds the chosen size to the bag. Returns true when it is in the bag. */
  const add = async (kind: 'bag' | 'buy'): Promise<boolean> => {
    if (!canBuy || !product.productId) {
      showToast('This piece is not available to buy yet. Please check back soon.');
      return false;
    }
    if (!size) {
      showToast('Please choose a size first');
      return false;
    }
    if (soldOut(size)) {
      showToast('This size is sold out. Ask to be notified when it is back.');
      return false;
    }
    setBusy(kind);
    const { error } = await addToCart({
      productId: product.productId,
      size,
      quantity: 1,
      customizationId: null,
      lining: false,
    });
    setBusy(null);
    if (error) {
      showToast(error);
      if (!session) navigate(`/auth?next=${encodeURIComponent('/shop?collection=SR%20FIORA')}`);
      return false;
    }
    return true;
  };

  return (
    <section aria-label={product.name}>
      <button onClick={onBack} className="mb-6 inline-flex items-center gap-2 text-xs uppercase tracking-widest2 text-gold-400 hover:underline">
        <ArrowLeft size={14} /> Back to {designName}
      </button>

      <div className="grid items-start gap-10 lg:grid-cols-2">
        {/* Whole photograph, never cropped */}
        <div className="flex items-center justify-center overflow-hidden rounded-sm bg-warm">
          <img src={product.image} alt={`${designName}, ${product.name}`} className="max-h-[80vh] w-full object-contain" />
        </div>

        <div>
          <p className="label-caps text-taupe">{collectionLabel} · {designName}</p>
          <h3 className="mt-2 font-display text-3xl font-medium text-ivory">{product.name}</h3>
          <p className="mt-3 text-2xl font-medium text-ivory">{breakdown ? formatINR(breakdown.total) : priceText(product)}</p>
          {product.priceMax != null && product.price != null && product.priceMax > product.price && (
            <p className="mt-1 text-xs text-taupe">Price range. The final amount is shown at checkout.</p>
          )}

          <div className="mt-8">
            <p className="label-caps text-taupe">Select size</p>
            <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Size">
              {sizes.map((s) => (
                <button
                  key={s}
                  role="radio"
                  aria-checked={size === s}
                  onClick={() => setSize(s)}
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

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button disabled={busy !== null} onClick={() => void add('bag')} className="btn-primary flex-1">
              <ShoppingBag size={16} /> {busy === 'bag' ? 'Adding…' : 'Add to bag'}
            </button>
            <button
              disabled={busy !== null}
              onClick={() => void add('buy').then((ok) => ok && navigate('/checkout'))}
              className="btn-gold flex-1"
            >
              <Zap size={16} /> {busy === 'buy' ? 'Please wait…' : 'Buy now'}
            </button>
          </div>

          {breakdown && (
            <div className="mt-6">
              <PriceBreakdownCard b={breakdown} dressName={product.name} />
            </div>
          )}

          {size && soldOut(size) && product.productId && (
            <div className="mt-6">
              <RestockAlert productId={product.productId} size={size} />
            </div>
          )}

          <ShareButton
            className="mt-4"
            title={product.name}
            url={productLink(product.productId ? `/product/${product.productId}` : `/shop?collection=${encodeURIComponent(collectionLabel)}`)}
          />

          {!canBuy && (
            <p className="mt-4 text-sm text-taupe">This piece is being prepared for sale and will be available to buy soon.</p>
          )}
          <p className="mt-10 text-sm leading-relaxed text-beige">
            Made-to-measure tailoring. Dispatched in 10–14 working days. Delivery charges shown at checkout.
          </p>
        </div>
      </div>
    </section>
  );
}
