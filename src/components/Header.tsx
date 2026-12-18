import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Heart, Search, ShoppingBag, User, Menu, X } from 'lucide-react';
import { useShop } from '@/context/ShopContext';
import { COLLECTIONS } from '@/lib/types';

export default function Header() {
  const { user, cartCount, wishlist } = useShop();
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const searchRef = useRef<HTMLInputElement>(null);
  // The customization announcement is about SR AVELLE only, so it shows on its pages and in the studio.
  const showAvelleNote = pathname.startsWith('/studio') || (pathname.startsWith('/shop') && params.get('collection') === 'SR AVELLE');

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
    setSearchOpen(false);
    setMenuOpen(false);
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `group relative whitespace-nowrap py-1 text-[11px] uppercase tracking-[0.18em] transition-colors duration-300 2xl:text-[12px] 2xl:tracking-widest2 ${
      isActive ? 'text-ivory' : 'text-taupe hover:text-ivory'
    } after:absolute after:-bottom-0.5 after:content-[''] after:left-0 after:h-px after:bg-caramel after:transition-all after:duration-300 ${
      isActive ? 'after:w-full' : 'after:w-0 hover:after:w-full'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-caramel/40 bg-mocha/95 shadow-[0_8px_24px_-18px_rgba(75,48,41,0.6)] backdrop-blur">
      {/* Announcement */}
      {showAvelleNote && (
        <div className="bg-coffee py-2 text-center">
          <p className="text-[10px] uppercase tracking-widest2 text-ivory">
            Complimentary standard customization on every SR AVELLE design
          </p>
        </div>
      )}

      <div className="container-page flex items-center justify-between gap-2 py-4 sm:gap-4">
        <button
          className="p-1 text-ivory transition-colors hover:text-caramel xl:hidden"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Toggle menu"
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>

        <Link to="/" className="flex min-w-0 items-center gap-3">
          <img
            src="/assets/logo/sr-logo-mark.png"
            alt="SR Collections"
            className="h-14 w-auto shrink-0 sm:h-16"
          />
          <span className="hidden flex-col sm:flex">
            <span className="whitespace-nowrap font-display text-[20px] font-semibold tracking-[0.16em] text-ivory 2xl:text-2xl">
              SR COLLECTION
            </span>
            <span className="hidden text-[9px] uppercase tracking-widest2 text-gold-400 md:block">
              Made-to-measure · Since 2024
            </span>
          </span>
        </Link>


        <div className="flex shrink-0 items-center gap-0 sm:gap-1">
          <button
            className="p-1.5 text-ivory transition-colors hover:text-caramel sm:p-2"
            onClick={() => setSearchOpen((o) => !o)}
            aria-label="Search"
          >
            <Search size={20} strokeWidth={1.5} />
          </button>
          <Link
            to="/wishlist"
            className="relative p-1.5 text-ivory sm:p-2 transition-colors hover:text-caramel"
            aria-label="Wishlist"
          >
            <Heart size={20} strokeWidth={1.5} />
            {wishlist.length > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-caramel text-mocha text-[9px] font-semibold">
                {wishlist.length}
              </span>
            )}
          </Link>
          <Link
            to="/cart"
            className="relative p-1.5 text-ivory sm:p-2 transition-colors hover:text-caramel"
            aria-label="Shopping bag"
          >
            <ShoppingBag size={20} strokeWidth={1.5} />
            {cartCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-caramel text-mocha text-[9px] font-semibold">
                {cartCount}
              </span>
            )}
          </Link>
          <Link
            to={user ? '/account' : '/auth'}
            className="p-1.5 text-ivory transition-colors hover:text-caramel sm:p-2"
            aria-label="Account"
          >
            <User size={20} strokeWidth={1.5} />
          </Link>
        </div>
      </div>

    {/* Desktop navigation: its own row, so it never overlaps the logo */}
    <nav className="hidden flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-caramel/30 px-4 py-3 xl:flex 2xl:gap-x-8">
        <NavLink to="/" className={navLinkClass} end>
          Home
        </NavLink>
        <NavLink to="/shop" className={navLinkClass}>
          All
        </NavLink>
        {COLLECTIONS.map((c) => (
          <NavLink
            key={c.key}
            to={`/shop?collection=${encodeURIComponent(c.key)}`}
            className={navLinkClass}
          >
            {c.label}
          </NavLink>
        ))}
        <NavLink to="/studio" className={navLinkClass}>
          Studio
        </NavLink>
      </nav>

      {searchOpen && (
        <div className="border-t border-caramel/40 bg-mocha">
          <form onSubmit={submitSearch} className="container-page flex gap-3 py-3">
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search the collection…"
              className="input"
            />
            <button type="submit" className="btn-primary shrink-0">
              Search
            </button>
          </form>
        </div>
      )}

      {menuOpen && (
        <nav className="border-t border-caramel/40 bg-mocha xl:hidden">
          <div className="container-page flex flex-col gap-1 py-3">
            <Link to="/" onClick={() => setMenuOpen(false)} className="py-2.5 text-sm uppercase tracking-widest2 text-taupe transition-colors hover:text-ivory">
              Home
            </Link>
            <Link to="/shop" onClick={() => setMenuOpen(false)} className="py-2.5 text-sm uppercase tracking-widest2 text-taupe transition-colors hover:text-ivory">
              All pieces
            </Link>
            {COLLECTIONS.map((c) => (
              <Link
                key={c.key}
                to={`/shop?collection=${encodeURIComponent(c.key)}`}
                onClick={() => setMenuOpen(false)}
                className="py-2.5 text-sm uppercase tracking-widest2 text-taupe transition-colors hover:text-ivory"
              >
                {c.label}
              </Link>
            ))}
            <Link to="/studio" onClick={() => setMenuOpen(false)} className="py-2.5 text-sm uppercase tracking-widest2 text-taupe transition-colors hover:text-ivory">
              Customization Studio
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
