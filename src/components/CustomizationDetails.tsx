import { Scissors } from 'lucide-react';
import { describeSelection, selectionFromRow } from '@/lib/studioLook';
import type { Customization } from '@/lib/types';

/** Compact "Customized piece" block listing the material and design choices. */
export default function CustomizationDetails({ customization }: { customization?: Customization | null }) {
  if (!customization) {
    return (
      <p className="mt-1 flex items-center gap-1 text-xs text-gold-700">
        <Scissors size={11} /> Customized piece
      </p>
    );
  }
  const lines = describeSelection(selectionFromRow(customization)).filter((l) => l.label !== 'Size');
  return (
    <div className="mt-2 rounded-sm bg-warm p-2.5">
      <p className="flex items-center gap-1 text-[10px] uppercase tracking-widest2 text-gold-700">
        <Scissors size={11} /> Customized piece
      </p>
      <ul className="mt-1.5 space-y-0.5 text-[11px] text-ink-600">
        {lines.map((l) => (
          <li key={l.label}>
            <span className="text-ink-400">{l.label}:</span> {l.value}
          </li>
        ))}
      </ul>
    </div>
  );
}
