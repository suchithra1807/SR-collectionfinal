import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useShop } from '@/context/ShopContext';
import { supabase } from '@/lib/supabase';
import { CATALOGUE_COLLECTIONS, fetchCatalogue, uploadPhoto, type StudioDesign, type StudioMaterial } from '@/lib/catalogue';
import type { CollectionKey } from '@/lib/types';
import { Panel, EmptyState } from '@/components/dashboard/DashboardShell';

/** Seller tool: material types and design photos for SR FIORA, SR STYLE and SR ZIVELLE. */
const DESIGNS_PER_MATERIAL = 20;

const fieldClass =
  'mt-1.5 h-11 w-full rounded-sm border border-ink-200 bg-taupe px-3 text-sm text-ink-900 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500';

function errorText(err: unknown, fallback: string) {
  return (err as { message?: string })?.message || fallback;
}

export default function CatalogueManager() {
  const { showToast } = useShop();
  const [collection, setCollection] = useState<CollectionKey>('SR FIORA');
  const [materials, setMaterials] = useState<StudioMaterial[]>([]);
  const [designs, setDesigns] = useState<StudioDesign[]>([]);
  const [loading, setLoading] = useState(true);
  const [newMaterial, setNewMaterial] = useState('');
  const [materialFile, setMaterialFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<string | null>(null);

  // Seller view: includes inactive items, so reading directly (RLS allows sellers to see all).
  const load = async () => {
    setLoading(true);
    const [m, d] = await Promise.all([
      supabase.from('studio_materials').select('*').eq('collection', collection).order('sort_order').order('name'),
      supabase.from('studio_designs').select('*').eq('collection', collection).order('sort_order').order('name'),
    ]);
    if (m.error || d.error) showToast(errorText(m.error ?? d.error, 'Could not load the designs'));
    setMaterials((m.data ?? []) as StudioMaterial[]);
    setDesigns((d.data ?? []) as StudioDesign[]);
    setLoading(false);
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collection]);

  const addMaterial = async () => {
    if (!newMaterial.trim()) return showToast('Enter the material name, for example Viscose');
    setBusy(true);
    try {
      const image_url = materialFile ? await uploadPhoto('studio-catalogue', materialFile) : null;
      const { error } = await supabase.from('studio_materials').insert({
        collection,
        name: newMaterial.trim(),
        image_url,
        sort_order: materials.length + 1,
      });
      if (error) throw error;
      setNewMaterial('');
      setMaterialFile(null);
      showToast('Material added');
      await load();
    } catch (err) {
      showToast(errorText(err, 'Could not add the material'));
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (table: 'studio_materials' | 'studio_designs', id: string, active: boolean) => {
    const { error } = await supabase.from(table).update({ is_active: !active }).eq('id', id);
    if (error) return showToast(errorText(error, 'Could not change it'));
    await load();
  };

  const removeMaterial = async (m: StudioMaterial) => {
    const { error } = await supabase.from('studio_materials').delete().eq('id', m.id);
    setConfirm(null);
    if (error) return showToast(errorText(error, 'Could not delete the material'));
    showToast('Material and its designs deleted');
    await load();
  };

  const removeDesign = async (d: StudioDesign) => {
    const { error } = await supabase.from('studio_designs').delete().eq('id', d.id);
    setConfirm(null);
    if (error) return showToast(errorText(error, 'Could not delete the design'));
    showToast('Design deleted');
    await load();
  };

  const addDesigns = async (material: StudioMaterial, files: FileList | null) => {
    if (!files || files.length === 0) return;
    const existing = designs.filter((d) => d.material_id === material.id).length;
    if (existing + files.length > DESIGNS_PER_MATERIAL) {
      return showToast(
        `${material.name} can hold ${DESIGNS_PER_MATERIAL} designs. It has ${existing}, so you can add ${
          DESIGNS_PER_MATERIAL - existing
        } more.`
      );
    }
    setBusy(true);
    try {
      const rows: Record<string, unknown>[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const image_url = await uploadPhoto('studio-catalogue', file);
        rows.push({
          material_id: material.id,
          collection,
          name: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() || `Design ${existing + i + 1}`,
          image_url,
          sort_order: existing + i + 1,
        });
      }
      const { error } = await supabase.from('studio_designs').insert(rows);
      if (error) throw error;
      showToast(`${rows.length} design${rows.length === 1 ? '' : 's'} added to ${material.name}`);
      await load();
    } catch (err) {
      showToast(errorText(err, 'Could not add the designs'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-1.5">
        {CATALOGUE_COLLECTIONS.map((c) => (
          <button
            key={c}
            onClick={() => setCollection(c)}
            className={`rounded-full border px-4 py-1.5 text-[11px] uppercase tracking-widest2 transition-colors ${
              collection === c ? 'border-ink-950 bg-ink-950 text-ivory' : 'border-ink-200 text-ink-600 hover:border-ink-950'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <Panel title="Add a material type">
        <p className="mb-4 text-sm text-ink-500">
          Add the fabric types for {collection}, for example Viscose, Satin and Crepe. Each material gets its own
          design photos (up to {DESIGNS_PER_MATERIAL}).
        </p>
        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="block text-[11px] uppercase tracking-widest2 text-ink-500">
            Material name
            <input className={fieldClass} value={newMaterial} onChange={(e) => setNewMaterial(e.target.value)} placeholder="Viscose" />
          </label>
          <label className="block text-[11px] uppercase tracking-widest2 text-ink-500">
            Material photo
            <input type="file" accept="image/*" className="mt-1.5 block text-sm" onChange={(e) => setMaterialFile(e.target.files?.[0] ?? null)} />
          </label>
          <button onClick={() => void addMaterial()} disabled={busy} className="btn-gold px-5">
            <Plus size={15} /> {busy ? 'Saving…' : 'Add material'}
          </button>
        </div>
      </Panel>

      {loading ? (
        <div className="animate-shimmer h-40 rounded-sm" />
      ) : materials.length === 0 ? (
        <EmptyState title={`No materials for ${collection} yet`} text="Add the first material above." />
      ) : (
        materials.map((m) => {
          const mine = designs.filter((d) => d.material_id === m.id);
          return (
            <section key={m.id} className="card p-6">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="flex items-center gap-4">
                  <div className="h-20 w-16 overflow-hidden rounded-sm bg-warm">
                    {m.image_url && <img src={m.image_url} alt={m.name} className="h-full w-full object-cover" />}
                  </div>
                  <div>
                    <p className="font-display text-2xl font-medium text-ink-950">{m.name}</p>
                    <p className="text-[11px] uppercase tracking-widest2 text-ink-400">
                      {mine.length} of {DESIGNS_PER_MATERIAL} designs · {m.is_active ? 'Shown' : 'Hidden'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button onClick={() => void toggle('studio_materials', m.id, m.is_active)} className="btn-ghost px-3 py-2 text-[11px]">
                    {m.is_active ? 'Hide' : 'Show'}
                  </button>
                  {confirm === `m-${m.id}` ? (
                    <>
                      <button onClick={() => void removeMaterial(m)} className="rounded-sm bg-wine-600 px-3 py-2 text-[11px] uppercase tracking-widest2 text-ivory">
                        Confirm delete
                      </button>
                      <button onClick={() => setConfirm(null)} className="btn-ghost px-3 py-2 text-[11px]">Cancel</button>
                    </>
                  ) : (
                    <button onClick={() => setConfirm(`m-${m.id}`)} className="btn-ghost px-3 py-2 text-[11px] text-wine-600">
                      <Trash2 size={13} /> Delete material
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-6 border-t border-ink-100 pt-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="label-caps">Design photos</p>
                  <label className="btn-outline cursor-pointer px-4 py-2 text-[11px]">
                    <Plus size={14} /> Add designs
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      disabled={busy || mine.length >= DESIGNS_PER_MATERIAL}
                      onChange={(e) => {
                        void addDesigns(m, e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                {mine.length === 0 ? (
                  <p className="mt-4 text-sm text-ink-500">No designs yet for {m.name}.</p>
                ) : (
                  <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                    {mine.map((d) => (
                      <li key={d.id} className="text-sm">
                        <div className="aspect-[3/4] overflow-hidden rounded-sm bg-warm">
                          <img src={d.image_url} alt={d.name} className="h-full w-full object-cover" />
                        </div>
                        <p className="mt-2 truncate text-ink-900">{d.name}</p>
                        <div className="mt-2 flex items-center justify-between text-[11px]">
                          <button onClick={() => void toggle('studio_designs', d.id, d.is_active)} className="text-ink-600 hover:text-ink-950">
                            {d.is_active ? 'Hide' : 'Show'}
                          </button>
                          {confirm === `d-${d.id}` ? (
                            <button onClick={() => void removeDesign(d)} className="text-wine-600">Confirm</button>
                          ) : (
                            <button onClick={() => setConfirm(`d-${d.id}`)} className="text-ink-400 hover:text-wine-600">Delete</button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
