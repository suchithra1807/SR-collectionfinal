import { Link } from 'react-router-dom';
import { ArrowRight, Scissors } from 'lucide-react';

/** Shown on every customer page: invites the customer into the studio. */
export default function CustomiseBanner() {
  return (
    <div className="border-b border-gold-200 bg-beige">
      <div className="container-page flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2 text-sm text-gold-900">
          <Scissors size={15} className="text-gold-600" />
          Make it yours: choose your fabric and design before you order.
        </p>
        <Link
          to="/studio"
          className="inline-flex items-center gap-2 self-start text-[11px] uppercase tracking-widest2 text-ink-950 hover:text-gold-700 sm:self-auto"
        >
          See your customization <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}
