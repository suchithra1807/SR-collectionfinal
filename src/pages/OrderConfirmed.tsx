import { Link, useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';

export default function OrderConfirmed() {
  const { orderNumber } = useParams<{ orderNumber: string }>();

  return (
    <div className="container-page flex justify-center py-20">
      <div className="card max-w-lg p-10 text-center">
        <CheckCircle2 size={44} strokeWidth={1.3} className="mx-auto text-success-600" />
        <h1 className="mt-4 font-display text-3xl font-medium text-ink-950">
          Thank you for your order
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-500">
          Your order <span className="font-medium text-ink-900">{orderNumber}</span> has been
          received. Our atelier will confirm the details shortly — customized pieces are
          dispatched within 10–14 working days.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link to="/account?tab=orders" className="btn-primary">
            View order history
          </Link>
          <Link to="/shop" className="btn-outline">
            Continue shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
