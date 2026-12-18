import { Link } from 'react-router-dom';
import { COLLECTIONS } from '@/lib/types';

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-caramel/40 bg-mocha text-beige">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <img
            src="/assets/logo/sr-logo-full.png"
            alt="SR Collections — Elegance in every thread"
            className="h-40 w-auto"
          />
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-taupe">
            Premium made-to-measure ethnic & contemporary wear, tailored to your
            measurements, materials and designs.
          </p>
        </div>
        <div>
          <p className="label-caps text-gold-400">Collections</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            {COLLECTIONS.map((c) => (
              <li key={c.key}>
                <Link
                  to={`/shop?collection=${encodeURIComponent(c.key)}`}
                  className="transition-colors hover:text-ivory"
                >
                  {c.label} — {c.tagline}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="label-caps text-gold-400">Boutique</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link to="/studio" className="transition-colors hover:text-ivory">
                Customization Studio
              </Link>
            </li>
            <li>
              <Link to="/wishlist" className="transition-colors hover:text-ivory">
                Wishlist
              </Link>
            </li>
            <li>
              <Link to="/account" className="transition-colors hover:text-ivory">
                My Account
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="label-caps text-gold-400">Client Care</p>
          <ul className="mt-4 space-y-2.5 text-sm text-beige">
            <li>Mon – Sat, 10am – 7pm IST</li>
            <li>care@srcollection.in</li>
            <li>
              <Link to="/policies/shipping" className="transition-colors hover:text-ivory">Shipping &amp; Delivery</Link>
            </li>
            <li>
              <Link to="/policies/returns" className="transition-colors hover:text-ivory">Returns &amp; Exchanges</Link>
            </li>
            <li>
              <Link to="/policies/privacy" className="transition-colors hover:text-ivory">Privacy Policy</Link>
            </li>
            <li>
              <Link to="/policies/terms" className="transition-colors hover:text-ivory">Terms of Sale</Link>
            </li>
            <li>
              <Link to="/policies/contact" className="transition-colors hover:text-ivory">Contact Us</Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-caramel/30 bg-coffee py-5 text-center text-xs text-ivory">
        © {new Date().getFullYear()} SR Collection. All rights reserved.
      </div>
    </footer>
  );
}
