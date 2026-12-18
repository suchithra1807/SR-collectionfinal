import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, ShoppingBag } from 'lucide-react';
import { useShop } from '@/context/ShopContext';
import { selectionToRow, useStudio, type CustomizationSelection } from '@/context/StudioContext';
import { registerCatalogueMaterial } from '@/config/materialConfig';
import { getDesign, type DesignCategory } from '@/config/designConfig';
import { supabase } from '@/lib/supabase';
import { fetchCatalogue, type StudioDesign, type StudioMaterial } from '@/lib/catalogue';
import type { Product } from '@/lib/types';

/**
 * Studio for SR FIORA, SR STYLE, SR ZIVELLE and SR AVELLE.
 *
 * 1. Fabric: the customer picks a fabric photo (material).
 * 2. Fabric design: the photos for that fabric (only if the seller has added some).
 * 3–7. Garment choices, five for each: neck, back neck, hand (sleeve style), hand length, pant (hem).
 *
 * Every choice updates the studio selection, so the mannequin changes straight away.
 * A full look needs a fabric and all five garment choices before it can be added to the bag.
 */

interface PartStep {
  key: string;
  label: string;
  category: DesignCategory;
  ids: string[];
  current: (s: CustomizationSelection) => string | null;
}

const PART_STEPS: PartStep[] = [
  {
    key: 'neck',
    label: 'Neck',
    category: 'neck',
    ids: ['neck-round', 'neck-v', 'neck-boat', 'neck-square', 'neck-sweetheart'],
    current: (s) => s.neckDesignId,
  },
  {
    key: 'back',
    label: 'Back neck',
    category: 'back',
    ids: ['back-round', 'back-deep-u', 'back-v', 'back-keyhole', 'back-dori'],
    current: (s) => s.backDesignId,
  },
  {
    key: 'hand',
    label: 'Hand style',
    category: 'sleeves',
    ids: ['sleeve-plain', 'sleeve-puff', 'sleeve-bell', 'sleeve-flutter', 'sleeve-bishop'],
    current: (s) => s.sleeveDesignId,
  },
  {
    key: 'hand-length',
    label: 'Hand length',
    category: 'hand-length',
    ids: ['hand-sleeveless', 'hand-cap', 'hand-short', 'hand-elbow', 'hand-full'],
    current: (s) => s.handLengthId,
  },
  {
    key: 'pant',
    label: 'Pant / hem',
    category: 'bottom',
    ids: ['bottom-straight', 'bottom-aline', 'bottom-flared', 'bottom-tiered', 'bottom-highlow'],
    current: (s) => s.bottomDesignId,
  },
];

