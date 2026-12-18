import { Check, Clock3, PackageX } from 'lucide-react';
import {
  materials,
  type MaterialAvailability,
  type MaterialSchema,
} from '@/config/materialConfig';
import { useStudio } from '@/context/StudioContext';
import FabricSwatch from '@/components/garment/FabricSwatch';

const availabilityMeta: Record<
  MaterialAvailability,
  { label: string; className: string; icon: typeof Check }
> = {
  'in-stock': { label: 'In stock', className: 'text-success-600', icon: Check },
  'low-stock': { label: 'Low stock', className: 'text-warning-600', icon: Clock3 },
  'made-to-order': { label: 'Made to order', className: 'text-ink-500', icon: Clock3 },
  unavailable: { label: 'Unavailable', className: 'text-ink-400', icon: PackageX },
};

export function MaterialCard({
  material,
  selected,
  onSelect,
}: {
  material: MaterialSchema;
  selected: boolean;
  onSelect: () => void;
}) {
  const meta = availabilityMeta[material.availability];
  const Icon = meta.icon;
  const disabled = material.availability === 'unavailable';

  return (
    <button
      onClick={onSelect}
      disabled={disabled}
      className={`card w-full overflow-hidden text-left transition-all ${
        selected ? 'ring-2 ring-gold-500' : 'hover:shadow-md'
      } ${disabled ? 'opacity-60' : ''}`}
    >
      <div className="relative aspect-[4/3] w-full border-b border-ink-100">
        <FabricSwatch material={material} className="h-full w-full object-cover" />
        {selected && (
          <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-gold-600 text-ivory">
            <Check size={14} />
          </span>
        )}
      </div>
      <div className="p-3.5">
        <div className="flex items-center justify-between gap-2">
          <h4 className="truncate font-display text-base font-medium text-ink-950">
            {material.name}
          </h4>
          <span
            className="h-4 w-4 shrink-0 rounded-full border border-ink-200"
            style={{ background: material.color }}
            title={material.color}
          />
        </div>
        <p className="mt-0.5 text-xs text-ink-500">{material.pattern}</p>
        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-ink-400">{material.description}</p>
        <p className={`mt-1.5 flex items-center gap-1 text-[11px] ${meta.className}`}>
          <Icon size={11} /> {meta.label}
        </p>
      </div>
    </button>
  );
}

export default function MaterialGallery() {
  const { selection, setMaterial } = useStudio();

  return (
    <section>
      <div className="mb-4 flex items-baseline justify-between">
        <h3 className="font-display text-2xl font-medium text-ink-950">Choose your material</h3>
        <span className="text-[11px] uppercase tracking-widest2 text-ink-400">
          {materials.length} options
        </span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {materials.map((m) => (
          <MaterialCard
            key={m.id}
            material={m}
            selected={selection.materialId === m.id}
            onSelect={() => setMaterial(m.id)}
          />
        ))}
      </div>
    </section>
  );
}
