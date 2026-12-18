import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { useShop } from '@/context/ShopContext';
import { supabase } from '@/lib/supabase';
import { Panel, EmptyState } from '@/components/dashboard/DashboardShell';

type Kind = 'manufacturing' | 'stitching';

export interface Vendor {
  id: string;
  kind: Kind;
  name: string;
  city: string | null;
  contact_phone: string | null;
  user_id: string | null;
  capacity: number;
  priority: number;
  lead_days: number;
  is_active: boolean;
}

interface Capability {
  vendor_id: string;
  kind: 'fabric' | 'garment';
  value: string;
}

const field =
  'mt-1.5 h-10 w-full rounded-sm border border-ink-200 bg-taupe px-3 text-sm text-ink-900 focus:border-gold-500 focus:outline-none';

function errorText(err: unknown, fallback: string) {
  return (err as { message?: string })?.message || fallback;
}

/** Owner: manufacturing and stitching units, their capacity, capabilities and logins. */
export default function VendorsPanel({ onChanged }: { onChanged?: () => void }) {
  const { showToast } = useShop();
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [caps, setCaps] = useState<Capability[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState({
    kind: 'manufacturing' as Kind,
    name: '',
    city: '',
    contact_phone: '',
    capacity: '5',
    priority: '100',
    lead_days: '7',
  });
  const [capText, setCapText] = useState<Record<string, string>>({});
  const [loginEmail, setLoginEmail] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const [v, c] = await Promise.all([
      supabase.from('vendors').select('*').order('kind').order('priority').order('name'),
      supabase.from('vendor_capabilities').select('vendor_id, kind, value'),
    ]);
    if (v.error) showToast(errorText(v.error, 'Could not load vendors'));
    setVendors((v.data ?? []) as Vendor[]);
    setCaps((c.data ?? []) as Capability[]);
    setLoading(false);
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addVendor = async () => {
    if (!draft.name.trim()) return showToast('Enter the vendor name');
    setBusy(true);
    const { error } = await supabase.from('vendors').insert({
      kind: draft.kind,
      name: draft.name.trim(),
      city: draft.city.trim() || null,
      contact_phone: draft.contact_phone.trim() || null,
      capacity: Math.max(0, Number(draft.capacity) || 0),
      priority: Number(draft.priority) || 100,
      lead_days: Math.max(1, Number(draft.lead_days) || 7),
    });
    setBusy(false);
    if (error) return showToast(errorText(error, 'Could not add the vendor'));
    setDraft({ ...draft, name: '', city: '', contact_phone: '' });
    showToast('Vendor added. Now link their login and set what they can do.');
    await load();
    onChanged?.();
  };

  const update = async (v: Vendor, patch: Partial<Vendor>) => {
    const { error } = await supabase.from('vendors').update(patch).eq('id', v.id);
    if (error) return showToast(errorText(error, 'Could not save'));
    showToast('Saved');
    await load();
    onChanged?.();
  };

  const saveCapabilities = async (v: Vendor) => {
    const kind = v.kind === 'manufacturing' ? 'fabric' : 'garment';
    const values = Array.from(
      new Set(
        (capText[v.id] ?? capabilityText(v.id))
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean)
      )
    );
    setBusy(true);
    const { error: delError } = await supabase.from('vendor_capabilities').delete().eq('vendor_id', v.id);
    if (delError) {
      setBusy(false);
      return showToast(errorText(delError, 'Could not update what this vendor can do'));
    }
    if (values.length) {
      const { error } = await supabase
        .from('vendor_capabilities')
        .insert(values.map((value) => ({ vendor_id: v.id, kind, value })));
      if (error) {
        setBusy(false);
        return showToast(errorText(error, 'Could not save'));
      }
    }
    setBusy(false);
    showToast('What this vendor can do is saved');
    await load();
  };

  const linkLogin = async (v: Vendor) => {
    const email = (loginEmail[v.id] ?? '').trim();
    if (!email) return showToast('Enter the email of the vendor login');
    setBusy(true);
    const { error } = await supabase.rpc('link_vendor_login', { p_vendor: v.id, p_email: email });
    setBusy(false);
    if (error) return showToast(errorText(error, 'Could not link the login'));
    showToast('Login linked');
    await load();
  };

  const capabilityText = (vendorId: string) =>
    caps
      .filter((c) => c.vendor_id === vendorId)
      .map((c) => c.value)
      .join(', ');

  return (
    <div className="space-y-6">
      <AutomationSettings />
      <Panel title="Add a vendor">
        <p className="mb-4 text-sm text-ink-500">
          Add each manufacturing unit (fabric) and stitching unit (garments). Lower priority numbers are tried first
          when work is assigned. Each vendor's login is created in Supabase, then linked below.
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block text-[11px] uppercase tracking-widest2 text-ink-500">
            Type
            <select className={field} value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as Kind })}>
              <option value="manufacturing">Manufacturing (fabric)</option>
              <option value="stitching">Stitching</option>
            </select>
          </label>
          <label className="block text-[11px] uppercase tracking-widest2 text-ink-500">
            Name
            <input className={field} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          </label>
          <label className="block text-[11px] uppercase tracking-widest2 text-ink-500">
            City
            <input className={field} value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} />
          </label>
          <label className="block text-[11px] uppercase tracking-widest2 text-ink-500">
            Phone
            <input className={field} value={draft.contact_phone} onChange={(e) => setDraft({ ...draft, contact_phone: e.target.value })} />
          </label>
          <label className="block text-[11px] uppercase tracking-widest2 text-ink-500">
            Capacity (open jobs at once)
            <input type="number" min={0} className={field} value={draft.capacity} onChange={(e) => setDraft({ ...draft, capacity: e.target.value })} />
          </label>
          <label className="block text-[11px] uppercase tracking-widest2 text-ink-500">
            Priority (lower first)
            <input type="number" className={field} value={draft.priority} onChange={(e) => setDraft({ ...draft, priority: e.target.value })} />
          </label>
          <label className="block text-[11px] uppercase tracking-widest2 text-ink-500">
            Lead time (days)
            <input type="number" min={1} className={field} value={draft.lead_days} onChange={(e) => setDraft({ ...draft, lead_days: e.target.value })} />
          </label>
        </div>
        <button onClick={() => void addVendor()} disabled={busy} className="btn-gold mt-5 px-5">
          <Plus size={15} /> Add vendor
        </button>
      </Panel>

      {loading ? (
        <div className="animate-shimmer h-40 rounded-sm" />
      ) : vendors.length === 0 ? (
        <EmptyState title="No vendors yet" text="Add your manufacturing and stitching units above." />
      ) : (
        vendors.map((v) => (
          <section key={v.id} className="card p-6">
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="font-display text-xl font-medium text-ink-950">{v.name}</p>
                <p className="text-[11px] uppercase tracking-widest2 text-ink-400">
                  {v.kind === 'manufacturing' ? 'Manufacturing' : 'Stitching'} · {v.city || 'City not set'} · capacity {v.capacity} · priority {v.priority}
                </p>
                <p className="mt-1 text-xs text-ink-500">
                  Login: {v.user_id ? 'linked' : 'not linked yet'}
                </p>
              </div>
              <button onClick={() => void update(v, { is_active: !v.is_active })} className="btn-ghost px-3 py-2 text-[11px]">
                {v.is_active ? 'Disable vendor' : 'Enable vendor'}
              </button>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div>
                <label className="block text-[11px] uppercase tracking-widest2 text-[#5E4338]">
                  {v.kind === 'manufacturing'
                    ? 'Fabrics this unit can prepare (comma separated, e.g. Cotton, Viscose)'
                    : 'Collections this unit can stitch (comma separated, e.g. SR FIORA, SR STYLE)'}
                  <textarea
                    rows={2}
                    className="mt-1.5 w-full rounded-sm border border-ink-200 bg-taupe px-3 py-2 text-sm normal-case tracking-normal"
                    value={capText[v.id] ?? capabilityText(v.id)}
                    onChange={(e) => setCapText({ ...capText, [v.id]: e.target.value })}
                  />
                </label>
                <button onClick={() => void saveCapabilities(v)} disabled={busy} className="btn-outline mt-3 px-4 py-2 text-[11px]">
                  Save what this vendor can do
                </button>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-widest2 text-ink-500">
                  Vendor login email
                  <input
                    className={field}
                    value={loginEmail[v.id] ?? ''}
                    onChange={(e) => setLoginEmail({ ...loginEmail, [v.id]: e.target.value })}
                    placeholder="vendor@example.com"
                  />
                </label>
                <button onClick={() => void linkLogin(v)} disabled={busy} className="btn-outline mt-3 px-4 py-2 text-[11px]">
                  Link this login
                </button>
                <p className="mt-2 text-[11px] text-ink-400">
                  The vendor signs in at /vendor/login with this email and the password you set.
                </p>
              </div>
            </div>
          </section>
        ))
      )}
    </div>
  );
}

