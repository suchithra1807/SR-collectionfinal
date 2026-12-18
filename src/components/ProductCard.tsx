import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { priceLabel, type Product } from '@/lib/types';
import { useShop } from '@/context/ShopContext';
import ProductArt from '@/components/ProductArt';

export default function ProductCard({ product }: { product: Product }) {
  const { wishlistIds, toggleWishlist } = useShop();
  const saved = wishlistIds.has(product.id);
  const image = product.images?.[0];

  return (
    <div className="group relative">
      <Link to={`/product/${product.id}`} className="block overflow-hidden rounded-sm">
        <div className="aspect-[3/4] w-full overflow-hidden bg-warm">
          {image ? (
            <img
              src={image}
              alt={product.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <ProductArt product={product} />
          )}
        </div>
        <div className="bg-taupe p-4">
          <p className="text-[10px] uppercase tracking-widest2 text-gold-700">
            {product.collection}
          </p>
          <h3 className="mt-1 font-display text-lg font-medium text-ink-950">{product.name}</h3>
          <div className="mt-1 flex items-center justify-between">
            <p className="text-sm font-medium text-ink-800">{priceLabel(product)}</p>
            {product.is_customizable && (
              <span className="rounded-full border border-gold-300 px-2 py-0.5 text-[9px] uppercase tracking-widest2 text-gold-700">
                Customizable
              </span>
            )}
          </div>
        </div>
      </Link>
      <button
        onClick={() => void toggleWishlist(product.id)}
        aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
        className={`absolute right-3 top-3 rounded-full bg-taupe/90 p-2 shadow-sm backdrop-blur transition-all hover:scale-110 ${
          saved ? 'text-wine-600' : 'text-ink-500 hover:text-wine-600'
        }`}
      >
        <Heart size={16} fill={saved ? 'currentColor' : 'none'} strokeWidth={1.5} />
      </button>
    </div>
  );
}
