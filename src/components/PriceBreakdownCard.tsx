import type { PriceBreakdown } from '@/lib/pricing';
import { formatINR } from '@/lib/types';

const CATEGORY_LABEL: Record<string, string> = {
  frock: 'Frock',
  top: 'Tops',
  coord: 'Co-ord Set',
  kurti: 'Short Kurti',
};

/** The price of one piece, shown in full: fabric, metres, stitching, additional and lining. */
export default function PriceBreakdownCard({ b, dressName }: { b: PriceBreakdown; dressName?: string }) {
  const rows: [string, number | string][] = [
    [`Fabric (${b.metres} m × ${formatINR(b.rate)})`, b.fabric_cost],
    ['Stitching', b.stitching],
    ['Additional charges', b.additional],
  ];
  if (b.lining > 0) rows.push(['Lining', b.lining]);

  return (
    <div className="rounded-sm border border-caramel/40 bg-mocha/40 p-5 text-sm text-beige">
      {dressName && <p className="font-display text-lg text-ivory">{dressName}</p>}
      <dl className="mt-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5">
        <dt className="text-taupe">Category</dt>
        <dd className="text-right">{CATEGORY_LABEL[b.category] ?? b.category}</dd>
        <dt className="text-taupe">Fabric</dt>
        <dd className="text-right capitalize">{b.fabric}</dd>
        <dt className="text-taupe">Size</dt>
        <dd className="text-right">{b.size}</dd>
        <dt className="text-taupe">Fabric required</dt>
        <dd className="text-right">{b.metres} m</dd>
      </dl>
      <div className="mt-4 space-y-1.5 border-t border-caramel/30 pt-4">
        {rows.map(([label, amount]) => (
          <div key={label} className="flex justify-between">
            <span>{label}</span>
            <span>{typeof amount === 'number' ? formatINR(amount) : amount}</span>
          </div>
        ))}
      </div>
      <div className="mt-4 flex justify-between border-t border-caramel/30 pt-4 text-base text-ivory">
        <span>Total</span>
        <span className="font-medium">{formatINR(b.total)}</span>
      </div>
    </div>
  );
}
