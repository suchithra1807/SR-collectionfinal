import { useState, type ChangeEvent } from 'react';
import { useLineTotals } from '@/lib/pricing';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Smartphone } from 'lucide-react';
import { useShop } from '@/context/ShopContext';
import { supabase } from '@/lib/supabase';
import { selectionFromRow, summaryText } from '@/lib/studioLook';
import { paymentConfig } from '@/config/paymentConfig';
import { formatINR, type ShippingAddress } from '@/lib/types';

type PaymentMethod = 'upi';

const emptyAddress: ShippingAddress = {
  full_name: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  pincode: '',
};

const STEPS = ['Delivery', 'Payment', 'Review'] as const;

export default function Checkout() {
  const { cart, session, clearCart, refreshCart } = useShop();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [address, setAddress] = useState<ShippingAddress>(emptyAddress);
  const [method, setMethod] = useState<PaymentMethod>('upi');
  const [reference, setReference] = useState('');
  const [orderNumber] = useState(() => `SR${Date.now().toString(36).toUpperCase()}`);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { lineTotal, subtotal } = useLineTotals(cart);
  const total = subtotal;

  if (!session) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="font-display text-3xl text-ivory">Checkout</h1>
        <p className="mx-auto mt-3 max-w-sm text-sm text-taupe">Sign in to complete your order.</p>
        <Link to="/auth?next=/checkout" className="btn-primary mt-6">
          Sign in
        </Link>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="font-display text-3xl text-ivory">Nothing to check out</h1>
        <Link to="/shop" className="btn-primary mt-6">
          Browse the boutique
        </Link>
      </div>
    );
  }

  const set = (key: keyof ShippingAddress) => (e: ChangeEvent<HTMLInputElement>) =>
    setAddress((a) => ({ ...a, [key]: e.target.value }));

  const upiLink = `upi://pay?pa=${encodeURIComponent(paymentConfig.upiId)}&pn=${encodeURIComponent(
    paymentConfig.payeeName
  )}&am=${total}&cu=INR&tn=${encodeURIComponent(orderNumber)}`;

  const validateDelivery = (): string | null => {
    if (!address.full_name.trim()) return 'Please enter your full name.';
    if (!/^\d{10}$/.test(address.phone.replace(/[\s+-]/g, '').slice(-10))) return 'Please enter a valid 10-digit phone number.';
    if (!address.line1.trim() || !address.city.trim() || !address.state.trim()) return 'Please complete the address.';
    if (!/^\d{6}$/.test(address.pincode.trim())) return 'Please enter a valid 6-digit PIN code.';
    return null;
  };

  const goNext = () => {
    setError(null);
    if (step === 0) {
      const problem = validateDelivery();
      if (problem) return setError(problem);
    }
    if (step === 1 && method === 'upi' && reference.trim().length < 6) {
      return setError('Enter the UPI transaction ID from your payment app.');
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const placeOrder = async () => {
    setError(null);
    setPlacing(true);
    try {
      // One database transaction: checks stock, reduces it, prices the order and saves it.
      const items = cart.map((i) => ({
        product_id: i.product_id,
        size: i.size,
        quantity: i.quantity,
        lining: i.lining === true,
        customization_id: i.customization_id,
        customization_summary: i.customization
          ? i.customization.catalogue_material_id
            ? i.customization.title
            : summaryText(selectionFromRow(i.customization))
          : null,
      }));
      const { error: orderError } = await supabase.rpc('place_order', {
        p_order_number: orderNumber,
        p_address: address,
        p_method: method,
        p_reference: method === 'upi' ? reference.trim() : null,
        p_items: items,
      });
      if (orderError) throw orderError;

      await clearCart();
      navigate(`/order-confirmed/${orderNumber}`);
    } catch (err) {
      const message = (err as { message?: string })?.message;
      setError(message || 'Could not place the order. Please try again.');
      await refreshCart();
    } finally {
      setPlacing(false);
    }
  };

  const field = (label: string, key: keyof ShippingAddress, opts: { type?: string; optional?: boolean; span?: boolean } = {}) => (
    <div className={opts.span ? 'sm:col-span-2' : ''}>
      <label className="label-caps">
        {label}
        {opts.optional && <span className="normal-case tracking-normal text-ink-400"> (optional)</span>}
      </label>
      <input className="input mt-1.5" type={opts.type ?? 'text'} value={address[key]} onChange={set(key)} />
    </div>
  );

  const option = (key: PaymentMethod, title: string, text: string, Icon: typeof Smartphone) => (
    <label
      className={`flex cursor-pointer items-start gap-3 rounded-sm border p-4 transition-colors ${
        method === key ? 'border-gold-500 bg-beige' : 'border-ink-200 hover:border-ink-400'
      }`}
    >
      <input
        type="radio"
        name="payment"
        checked={method === key}
        onChange={() => setMethod(key)}
        className="mt-1 bg-transparent accent-gold-600"
      />
      <Icon size={18} className="mt-0.5 text-gold-600" />
      <div>
        <p className="text-sm font-medium text-ink-900">{title}</p>
        <p className="text-xs text-ink-500">{text}</p>
      </div>
    </label>
  );

  return (
    <div className="container-page py-12">
      <p className="label-caps">Secure checkout</p>
      <h1 className="mt-1 font-display text-4xl font-medium text-ivory">Complete your order</h1>

      {/* Stepper */}
      <ol className="mt-8 flex max-w-xl items-center gap-2">
        {STEPS.map((label, i) => (
          <li key={label} className="flex flex-1 items-center gap-2">
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs ${
                i <= step ? 'bg-caramel text-mocha border-caramel' : 'bg-beige text-ink-400'
              }`}
            >
              {i + 1}
            </span>
            <span className={`text-[11px] uppercase tracking-widest2 ${i <= step ? 'text-ivory' : 'text-taupe'}`}>
              {label}
            </span>
            {i < STEPS.length - 1 && <span className={`h-px flex-1 ${i < step ? 'bg-gold-600' : 'bg-taupe'}`} />}
          </li>
        ))}
      </ol>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          {step === 0 && (
            <section className="card p-6">
              <h3 className="font-display text-xl font-medium text-ink-950">Delivery address</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {field('Full name', 'full_name')}
                {field('Phone', 'phone', { type: 'tel' })}
                {field('Address line 1', 'line1', { span: true })}
                {field('Address line 2', 'line2', { optional: true, span: true })}
                {field('City', 'city')}
                {field('State', 'state')}
                {field('PIN code', 'pincode')}
              </div>
            </section>
          )}

          {step === 1 && (
            <section className="card p-6">
              <h3 className="font-display text-xl font-medium text-ink-950">Payment option</h3>
              <div className="mt-4 space-y-3">
                {paymentConfig.options.upi &&
                  option('upi', 'UPI', 'Pay the total from any UPI app, then enter the transaction ID.', Smartphone)}
              </div>

              {method === 'upi' && (
                <div className="mt-6 rounded-sm border border-ink-100 bg-warm p-5">
                  <p className="label-caps">Pay {formatINR(total)} to</p>
                  <p className="mt-1 font-display text-2xl text-ink-950">{paymentConfig.upiId}</p>
                  <p className="text-xs text-ink-500">{paymentConfig.payeeName}</p>
                  <a href={upiLink} className="btn-outline mt-4 px-4 py-2.5 text-[11px]">
                    Open UPI app
                  </a>
                  <label className="label-caps mt-5 block">UPI transaction ID</label>
                  <input
                    className="input mt-1.5"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="12-digit reference from your app"
                  />
                  <p className="mt-2 text-[11px] text-ink-500">
                    We confirm the payment and then prepare your order.
                  </p>
                </div>
              )}
            </section>
          )}

          {step === 2 && (
            <section className="card p-6">
              <h3 className="font-display text-xl font-medium text-ink-950">Review your order</h3>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-500">Deliver to</dt>
                  <dd className="text-right text-ink-900">
                    {address.full_name}, {address.line1}
                    {address.line2 ? `, ${address.line2}` : ''}, {address.city}, {address.state} {address.pincode}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-500">Phone</dt>
                  <dd className="text-ink-900">{address.phone}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-500">Payment</dt>
                  <dd className="text-ink-900">
                    {`UPI · ref ${reference.trim()}`}
                  </dd>
                </div>
              </dl>
            </section>
          )}

          <div className="flex items-center justify-between">
            <button
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
              className="btn-ghost"
            >
              Back
            </button>
            {step < STEPS.length - 1 ? (
              <button onClick={goNext} className="btn-primary px-8">
                Continue
              </button>
            ) : (
              <button onClick={() => void placeOrder()} disabled={placing} className="btn-gold px-8">
                {placing ? 'Placing order…' : `Place order · ${formatINR(total)}`}
              </button>
            )}
          </div>
          {error && <p className="text-sm text-wine-600">{error}</p>}
        </div>

        <aside className="lg:sticky lg:top-32 lg:self-start">
          <div className="card p-6">
            <h3 className="font-display text-xl font-medium text-ink-950">Order summary</h3>
            <ul className="mt-4 space-y-3 text-sm">
              {cart.map((i) => (
                <li key={i.id} className="flex justify-between gap-3">
                  <span className="text-ink-600">
                    {i.product?.name} × {i.quantity}
                    {i.size ? ` · ${i.size}` : ''}
                    {i.lining && <span className="ml-1 text-gold-700">· With lining</span>}
                    {i.customization_id && <span className="ml-1 text-gold-700">· Customized</span>}
                  </span>
                  <span className="font-medium">{formatINR(lineTotal(i))}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 space-y-2 border-t border-ink-100 pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-ink-500">Subtotal</span>
                <span>{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-500">Delivery</span>
                <span>Free</span>
              </div>
              <div className="flex justify-between border-t border-ink-100 pt-2 text-base font-medium">
                <span>Total</span>
                <span>{formatINR(total)}</span>
              </div>
            </div>
            <p className="mt-4 flex items-center gap-1.5 text-[11px] text-ink-400">
              <CheckCircle2 size={12} className="text-success-600" /> Your details are stored securely
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
