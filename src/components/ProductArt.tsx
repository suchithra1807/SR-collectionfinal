import { useMemo } from 'react';
import GarmentSvg, { DEFAULT_LOOK, type Look } from '@/components/garment/GarmentSvg';
import { getMaterial, materials } from '@/config/materialConfig';
import { fabricFromMaterial, garmentTypeFor } from '@/lib/studioLook';
import type { Product } from '@/lib/types';

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/**
 * Illustrated product preview, used until product photography is added.
 * The garment is drawn from the product's `fabric:` and `look:` tags, so each piece looks distinct.
 */
export default function ProductArt({
  product,
  view = 'front',
  className = '',
}: {
  product: Pick<Product, 'name' | 'collection' | 'tags'>;
  view?: 'front' | 'back';
  className?: string;
}) {
  const { look, fabric } = useMemo(() => {
    const tags = product.tags ?? [];
    const fabricId = tags.find((t) => t.startsWith('fabric:'))?.slice(7);
    const mat = getMaterial(fabricId) ?? materials[hash(product.name) % materials.length];
    const l: Look = { ...DEFAULT_LOOK };
    for (const t of tags) {
      if (!t.startsWith('look:')) continue;
      const [k, v] = t.slice(5).split('=');
      if (k in l && typeof v === 'string' && k !== 'details') (l as unknown as Record<string, string>)[k] = v;
    }
    return { look: l, fabric: fabricFromMaterial(mat) };
  }, [product.name, product.tags]);

  return (
    <div className={`flex h-full w-full items-end justify-center bg-gradient-to-b from-cream to-sand/60 ${className}`}>
      <GarmentSvg
        type={garmentTypeFor(product.collection)}
        look={look}
        fabric={fabric}
        view={view}
        twin={product.collection === 'MOTHER & DAUGHTER'}
        viewBox={product.collection === 'MOTHER & DAUGHTER' ? '20 15 320 510' : '25 15 250 510'}
        className="h-full w-full p-3"
        title={product.name}
      />
    </div>
  );
}
