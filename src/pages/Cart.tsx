import { useState } from 'react';
import { useLineTotals } from '@/lib/pricing';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { useShop } from '@/context/ShopContext';
import { formatINR } from '@/lib/types';
import CustomizationDetails from '@/components/CustomizationDetails';

export default function Cart() {
  const { cart, session, authReady, updateCartQuantity, removeFromCart, cartCount } = useShop();
  const { lineTotal, subtotal } = useLineTotals(cart);
  const navigate = useNavigate();
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!authReady) {
    return <div className="container-page py-24 text-center text-sm text-taupe">Loading…</div>;
  }

  if (!session) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="font-display text-3xl text-ivory">Your bag</h1>
        <p className="mx-auto mt-3 max-w-sm text-sm text-taupe">
          Sign in to view your bag — items are kept safely in your account.
        </p>
        <Link to="/auth?next=/cart" className="btn-primary mt-6">
          Sign in
        </Link>
      </div>
    );
  }


  const changeQty = async (id: string, qty: number) => {
    setBusyId(id);
    await updateCartQuantity(id, qty);
    setBusyId(null);
  };

  const remove = async (id: string) => {
    setBusyId(id);
    await removeFromCart(id);
    setBusyId(null);
  };

  return (
    <div className="container-page py-12">
      <p className="label-caps">Shopping bag</p>
      <h1 className="mt-1 font-display text-4xl font-medium text-ivory">
        Your bag {cartCount > 0 && <span className="text-taupe">({cartCount})</span>}
      </h1>

      {cart.length === 0 ? (
        <div className="card mx-auto mt-10 max-w-md p-12 text-center">
          <h3 className="font-display text-2xl text-ivory">Your bag is empty</h3>
          <p className="mt-2 text-sm text-ink-500">
            Discover the latest styles from SR Collections.
          </p>
          <Link to="/shop" className="btn-primary mt-6">
            Start shopping
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_360px]">
          <ul className="divide-y divide-ink-100">
            {cart.map((item) => (
              <li key={item.id} className="flex gap-5 py-6">
                <Link
                  to={`/product/${item.product_id}`}
                  className="aspect-[3/4] w-24 shrink-0 overflow-hidden rounded-sm bg-warm"
                >
                  {item.product?.images?.[0] ? (
                    <img
                      src={item.product.images[0]}
                      alt={item.product.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-warm">
                      <span className="font-display text-lg text-taupe">
                        {item.product?.name?.slice(0, 2).toUpperCase()}
                      </span>
                    </div>
                  )}
                </Link>
                <div className="flex flex-1 flex-col">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[10px] uppercase tracking-widest2 text-gold-600">
                        {item.product?.collection}
                      </p>
                      <Link
                        to={`/product/${item.product_id}`}
                        className="font-display text-lg font-medium text-ivory hover:text-gold-700"
                      >
                        {item.product?.name}
                      </Link>
                      <p className="mt-1 text-xs text-taupe">
                        Size: {item.size ?? '—'}
                        {item.lining && ' · With lining'}
                      </p>
                      {item.customization_id && <CustomizationDetails customization={item.customization} />}
                    </div>
                    <p className="font-medium text-ivory">
                      {formatINR(lineTotal(item))}
                    </p>
                  </div>
                  <div className="mt-auto flex items-center gap-4 pt-3">
                    <div className="flex items-center rounded-sm border border-ink-200">
                      <button
                        onClick={() => void changeQty(item.id, item.quantity - 1)}
                        disabled={busyId === item.id || item.quantity <= 1}
                        className="p-2 text-beige hover:text-ivory disabled:opacity-40"
                        aria-label="Decrease quantity"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-8 text-center text-sm">{item.quantity}</span>
                      <button
                        onClick={() => void changeQty(item.id, item.quantity + 1)}
                        disabled={busyId === item.id}
                        className="p-2 text-beige hover:text-ivory disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <button
                      onClick={() => void remove(item.id)}
                      disabled={busyId === item.id}
                      className="flex items-center gap-1 text-xs text-taupe transition-colors hover:text-wine-600"
                    >
                      <Trash2 size={13} /> Remove
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <aside className="lg:sticky lg:top-32 lg:self-start">
            <div className="card p-6">
              <h3 className="font-display text-xl font-medium text-ink-950">Summary</h3>
              <div className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-ink-500">Subtotal</span>
                  <span className="font-medium">{formatINR(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-500">Delivery</span>
                  <span className="text-xs text-ink-400">Calculated at checkout</span>
                </div>
                <div className="flex justify-between border-t border-ink-100 pt-3 text-base">
                  <span className="font-medium">Total</span>
                  <span className="font-medium">{formatINR(subtotal)}</span>
                </div>
              </div>
              <button onClick={() => navigate('/checkout')} className="btn-primary mt-6 w-full">
                Proceed to checkout
              </button>
              <Link to="/shop" className="btn-ghost mt-2 w-full">
                Continue shopping
              </Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
