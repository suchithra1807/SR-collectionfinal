import { supabase } from '@/lib/supabase';
import type { CollectionKey } from '@/lib/types';

/** Collections that use the photo catalogue (material → designs) in the studio. */
export const CATALOGUE_COLLECTIONS: CollectionKey[] = ['SR FIORA', 'SR STYLE', 'SR ZIVELLE', 'SR AVELLE'];

export const isCatalogueCollection = (c: CollectionKey | null | undefined): boolean =>
  !!c && (CATALOGUE_COLLECTIONS as string[]).includes(c);

export interface StudioMaterial {
  id: string;
  collection: CollectionKey;
  name: string;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
}

export interface StudioDesign {
  id: string;
  material_id: string;
  collection: CollectionKey;
  name: string;
  image_url: string;
  sort_order: number;
  is_active: boolean;
}

/** Active materials for a collection, with their active designs. Public data only. */
export async function fetchCatalogue(collection: CollectionKey): Promise<{
  materials: StudioMaterial[];
  designs: StudioDesign[];
  error: string | null;
}> {
  const [m, d] = await Promise.all([
    supabase
      .from('studio_materials')
      .select('*')
      .eq('collection', collection)
      .eq('is_active', true)
      .order('sort_order')
      .order('name'),
    supabase
      .from('studio_designs')
      .select('*')
      .eq('collection', collection)
      .eq('is_active', true)
      .order('sort_order')
      .order('name'),
  ]);
  const error = m.error?.message ?? d.error?.message ?? null;
  return {
    materials: (m.data ?? []) as StudioMaterial[],
    designs: (d.data ?? []) as StudioDesign[],
    error,
  };
}

/** Uploads a photo to a Supabase Storage bucket and returns its public URL. */
export async function uploadPhoto(bucket: string, file: File): Promise<string> {
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `${Date.now()}-${safe}`;
  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, file, { upsert: false, contentType: file.type || undefined });
  if (error) throw error;
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
