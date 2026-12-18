import { useState } from 'react';
import { Check, ImageOff } from 'lucide-react';
import {
  designCategories,
  designsByCategory,
  type DesignSchema,
} from '@/config/designConfig';
import { useStudio } from '@/context/StudioContext';
import DesignThumb from '@/components/garment/DesignThumb';
import type { CollectionKey } from '@/lib/types';

function DesignTile({
  design,
  selected,
  onSelect,
}: {
  design: DesignSchema;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      onClick={onSelect}
      className={`card w-full overflow-hidden text-left transition-all ${
        selected ? 'ring-2 ring-gold-500' : 'hover:shadow-md'
      }`}
    >
      <div className="relative aspect-square w-full border-b border-ink-100 bg-warm">
        {design.thumbnail ? (
          <img src={design.thumbnail} alt={design.name} className="h-full w-full object-cover" />
        ) : design.shape ? (
          <DesignThumb design={design} className="h-full w-full" />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-3 text-center">
            <ImageOff size={18} className="text-ink-300" />
          </div>
        )}
        {selected && (
          <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-gold-600 text-ivory">
            <Check size={14} />
          </span>
        )}
      </div>
      <div className="p-3">
        <h4 className="truncate font-display text-base font-medium text-ink-950">{design.name}</h4>
        <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-ink-500">
          {design.description}
        </p>
      </div>
    </button>
  );
}

export default function DesignGallery({ collection }: { collection: CollectionKey | null }) {
  const [activeCategory, setActiveCategory] = useState(designCategories[0].key);
  const { selection, setDesign, toggleOtherDetail } = useStudio();

  const selectedIdFor = (cat: string): string | null => {
    switch (cat) {
      case 'neck':
        return selection.neckDesignId;
      case 'sleeves':
        return selection.sleeveDesignId;
      case 'back':
        return selection.backDesignId;
      case 'bottom':
        return selection.bottomDesignId;
      case 'hand-length':
        return selection.handLengthId;
      default:
        return null;
    }
  };

  const items = designsByCategory(activeCategory).filter(
    (d) => d.compatibleWith.length === 0 || (collection && d.compatibleWith.includes(collection))
  );

  return (
    <section>
      <div className="mb-4">
        <h3 className="font-display text-2xl font-medium text-ink-950">Choose your designs</h3>
        <p className="mt-1 text-xs text-ink-500">
          Tap a design to apply it. Tap again to remove it.
        </p>
      </div>

      {/* Category tabs */}
      <div className="mb-5 flex flex-wrap gap-1.5">
        {designCategories.map((c) => (
          <button
            key={c.key}
            onClick={() => setActiveCategory(c.key)}
            className={`rounded-full border px-4 py-1.5 text-[11px] uppercase tracking-widest2 transition-colors ${
              activeCategory === c.key
                ? 'border-ink-950 bg-ink-950 text-ivory'
                : 'border-caramel/50 text-taupe hover:border-ivory hover:text-ivory'
            }`}
            title={c.blurb}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.length === 0 ? (
          <p className="col-span-full rounded-sm border border-ink-100 bg-taupe p-6 text-sm text-ink-500">
            No designs registered in this category yet.
          </p>
        ) : (
          items.map((d: DesignSchema) => {
            const cat = d.category;
            const selected =
              cat === 'other'
                ? selection.otherDetailIds.includes(d.id)
                : selectedIdFor(cat) === d.id;
            return (
              <DesignTile
                key={d.id}
                design={d}
                selected={selected}
                onSelect={() => {
                  if (cat === 'other') toggleOtherDetail(d.id);
                  else setDesign(cat, selected ? null : d.id);
                }}
              />
            );
          })
        )}
      </div>

    </section>
  );
}
