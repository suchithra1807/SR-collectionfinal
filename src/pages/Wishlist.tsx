import { Link } from 'react-router-dom';
import { useShop } from '@/context/ShopContext';
import ProductCard from '@/components/ProductCard';

export default function Wishlist() {
  const { wishlist, session, authReady } = useShop();

  if (!authReady) {
    return <div className="container-page py-24 text-center text-sm text-taupe">Loading…</div>;
  }

  if (!session) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="font-display text-3xl text-ivory">Your wishlist</h1>
        <p className="mx-auto mt-3 max-w-sm text-sm text-taupe">
          Sign in to keep a wishlist of your favourite pieces across visits.
        </p>
        <Link to="/auth?next=/wishlist" className="btn-primary mt-6">
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="container-page py-12">
      <p className="label-caps">Saved for later</p>
      <h1 className="mt-1 font-display text-4xl font-medium text-ivory">Your wishlist</h1>

      {wishlist.length === 0 ? (
        <div className="card mx-auto mt-10 max-w-md p-12 text-center">
          <h3 className="font-display text-2xl text-ink-950">Nothing saved yet</h3>
          <p className="mt-2 text-sm text-ink-500">
            Tap the heart on any piece to keep it here.
          </p>
          <Link to="/shop" className="btn-primary mt-6">
            Explore the boutique
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {wishlist.map((w) => w.product && <ProductCard key={w.id} product={w.product} />)}
        </div>
      )}
    </div>
  );
}
