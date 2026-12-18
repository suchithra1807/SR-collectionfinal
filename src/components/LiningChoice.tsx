import { formatINR } from '@/lib/types';

/** With or without lining. Shown after the size is chosen, and required before adding to the bag. */
export default function LiningChoice({
  value,
  onChange,
  charge,
}: {
  value: boolean | null;
  onChange: (lining: boolean) => void;
  charge: number;
}) {
  const options: { lining: boolean; label: string; note: string | null }[] = [
    { lining: false, label: 'Without lining', note: null },
    { lining: true, label: 'With lining', note: charge > 0 ? `+ ${formatINR(charge)}` : 'Lining charge applies' },
  ];
  return (
    <div>
      <p className="label-caps text-taupe">Lining</p>
      <div className="mt-3 grid grid-cols-2 gap-3" role="radiogroup" aria-label="Lining">
        {options.map((o) => {
          const selected = value === o.lining;
          return (
            <button
              key={o.label}
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(o.lining)}
              className={`rounded-sm border px-4 py-3 text-left transition-colors ${
                selected ? 'border-gold-400 bg-gold-400 text-mocha' : 'border-caramel/50 text-beige hover:border-ivory'
              }`}
            >
              <span className="block text-sm font-medium">{o.label}</span>
              {o.note && <span className={`mt-0.5 block text-xs ${selected ? 'text-mocha/80' : 'text-taupe'}`}>{o.note}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
