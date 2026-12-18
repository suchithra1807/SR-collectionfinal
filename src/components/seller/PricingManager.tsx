import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { useShop } from '@/context/ShopContext';
import { supabase } from '@/lib/supabase';
import { Panel } from '@/components/dashboard/DashboardShell';

/**
 * Seller tool: pricing. Whole-number values only. Saving updates the prices shown on the site.
 * Price of a piece = rate × metres + stitching + extra charge + fixed charge (+ lining, SR AVELLE only).
 */

const FABRICS = ['crepe', 'viscose', 'satin'] as const;
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'] as const;
type Fabric = (typeof FABRICS)[number];

interface CategoryRow {
  category: string;
  collection: string;
  stitching: number;
  extra_charge: number;
  fixed_charge: number;
  lining_charge: number;
  lining_allowed: boolean;
}
interface MetresRow {
  category: string;
  fabric: Fabric;
  size: string;
  metres: number;
}

const CATEGORY_TITLE: Record<string, string> = {
  frock: 'FIORA · Frock',
  top: 'STYLE · Tops',
  coord: 'AVELLE · Co-ord Set',
  kurti: 'ZIVELLE · Short Kurti',
};

const fieldClass =
  'h-10 w-full rounded-sm border border-ink-200 bg-taupe px-3 text-sm text-ink-900 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500';

const isWhole = (v: string, min: number) => /^\d+$/.test(v.trim()) && Number(v) >= min;

function errorText(err: unknown, fallback: string) {
  return (err as { message?: string })?.message || fallback;
}