interface Setting {
  key: string;
  value: number;
  label: string;
}

/** Owner-editable timings used by the automatic checks. */
function AutomationSettings() {
  const { showToast } = useShop();
  const [rows, setRows] = useState<Setting[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase
      .from('business_settings')
      .select('key, value, label')
      .order('key')
      .then(({ data, error }) => {
        if (error) return showToast('Could not load the automation settings');
        setRows((data ?? []) as Setting[]);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async () => {
    setSaving(true);
    for (const r of rows) {
      const { error } = await supabase.from('business_settings').update({ value: r.value, updated_at: new Date().toISOString() }).eq('key', r.key);
      if (error) {
        setSaving(false);
        return showToast(errorText(error, 'Could not save the settings'));
      }
    }
    setSaving(false);
    showToast('Automation settings saved');
  };

  return (
    <Panel title="Automation">
      <p className="mb-4 text-sm text-ink-500">
        These timings control when jobs are passed on, flagged or reported late. Checks run automatically every 15
        minutes when scheduling is enabled, and you can run them any time from Alerts.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {rows.map((r) => (
          <label key={r.key} className="block text-[11px] uppercase tracking-widest2 text-ink-500">
            {r.label}
            <input
              type="number"
              min={1}
              className={field}
              value={r.value}
              onChange={(e) =>
                setRows((list) => list.map((x) => (x.key === r.key ? { ...x, value: Number(e.target.value) } : x)))
              }
            />
          </label>
        ))}
      </div>
      <button onClick={() => void save()} disabled={saving || rows.length === 0} className="btn-gold mt-5 px-5">
        {saving ? 'Saving…' : 'Save automation settings'}
      </button>
    </Panel>
  );
}
