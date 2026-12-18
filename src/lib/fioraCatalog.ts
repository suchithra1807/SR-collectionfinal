import { isSupabaseConfigured, supabase } from '@/lib/supabase';

/**
 * Design display for the collections that are shown as designs: SR FIORA, SR ZIVELLE and SR STYLE.
 *
 * A fabric type (Viscose, Satin, Crepe) has designs. A design has products, one photograph each.
 * Designs come from the database (fiora_designs, fiora_products) or, if that cannot be read, from
 * the collection's static catalogue file.
 *
 * Each product is matched to its row in `products` by its photograph. That row supplies the price,
 * sizes and the id used for the bag and checkout, and only active rows count as for sale.
 */

export type DesignCollection = 'SR FIORA' | 'SR ZIVELLE' | 'SR STYLE';

export const DESIGN_COLLECTIONS: DesignCollection[] = ['SR FIORA', 'SR ZIVELLE', 'SR STYLE'];

export type MaterialId = 'viscose' | 'satin' | 'crepe';

export const MATERIAL_ORDER: MaterialId[] = ['viscose', 'satin', 'crepe'];

export interface FioraProduct {
  id: string;
  name: string;
  image: string;             // absolute path or URL
  productId: string | null;  // products.id, for the bag and checkout. Null = not for sale yet.
  price: number | null;
  priceMax: number | null;
  sizes: string[];
}

export interface FioraDesign {
  id: string;
  name: string;
  products: FioraProduct[];
}

export interface FioraMaterial {
  id: MaterialId;
  label: string;
  designs: FioraDesign[];
}

export interface FioraCatalog {
  materials: FioraMaterial[];
}

export const FIORA_BASE = '/assets/fiora/';

/** Static files are relative to FIORA_BASE. Seller uploads are already absolute URLs. */
export function resolveAsset(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('/')) return path;
  return FIORA_BASE + path;
}

export function findMaterial(c: FioraCatalog, id: MaterialId | null) {
  return c.materials.find((m) => m.id === id) ?? null;
}

export function findDesign(material: FioraMaterial | null, designId: string | null) {
  return material?.designs.find((d) => d.id === designId) ?? null;
}

// ---- static fallback (catalog files written by tools/fiora/build_catalog.py) ----

interface StaticCatalog {
  materials: { id: MaterialId; label: string; designs: { id: string; name: string; products: { id: string; name: string; image: string }[] }[] }[];
}

const staticRequests: Partial<Record<DesignCollection, Promise<StaticCatalog>>> = {};

function staticFile(collection: DesignCollection) {
  if (collection === 'SR FIORA') return 'catalog.json';
  if (collection === 'SR ZIVELLE') return 'catalog-zivelle.json';
  return 'catalog-style.json';
}

function loadStatic(collection: DesignCollection): Promise<StaticCatalog> {
  if (!staticRequests[collection]) {
    staticRequests[collection] = fetch(`${FIORA_BASE}${staticFile(collection)}`)
      .then((r) => {
        if (!r.ok) throw new Error(`catalogue ${r.status}`);
        return r.json() as Promise<StaticCatalog>;
      })
      .catch((err) => {
        delete staticRequests[collection];
        throw err;
      });
  }
  return staticRequests[collection] as Promise<StaticCatalog>;
}

// ---- database ----

interface DesignRow {
  id: string;
  material: MaterialId;
  name: string;
  sort_order: number;
}
interface FioraProductRow {
  id: string;
  design_id: string;
  name: string;
  image_url: string;
  sort_order: number;
}
interface SellableRow {
  id: string;
  images: string[] | null;
  price: number;
  price_max: number | null;
  sizes: string[] | null;
}

async function loadFromDatabase(collection: DesignCollection): Promise<{ designs: DesignRow[]; products: FioraProductRow[] } | null> {
  if (!isSupabaseConfigured) return null;
  const [d, p] = await Promise.all([
    supabase
      .from('fiora_designs')
      .select('id, material, name, sort_order')
      .eq('collection', collection)
      .eq('is_active', true)
      .order('sort_order')
      .order('name'),
    supabase.from('fiora_products').select('id, design_id, name, image_url, sort_order').eq('is_active', true).order('sort_order').order('name'),
  ]);
  if (d.error || p.error) return null;
  return { designs: (d.data ?? []) as DesignRow[], products: (p.data ?? []) as FioraProductRow[] };
}

/** Active products of this collection that are for sale, keyed by their photograph address. */
async function loadSellable(collection: DesignCollection): Promise<Map<string, SellableRow>> {
  const byImage = new Map<string, SellableRow>();
  if (!isSupabaseConfigured) return byImage;
  const { data, error } = await supabase
    .from('products')
    .select('id, images, price, price_max, sizes')
    .eq('collection', collection)
    .eq('is_active', true);
  if (error) return byImage;
  for (const row of (data ?? []) as SellableRow[]) {
    for (const img of row.images ?? []) byImage.set(img, row);
  }
  return byImage;
}

function toProduct(p: { id: string; name: string; image: string }, sellable: Map<string, SellableRow>): FioraProduct {
  const row = sellable.get(p.image);
  return {
    id: p.id,
    name: p.name,
    image: p.image,
    productId: row?.id ?? null,
    price: row?.price ?? null,
    priceMax: row?.price_max ?? null,
    sizes: row?.sizes ?? [],
  };
}

/** The full design display for one collection, with products matched to their sellable rows. */
export async function loadFioraCatalog(collection: DesignCollection): Promise<FioraCatalog> {
  const [db, sellable] = await Promise.all([loadFromDatabase(collection), loadSellable(collection)]);

  if (db) {
    return {
      materials: MATERIAL_ORDER.map((id) => {
        const designs = db.designs
          .filter((d) => d.material === id)
          .map((d) => ({
            id: d.id,
            name: d.name,
            products: db.products
              .filter((p) => p.design_id === d.id)
              .map((p) => toProduct({ id: p.id, name: p.name, image: p.image_url }, sellable)),
          }))
          .filter((d) => d.products.length > 0);
        return { id, label: labelFor(id), designs };
      }),
    };
  }

  const stat = await loadStatic(collection);
  return {
    materials: MATERIAL_ORDER.map((id) => {
      const m = stat.materials.find((x) => x.id === id);
      return {
        id,
        label: labelFor(id),
        designs: (m?.designs ?? [])
          .map((d) => ({
            id: d.id,
            name: d.name,
            products: d.products.map((p) => toProduct({ id: p.id, name: p.name, image: resolveAsset(p.image) }, sellable)),
          }))
          .filter((d) => d.products.length > 0),
      };
    }),
  };
}

function labelFor(id: MaterialId) {
  return id.charAt(0).toUpperCase() + id.slice(1);
}