export default function PricingManager() {
  const { showToast } = useShop();
  const [rates, setRates] = useState<Record<Fabric, string>>({ crepe: '', viscose: '', satin: '' });
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [metres, setMetres] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    const [r, c, m] = await Promise.all([
      supabase.from('fabric_rates').select('fabric, rate_per_metre'),
      supabase.from('category_pricing').select('category, collection, stitching, extra_charge, fixed_charge, lining_charge, lining_allowed').order('category'),
      supabase.from('fabric_metres').select('category, fabric, size, metres'),
    ]);
    const err = r.error ?? c.error ?? m.error;
    if (err) showToast(errorText(err, 'Could not load pricing'));
    const nextRates = { crepe: '', viscose: '', satin: '' } as Record<Fabric, string>;
    ((r.data ?? []) as { fabric: Fabric; rate_per_metre: number }[]).forEach((x) => (nextRates[x.fabric] = String(x.rate_per_metre)));
    setRates(nextRates);
    setCategories((c.data ?? []) as CategoryRow[]);
    const nextMetres: Record<string, string> = {};
    ((m.data ?? []) as MetresRow[]).forEach((x) => (nextMetres[`${x.category}|${x.fabric}|${x.size}`] = String(x.metres)));
    setMetres(nextMetres);
    setLoading(false);
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setCat = (category: string, field: keyof CategoryRow, value: string) =>
    setCategories((cur) => cur.map((c) => (c.category === category ? { ...c, [field]: value } : c)));

  const save = async () => {
    for (const f of FABRICS) {
      if (!isWhole(rates[f], 0)) return showToast(`Enter a whole-number rate for ${f}`);
    }
    for (const c of categories) {
      for (const field of ['stitching', 'extra_charge', 'fixed_charge', 'lining_charge'] as const) {
        if (!isWhole(String(c[field]), 0)) return showToast(`Enter whole rupees for ${CATEGORY_TITLE[c.category]}`);
      }
    }
    for (const c of categories) {
      for (const f of FABRICS) {
        for (const s of SIZES) {
          const v = metres[`${c.category}|${f}|${s}`] ?? '';
          if (!isWhole(v, 1)) return showToast(`Enter whole metres (1 or more) for ${CATEGORY_TITLE[c.category]}, ${f}, ${s}`);
        }
      }
    }

    setBusy(true);
    try {
      const { error: e1 } = await supabase.from('fabric_rates').upsert(
        FABRICS.map((f) => ({ fabric: f, rate_per_metre: Number(rates[f]) })),
        { onConflict: 'fabric' }
      );
      if (e1) throw e1;

      const { error: e2 } = await supabase.from('category_pricing').upsert(
        categories.map((c) => ({
          category: c.category,
          collection: c.collection,
          stitching: Number(c.stitching),
          extra_charge: Number(c.extra_charge),
          fixed_charge: Number(c.fixed_charge),
          lining_charge: Number(c.lining_charge),
          lining_allowed: c.lining_allowed,
        })),
        { onConflict: 'category' }
      );
      if (e2) throw e2;

      const rows = categories.flatMap((c) =>
        FABRICS.flatMap((f) =>
          SIZES.map((s) => ({ category: c.category, fabric: f, size: s, metres: Number(metres[`${c.category}|${f}|${s}`]) }))
        )
      );
      const { error: e3 } = await supabase.from('fabric_metres').upsert(rows, { onConflict: 'category,fabric,size' });
      if (e3) throw e3;

      const { data: updated, error: e4 } = await supabase.rpc('refresh_product_prices');
      if (e4) throw e4;
      showToast(`Pricing saved. ${updated ?? 0} products updated.`);
      await load();
    } catch (err) {
      showToast(errorText(err, 'Could not save pricing'));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="animate-shimmer h-40 rounded-sm" />;

  return (
    <div className="space-y-6">
      <Panel title="Fabric rate per metre (₹)">
        <div className="grid gap-4 sm:grid-cols-3">
          {FABRICS.map((f) => (
            <label key={f} className="block text-[11px] uppercase tracking-widest2 text-ink-500">
              {f}
              <input
                inputMode="numeric"
                className={fieldClass}
                value={rates[f]}
                onChange={(e) => setRates((cur) => ({ ...cur, [f]: e.target.value }))}
              />
            </label>
          ))}
        </div>
      </Panel>

      {categories.map((c) => (
        <Panel key={c.category} title={CATEGORY_TITLE[c.category] ?? c.category}>
          <div className="grid gap-4 sm:grid-cols-4">
            {(
              [
                ['stitching', 'Stitching (₹)'],
                ['extra_charge', 'Extra charge (₹)'],
                ['fixed_charge', 'Fixed charge (₹)'],
                ['lining_charge', 'Lining charge (₹)'],
              ] as const
            ).map(([field, label]) => (
              <label key={field} className="block text-[11px] uppercase tracking-widest2 text-ink-500">
                {label}
                <input
                  inputMode="numeric"
                  className={fieldClass}
                  value={String(c[field])}
                  disabled={field === 'lining_charge' && !c.lining_allowed}
                  onChange={(e) => setCat(c.category, field, e.target.value)}
                />
              </label>
            ))}
          </div>
          {!c.lining_allowed && <p className="mt-2 text-xs text-ink-500">Lining is not offered for this collection.</p>}

          <div className="mt-6 overflow-x-auto">
            <p className="label-caps mb-2 text-ink-500">Metres of fabric by size</p>
            <table className="w-full min-w-[320px] text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-widest2 text-ink-500">
                  <th className="py-2 pr-3">Size</th>
                  {FABRICS.map((f) => (
                    <th key={f} className="py-2 pr-3">{f}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {SIZES.map((s) => (
                  <tr key={s} className="border-t border-ink-100">
                    <td className="py-2 pr-3 font-medium">{s}</td>
                    {FABRICS.map((f) => {
                      const key = `${c.category}|${f}|${s}`;
                      return (
                        <td key={f} className="py-2 pr-3">
                          <input
                            inputMode="numeric"
                            className={`${fieldClass} w-24`}
                            value={metres[key] ?? ''}
                            onChange={(e) => setMetres((cur) => ({ ...cur, [key]: e.target.value }))}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ))}

      <div>
        <button onClick={() => void save()} disabled={busy} className="btn-gold px-6">
          <Save size={15} /> {busy ? 'Saving…' : 'Save pricing'}
        </button>
      </div>
    </div>
  );
}
