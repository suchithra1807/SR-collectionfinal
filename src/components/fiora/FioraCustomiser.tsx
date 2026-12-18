import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import FioraProductView from '@/components/fiora/FioraProductView';
import {
  findDesign,
  findMaterial,
  loadFioraCatalog,
  type DesignCollection,
  type FioraCatalog,
  type FioraDesign,
  type MaterialId,
} from '@/lib/fioraCatalog';

/**
 * SR FIORA product display.
 *
 * Fabric type → design → product. A fabric type with a single design opens straight onto it. Tapping
 * a product opens it on the same page, with its whole photograph, size, Add to bag and Buy now.
 */
export default function FioraCustomiser({ collection = 'SR FIORA' }: { collection?: DesignCollection }) {
  const [catalog, setCatalog] = useState<FioraCatalog | null>(null);
  const [failed, setFailed] = useState(false);
  const [material, setMaterial] = useState<MaterialId | null>(null);
  const [designId, setDesignId] = useState<string | null>(null);
  const [productId, setProductId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadFioraCatalog(collection)
      .then((c) => active && setCatalog(c))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [collection]);

  if (failed) {
    return (
      <section className="mb-10 rounded-sm border border-ink-200 bg-warm p-6 text-sm text-mocha">
        {collection} is unavailable right now. Please refresh the page to try again.
      </section>
    );
  }

  if (!catalog) {
    return (
      <section className="mb-10" aria-busy="true" aria-label={`Loading ${collection}`}>
        <div className="h-8 w-72 animate-shimmer rounded" />
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="aspect-[4/5] animate-shimmer rounded-sm" />
          ))}
        </div>
      </section>
    );
  }

  const mat = findMaterial(catalog, material);
  // A fabric type with one design opens directly onto it.
  const design: FioraDesign | null = mat ? findDesign(mat, designId) ?? (mat.designs.length === 1 ? mat.designs[0] : null) : null;
  const product = design?.products.find((p) => p.id === productId) ?? null;

  const backToMaterials = () => {
    setMaterial(null);
    setDesignId(null);
    setProductId(null);
  };
  const backToDesigns = () => {
    setDesignId(null);
    setProductId(null);
  };

  return (
    <section className="mb-12" aria-labelledby="fiora-heading">
      <p className="label-caps text-taupe">{collection}</p>
      <h2 id="fiora-heading" className="mt-1 font-display text-3xl font-medium text-ivory">
        {mat && design ? `${mat.label} · ${design.name}` : mat ? `${mat.label} designs` : 'Choose a fabric'}
      </h2>

      {/* Breadcrumb */}
      {mat && !product && (
        <nav aria-label={`${collection} navigation`} className="mt-4 flex flex-wrap items-center gap-2 text-xs uppercase tracking-widest2">
          <button onClick={backToMaterials} className="inline-flex items-center gap-1.5 text-gold-400 hover:underline">
            <ArrowLeft size={14} /> Fabric type
          </button>
          {design && mat.designs.length > 1 && (
            <>
              <span className="text-taupe">/</span>
              <button onClick={backToDesigns} className="text-gold-400 hover:underline">
                {mat.label} designs
              </button>
            </>
          )}
          {design && (
            <>
              <span className="text-taupe">/</span>
              <span className="text-beige">{design.name}</span>
            </>
          )}
        </nav>
      )}

      {/* Fabric types */}
      {!mat && (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {catalog.materials.map((m) => {
            const cover = m.designs[0]?.products[0]?.image;
            const count = m.designs.reduce((n, d) => n + d.products.length, 0);
            return (
              <button
                key={m.id}
                disabled={m.designs.length === 0}
                onClick={() => setMaterial(m.id)}
                className="card group overflow-hidden text-left transition-transform duration-300 hover:-translate-y-1 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
              >
                <div className="aspect-[4/5] overflow-hidden bg-warm">
                  {cover ? (
                    <img src={cover} alt="" loading="lazy" className="h-full w-full object-contain" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-ink-500">Coming soon</div>
                  )}
                </div>
                <div className="p-4">
                  <p className="font-display text-2xl text-ink-950">{m.label}</p>
                  <p className="mt-1 text-xs text-ink-500">
                    {m.designs.length === 0
                      ? 'Coming soon'
                      : `${m.designs.length} ${m.designs.length === 1 ? 'design' : 'designs'} · ${count} products`}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Designs of the chosen fabric type */}
      {mat && !design && (
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
          {mat.designs.map((d) => (
            <button
              key={d.id}
              onClick={() => setDesignId(d.id)}
              aria-label={`${d.name}, ${d.products.length} products`}
              className="card group overflow-hidden text-left transition-transform duration-300 hover:-translate-y-1"
            >
              <div className="aspect-[4/5] overflow-hidden bg-warm">
                <img src={d.products[0].image} alt="" loading="lazy" className="h-full w-full object-contain" />
              </div>
              <div className="p-3">
                <p className="text-sm font-medium text-ink-900">{d.name}</p>
                <p className="text-xs text-ink-500">{d.products.length} products</p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* One product, opened in place */}
      {mat && design && product && (
        <div className="mt-8">
          <FioraProductView
            key={product.id}
            product={product}
            designName={design.name}
            collectionLabel={collection}
            onBack={() => setProductId(null)}
          />
        </div>
      )}

      {/* Products of the chosen design */}
      {mat && design && !product && (
        <ul
          className={`mt-6 grid gap-4 ${design.products.length === 1 ? 'mx-auto max-w-md grid-cols-1' : 'grid-cols-2 md:grid-cols-4'}`}
          aria-label={`${design.name} products`}
        >
          {design.products.map((p) => (
            <li key={p.id}>
              <button
                onClick={() => setProductId(p.id)}
                aria-label={`View ${p.name}`}
                className="block w-full overflow-hidden rounded-sm bg-warm text-left transition-shadow hover:shadow-card"
              >
                <div className="aspect-[4/5] overflow-hidden">
                  <img src={p.image} alt={`${design.name}, ${p.name}`} loading="lazy" className="h-full w-full object-contain" />
                </div>
                <p className="px-3 py-2.5 text-sm text-ink-900">{p.name}</p>
              </button>
            </li>
          ))}
        </ul>
      )}

      {mat && mat.designs.length === 0 && <p className="mt-6 text-sm text-ink-500">{mat.label} designs will appear here soon.</p>}
    </section>
  );
}
