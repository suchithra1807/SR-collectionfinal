import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchCatalogue, isCatalogueCollection, type StudioMaterial } from '@/lib/catalogue';
import type { CollectionKey } from '@/lib/types';

/** Fabric photos for a collection on the shop page. Tapping one opens the studio at that fabric. */
export default function CollectionFabrics({ collection }: { collection: CollectionKey | null }) {
  const [fabrics, setFabrics] = useState<StudioMaterial[]>([]);

  useEffect(() => {
    // Only SR AVELLE is customised. Other collections are bought as shown, with no studio.
    if (collection !== 'SR AVELLE' || !isCatalogueCollection(collection)) {
      setFabrics([]);
      return;
    }
    fetchCatalogue(collection).then((res) => setFabrics(res.materials));
  }, [collection]);

  if (!collection || fabrics.length === 0) return null;

  return (
    <section className="mb-10">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="label-caps">{collection}</p>
          <h2 className="mt-1 font-display text-2xl font-medium text-ink-950">Choose your fabric</h2>
        </div>
        <Link
          to={`/studio?collection=${encodeURIComponent(collection)}`}
          className="text-[11px] uppercase tracking-widest2 text-ink-950 hover:text-gold-700"
        >
          See your customization →
        </Link>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
        {fabrics.map((f) => (
          <Link
            key={f.id}
            to={`/studio?collection=${encodeURIComponent(collection)}&material=${f.id}`}
            className="group"
          >
            <div className="aspect-[3/4] overflow-hidden rounded-sm bg-warm">
              {f.image_url && (
                <img src={f.image_url} alt={f.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              )}
            </div>
            <p className="mt-2 text-sm text-ink-900">{f.name}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