export default function CatalogueStudio({ product }: { product: Product | null }) {
  const { collection, productId, selection, setMaterial, setDesign } = useStudio();
  const { session, showToast, addToCart } = useShop();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const [materials, setMaterials] = useState<StudioMaterial[]>([]);
  const [fabricDesigns, setFabricDesigns] = useState<StudioDesign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fabricDesignId, setFabricDesignId] = useState<string | null>(null);
  const [busy, setBusy] = useState<'save' | 'bag' | null>(null);

  useEffect(() => {
    setLoading(true);
    setFabricDesignId(null);
    fetchCatalogue(collection).then((res) => {
      res.materials.forEach(registerCatalogueMaterial);
      setMaterials(res.materials);
      setFabricDesigns(res.designs);
      setError(res.error);
      setLoading(false);
    });
  }, [collection]);

  // Restore a fabric opened from a product page or a link.
  useEffect(() => {
    const requested = params.get('material');
    if (requested && materials.some((m) => m.id === requested) && selection.materialId !== requested) {
      setMaterial(requested);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [materials]);

  const material = materials.find((m) => m.id === selection.materialId) ?? null;
  const fabricOptions = useMemo(
    () => fabricDesigns.filter((d) => d.material_id === selection.materialId),
    [fabricDesigns, selection.materialId]
  );
  const fabricDesign = fabricOptions.find((d) => d.id === fabricDesignId) ?? null;
  const countFor = (id: string) => fabricDesigns.filter((d) => d.material_id === id).length;

  const completedParts = PART_STEPS.filter((p) => p.current(selection)).length;
  const complete = !!material && completedParts === PART_STEPS.length;

  const chooseMaterial = (id: string) => {
    setMaterial(id);
    setFabricDesignId(null);
    const next = new URLSearchParams(params);
    next.set('material', id);
    setParams(next, { replace: true });
  };

  const changeMaterial = () => {
    setMaterial(null);
    setFabricDesignId(null);
    const next = new URLSearchParams(params);
    next.delete('material');
    setParams(next, { replace: true });
  };

  const requireSession = () => {
    if (session) return true;
    showToast('Sign in to continue');
    const next = productId ? `/studio?product=${productId}` : '/studio';
    navigate(`/auth?next=${encodeURIComponent(next)}`);
    return false;
  };

  const title = (productName: string) => {
    const parts = PART_STEPS.map((p) => {
      const id = p.current(selection);
      return id ? getDesign(id)?.name : null;
    }).filter(Boolean);
    return [
      `${productName} — ${material?.name ?? ''}`,
      fabricDesign?.name,
      ...parts,
    ]
      .filter(Boolean)
      .join(' · ');
  };

  const saveRow = async (rowTitle: string) => {
    const row = {
      ...selectionToRow(selection, rowTitle, productId, collection),
      catalogue_material_id: material?.id ?? null,
      catalogue_design_id: fabricDesign?.id ?? null,
    };
    const { data, error: insertError } = await supabase
      .from('customizations')
      .insert(row)
      .select('id')
      .single();
    if (insertError || !data) return null;
    return (data as { id: string }).id;
  };

  const saveDesign = async () => {
    if (!requireSession()) return;
    if (!material) return showToast('Choose a fabric first');
    setBusy('save');
    const id = await saveRow(title(product?.name ?? collection));
    setBusy(null);
    showToast(id ? 'Design saved to your account' : 'Could not save the design — please try again');
  };

  const addToBag = async () => {
    if (!product) return showToast('Choose a piece to customize first');
    if (!selection.size) return showToast('Please choose a size');
    if (!material) return showToast('Choose a fabric first');
    if (!complete) {
      const missing = PART_STEPS.filter((p) => !p.current(selection)).map((p) => p.label);
      return showToast(`Please choose: ${missing.join(', ')}`);
    }
    if (!requireSession()) return;
    setBusy('bag');
    const id = await saveRow(title(product.name));
    if (!id) {
      setBusy(null);
      return showToast('Could not save your design — please try again');
    }
    const res = await addToCart({
      productId: product.id,
      size: selection.size,
      quantity: 1,
      customizationId: id,
    });
    setBusy(null);
    if (res.error) showToast(res.error);
    else navigate('/cart');
  };

  if (loading) return <div className="animate-shimmer h-64 rounded-sm" />;
  if (error) return <p className="text-sm text-[#F4CFC9]">Could not load the fabrics. {error}</p>;

  if (materials.length === 0) {
    return (
      <div className="card p-8 text-center">
        <p className="font-display text-2xl text-ink-950">Fabrics coming soon</p>
        <p className="mx-auto mt-2 max-w-sm text-sm text-ink-500">
          Fabrics for {collection} are being prepared. Please check back shortly.
        </p>
      </div>
    );
  }

  // Step 1: fabric
  if (!material) {
    return (
      <section>
        <p className="label-caps">Step 1 · Choose your fabric</p>
        <h3 className="mt-1 font-display text-2xl font-medium text-ink-950">{collection} fabrics</h3>
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
          {materials.map((m) => (
            <button key={m.id} onClick={() => chooseMaterial(m.id)} className="group text-left">
              <div className="aspect-[3/4] overflow-hidden rounded-sm bg-warm">
                {m.image_url ? (
                  <img
                    src={m.image_url}
                    alt={m.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-ink-400">No photo yet</div>
                )}
              </div>
              <p className="mt-2 font-medium text-ink-950">{m.name}</p>
              {countFor(m.id) > 0 && <p className="text-[11px] text-ink-400">{countFor(m.id)} fabric designs</p>}
            </button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="label-caps">Your fabric</p>
          <p className="mt-1 font-display text-2xl text-ink-950">{material.name}</p>
        </div>
        <button onClick={changeMaterial} className="btn-ghost px-0 text-[11px]">
          <ArrowLeft size={14} /> Change fabric
        </button>
      </div>

      {/* Fabric designs, only when the seller has added them for this fabric */}
      {fabricOptions.length > 0 && (
        <div>
          <p className="label-caps">Fabric design (optional)</p>
          <div className="mt-4 grid grid-cols-3 gap-3 md:grid-cols-5">
            {fabricOptions.map((d) => {
              const on = d.id === fabricDesignId;
              return (
                <button
                  key={d.id}
                  onClick={() => setFabricDesignId(on ? null : d.id)}
                  aria-pressed={on}
                  className={`text-left transition-all ${on ? 'ring-2 ring-gold-500 ring-offset-2' : ''}`}
                >
                  <div className="aspect-[3/4] overflow-hidden rounded-sm bg-warm">
                    <img src={d.image_url} alt={d.name} className="h-full w-full object-cover" />
                  </div>
                  <p className="mt-1.5 truncate text-[11px] text-ink-700">{d.name}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Garment choices: five for each part */}
      {PART_STEPS.map((step, i) => {
        const chosen = step.current(selection);
        return (
          <div key={step.key}>
            <div className="flex items-baseline justify-between gap-3">
              <p className="label-caps">
                Step {i + 2} · {step.label}
              </p>
              {chosen && <p className="text-[11px] text-gold-700">Chosen</p>}
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-5">
              {step.ids.map((id) => {
                const d = getDesign(id);
                if (!d) return null;
                const on = chosen === id;
                return (
                  <button
                    key={id}
                    onClick={() => setDesign(step.category, id)}
                    aria-pressed={on}
                    className={`rounded-sm border p-4 text-left transition-colors ${
                      on ? 'border-ink-950 bg-ink-950 text-ivory' : 'border-ink-200 hover:border-ink-950'
                    }`}
                  >
                    {d.thumbnail && (
                      <div className="mb-3 flex h-28 items-center justify-center rounded-sm bg-warm p-2">
                        <img src={d.thumbnail} alt="" className="h-full w-full object-contain" />
                      </div>
                    )}
                    <p className="text-sm font-medium">{d.name}</p>
                    <p className={`mt-1 text-[11px] leading-relaxed ${on ? 'text-ivory/70' : 'text-ink-500'}`}>
                      {d.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}

      <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="label-caps">Your look</p>
          <p className="mt-1 text-sm text-ink-700">
            {complete
              ? 'Complete. Save it or add it to your bag.'
              : `${completedParts} of ${PART_STEPS.length} garment choices made.`}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button onClick={() => void saveDesign()} disabled={busy !== null} className="btn-outline px-4 py-2.5 text-[11px]">
            <Bookmark size={14} /> {busy === 'save' ? 'Saving…' : 'Save design'}
          </button>
          <button onClick={() => void addToBag()} disabled={busy !== null} className="btn-gold px-4 py-2.5 text-[11px]">
            <ShoppingBag size={14} /> {busy === 'bag' ? 'Adding…' : 'Add to bag'}
          </button>
        </div>
      </div>
    </section>
  );
}
