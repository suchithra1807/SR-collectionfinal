import { useEffect, useMemo, useState } from 'react';
import { DESIGN_COLLECTIONS, type DesignCollection } from '@/lib/fioraCatalog';
import { useSearchParams } from 'react-router-dom';
import { ChevronDown, ChevronUp, Ruler, SlidersHorizontal, X } from 'lucide-react';
import { fetchProducts } from '@/lib/catalog';
import { COLLECTIONS, type CollectionKey, type Product } from '@/lib/types';
import ProductCard from '@/components/ProductCard';
import CollectionFabrics from '@/components/CollectionFabrics';
import FioraCustomiser from '@/components/fiora/FioraCustomiser';

const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const initialCollection = params.get('collection') as CollectionKey | null;
  const query = params.get('q') ?? '';

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [sort, setSort] = useState('featured');
  const [sizeFilter, setSizeFilter] = useState<string | null>(null);
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetchProducts()
      .then((data) => setProducts(data))
      .catch(() => setError('We could not load the collection right now. Please refresh.'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    let list = products;
    if (initialCollection) list = list.filter((p) => p.collection === initialCollection);
    if (query) {
      const q = query.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    if (sizeFilter) list = list.filter((p) => p.sizes.includes(sizeFilter));
    if (maxPrice != null) list = list.filter((p) => p.price <= maxPrice);
    switch (sort) {
      case 'price-asc':
        return [...list].sort((a, b) => a.price - b.price);
      case 'price-desc':
        return [...list].sort((a, b) => b.price - a.price);
      case 'name':
        return [...list].sort((a, b) => a.name.localeCompare(b.name));
      default:
        return list;
    }
  }, [products, initialCollection, query, sizeFilter, maxPrice, sort]);

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const activeCollection = COLLECTIONS.find((c) => c.key === initialCollection);
  const hasFilters = sizeFilter || maxPrice != null;

  return (
    <div className="container-page py-12">
      <div className="flex flex-col gap-2">
        <p className="label-caps text-taupe">{activeCollection ? activeCollection.tagline : 'The Boutique'}</p>
        <h1 className="font-display text-4xl font-medium text-ivory">
          {query
            ? `Results for “${query}”`
            : activeCollection
              ? activeCollection.label
              : 'All pieces'}
        </h1>
        {activeCollection && (
          <p className="max-w-xl text-sm leading-relaxed text-taupe">{activeCollection.blurb}</p>
        )}
      </div>

      {initialCollection === 'SR AVELLE' && (
        <section className="mt-7 overflow-hidden rounded-sm border border-[#A98269] bg-[#FBF7F2] shadow-[0_8px_28px_rgba(74,48,25,0.07)]">
          <button
            type="button"
            aria-expanded={sizeGuideOpen}
            onClick={() => setSizeGuideOpen((open) => !open)}
            className="flex w-full items-center justify-between gap-4 bg-[#4B3029] px-5 py-4 text-left text-[#D8C5B2] transition-colors hover:bg-[#5E3D33] sm:px-7"
          >
            <span className="flex items-center gap-3">
              <Ruler size={19} strokeWidth={1.5} />
              <span>
                <span className="block font-display text-xl sm:text-2xl">SR Avelle Size Guide</span>
                <span className="mt-0.5 block text-[9px] uppercase tracking-[0.2em] text-[#D8C5B2]/75">Body measurements in inches</span>
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-2 text-[10px] font-medium uppercase tracking-[0.16em]">
              {sizeGuideOpen ? 'Close guide' : 'View size chart'}
              {sizeGuideOpen ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
            </span>
          </button>

          {sizeGuideOpen && (
            <div className="p-4 sm:p-7">
              <div className="overflow-x-auto rounded-sm border border-[#A98269]">
                <table className="w-full min-w-[570px] border-collapse text-center text-sm">
                  <thead className="bg-[#4B3029] text-[#D8C5B2]">
                    <tr>
                      {['Size', 'Bust', 'Waist', 'Hip', 'Shoulder'].map((heading) => (
                        <th key={heading} scope="col" className="border-r border-[#A98269] px-3 py-3 font-display text-base font-medium last:border-r-0">{heading}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="text-[#4B3029]">
                    {[
                      ['XS', '32”', '26”', '35”', '13.5”'],
                      ['S', '34”', '28”', '37”', '14”'],
                      ['M', '36”', '30”', '39”', '14.5”'],
                      ['L', '38”', '32”', '41”', '15”'],
                      ['XL', '40”', '34”', '43”', '15.5”'],
                      ['XXL', '42”', '36”', '45”', '16”'],
                      ['XXXL', '44”', '38”', '47”', '16.5”'],
                    ].map((row, index) => (
                      <tr key={row[0]} className={index % 2 === 0 ? 'bg-[#FBF7F2]' : 'bg-[#E7D9CB]'}>
                        {row.map((value, cell) => (
                          <td key={cell} className={`border-r border-t border-[#D8C5B2] px-3 py-2.5 last:border-r-0 ${cell === 0 ? 'bg-[#E7D9CB] font-semibold' : ''}`}>{value}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-right text-[9px] uppercase tracking-[0.16em] text-[#705044]">All measurements are in inches</p>

              <div className="mt-6 grid gap-6 lg:grid-cols-2">
                <div className="rounded-sm border border-[#D8C5B2] bg-taupe/70 p-4 sm:p-5">
                  <h3 className="font-display text-xl italic text-[#705044]">How to measure</h3>
                  <dl className="mt-3 space-y-3 text-sm leading-relaxed text-[#4B3029]">
                    <div><dt className="inline font-semibold">Bust:</dt> <dd className="inline">Measure around the fullest part of your chest.</dd></div>
                    <div><dt className="inline font-semibold">Waist:</dt> <dd className="inline">Measure at your natural waistline.</dd></div>
                    <div><dt className="inline font-semibold">Hip:</dt> <dd className="inline">Measure around the fullest part of your hips.</dd></div>
                    <div><dt className="inline font-semibold">Shoulder:</dt> <dd className="inline">Measure from shoulder tip to shoulder tip.</dd></div>
                  </dl>
                </div>
                <div className="rounded-sm border border-[#D8C5B2] bg-taupe/70 p-4 sm:p-5">
                  <h3 className="font-display text-xl italic text-[#705044]">Important notes</h3>
                  <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#4B3029]">
                    <li>Choose your size based on bust measurement for the best fit.</li>
                    <li>Pant size can be selected based on waist and hip measurement.</li>
                    <li>Top and pant lengths may vary according to the design.</li>
                    <li>These are body measurements, not finished garment measurements.</li>
                    <li>Add suitable ease for comfort.</li>
                  </ul>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <button
          className="btn-outline sm:hidden"
          onClick={() => setFiltersOpen((o) => !o)}
        >
          <SlidersHorizontal size={15} /> Filters
        </button>
        <div className="hidden flex-wrap items-center gap-2 sm:flex">
          <button
            onClick={() => setParam('collection', null)}
            className={`rounded-full border px-4 py-1.5 text-xs uppercase tracking-widest2 transition-colors ${
              !initialCollection
                ? 'border-gold-400 bg-gold-400 text-mocha'
                : 'border-caramel/50 text-taupe hover:border-ivory hover:text-ivory'
            }`}
          >
            All
          </button>
          {COLLECTIONS.map((c) => (
            <button
              key={c.key}
              onClick={() => setParam('collection', c.key)}
              className={`rounded-full border px-4 py-1.5 text-xs uppercase tracking-widest2 transition-colors ${
                initialCollection === c.key
                  ? 'border-gold-400 bg-gold-400 text-mocha'
                  : 'border-caramel/50 text-taupe hover:border-ivory hover:text-ivory'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="input max-w-44 py-2 text-xs uppercase tracking-widest2"
          aria-label="Sort products"
        >
          <option value="featured">Featured</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
          <option value="name">Name A–Z</option>
        </select>
      </div>

      {DESIGN_COLLECTIONS.includes(initialCollection as DesignCollection) && (
        <div className="mt-6">
          <FioraCustomiser key={initialCollection} collection={initialCollection as DesignCollection} />
        </div>
      )}

      <div className="mt-6">
        <CollectionFabrics collection={initialCollection} />
      </div>

      {/* SR FIORA is shown in full by the design display above, so the plain grid is skipped for it. */}
      {!DESIGN_COLLECTIONS.includes(initialCollection as DesignCollection) && (
      <div className={`mt-6 grid gap-8 ${filtersOpen ? 'grid-cols-1' : ''} lg:grid-cols-[240px_1fr]`}>
        {/* Filters */}
        <aside className={`${filtersOpen ? 'block' : 'hidden'} lg:block`}>
          <div className="card sticky top-32 space-y-6 p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium uppercase tracking-widest2 text-ink-800">
                Filters
              </h3>
              {hasFilters && (
                <button
                  onClick={() => {
                    setSizeFilter(null);
                    setMaxPrice(null);
                  }}
                  className="flex items-center gap-1 text-xs text-wine-600"
                >
                  <X size={12} /> Clear
                </button>
              )}
            </div>
            <div>
              <p className="label-caps">Size</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {ALL_SIZES.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSizeFilter(sizeFilter === s ? null : s)}
                    className={`h-8 w-10 rounded-sm border text-xs transition-colors ${
                      sizeFilter === s
                        ? 'border-gold-400 bg-gold-400 text-mocha'
                        : 'border-caramel/60 text-mocha hover:bg-beige'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="label-caps">Max price</p>
              <input
                type="range"
                min={500}
                max={5000}
                step={100}
                value={maxPrice ?? 5000}
                onChange={(e) => setMaxPrice(Number(e.target.value) === 5000 ? null : Number(e.target.value))}
                className="mt-3 w-full bg-transparent accent-gold-600"
              />
              <p className="mt-1 text-xs text-ink-500">
                {maxPrice != null ? `Up to ₹${maxPrice.toLocaleString('en-IN')}` : 'Any price'}
              </p>
            </div>
          </div>
        </aside>

        {/* Grid */}
        <div>
          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="animate-shimmer aspect-[3/4] rounded-sm" />
              ))}
            </div>
          ) : error ? (
            <p className="py-20 text-center text-sm text-error-600">{error}</p>
          ) : filtered.length === 0 ? (
            <div className="card mx-auto max-w-md p-12 text-center">
              <h3 className="font-display text-2xl text-ink-950">Our collection is being prepared</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-500">
                We have not published any products yet. New styles will appear
                here as soon as SR Collections uploads them. Please visit again soon.
              </p>
              {(hasFilters || initialCollection || query) && (
                <button
                  type="button"
                  onClick={() => {
                    setSizeFilter(null);
                    setMaxPrice(null);
                    setParam('collection', null);
                    setParam('q', null);
                  }}
                  className="btn-outline mt-6"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
}
