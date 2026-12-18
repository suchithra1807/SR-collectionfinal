import { useEffect, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, XCircle } from 'lucide-react';
import { useShop } from '@/context/ShopContext';
import { supabase } from '@/lib/supabase';
import { formatINR } from '@/lib/types';
import { ORDER_STATUSES, statusLabel, statusTone } from '@/lib/orderStatus';
import { EmptyState, OrderTrack, PAYMENT_LABEL } from '@/components/dashboard/DashboardShell';

export interface OwnerOrderItem {
  id: string;
  product_name: string;
  product_collection: string;
  unit_price: number;
  quantity: number;
  size: string | null;
  color: string | null;
  customization_id: string | null;
  customization_summary?: string | null;
}

export interface OwnerOrder {
  id: string;
  order_number: string | null;
  status: string;
  total: number;
  shipping_address: Record<string, unknown>;
  payment_method: string;
  payment_status: string;
  payment_reference: string | null;
  rejection_reason?: string | null;
  due_at?: string | null;
  created_at: string;
  order_items: OwnerOrderItem[];
}

interface OrderEvent {
  id: string;
  event_type: string;
  from_status: string | null;
  to_status: string | null;
  note: string | null;
  created_at: string;
}

const TONE: Record<string, string> = {
  attention: 'border-gold-200 bg-beige text-gold-800',
  progress: 'border-ink-200 bg-beige text-ink-700',
  done: 'border-success-100 bg-success-100 text-success-600',
  stopped: 'border-wine-100 bg-wine-100 text-wine-700',
};

const btnPrimary = 'btn-gold px-4 py-2.5 text-[11px]';
const btnOutline = 'btn-outline px-4 py-2.5 text-[11px]';

function errorText(err: unknown, fallback: string) {
  return (err as { message?: string })?.message || fallback;
}

function describe(e: OrderEvent): string {
  if (e.event_type === 'order_placed') return 'Order placed by the customer';
  if (e.event_type === 'payment_changed') {
    return `Payment: ${PAYMENT_LABEL[e.from_status ?? ''] ?? e.from_status} → ${PAYMENT_LABEL[e.to_status ?? ''] ?? e.to_status}`;
  }
  const from = e.from_status ? statusLabel(e.from_status) : '—';
  const to = e.to_status ? statusLabel(e.to_status) : '—';
  return `${from} → ${to}${e.note ? ` · ${e.note}` : ''}`;
}

interface JobRow {
  id: string;
  order_id: string;
  stage: 'manufacturing' | 'stitching';
  status: string;
  rejection_reason: string | null;
  vendor: { name: string } | null;
}

interface VendorOption {
  id: string;
  kind: 'manufacturing' | 'stitching';
  name: string;
  is_active: boolean;
}

export default function OrdersPanel({
  orders,
  onChanged,
}: {
  orders: OwnerOrder[];
  onChanged: () => Promise<void>;
}) {
  const { showToast } = useShop();
  const [filter, setFilter] = useState<string>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [events, setEvents] = useState<Record<string, OrderEvent[]>>({});
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [vendorList, setVendorList] = useState<VendorOption[]>([]);
  const [pick, setPick] = useState<Record<string, string>>({});

  const loadJobs = async () => {
    const [j, v] = await Promise.all([
      supabase
        .from('order_assignments')
        .select('id, order_id, stage, status, rejection_reason, vendor:vendors(name)')
        .order('offered_at', { ascending: true }),
      supabase.from('vendors').select('id, kind, name, is_active').eq('is_active', true).order('name'),
    ]);
    setJobs((j.data ?? []) as unknown as JobRow[]);
    setVendorList((v.data ?? []) as VendorOption[]);
  };

  useEffect(() => {
    void loadJobs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders]);

  const assignVendor = async (o: OwnerOrder, stage: 'manufacturing' | 'stitching') => {
    const vendorId = pick[`${o.id}|${stage}`];
    if (!vendorId) return showToast('Choose a vendor first');
    setBusyId(o.id);
    const { error } = await supabase.rpc('owner_assign_vendor', {
      p_order: o.id,
      p_stage: stage,
      p_vendor: vendorId,
    });
    setBusyId(null);
    if (error) return showToast(errorText(error, 'Could not assign the vendor'));
    showToast('Vendor assigned. They have been notified.');
    await onChanged();
    await loadJobs();
  };

  const visible = orders.filter((o) => filter === 'all' || o.status === filter);

  const loadEvents = async (orderId: string) => {
    const { data, error } = await supabase
      .from('order_events')
      .select('*')
      .eq('order_id', orderId)
      .order('created_at', { ascending: true });
    if (error) return showToast(errorText(error, 'Could not load the activity'));
    setEvents((m) => ({ ...m, [orderId]: (data ?? []) as OrderEvent[] }));
  };

  const toggleActivity = async (orderId: string) => {
    if (openId === orderId) return setOpenId(null);
    setOpenId(orderId);
    await loadEvents(orderId);
  };

  const decide = async (o: OwnerOrder, decision: 'approve' | 'reject') => {
    if (decision === 'reject' && reason.trim().length < 3) {
      return showToast('Please give a reason for rejecting this order');
    }
    setBusyId(o.id);
    const { error } = await supabase.rpc('review_order', {
      p_order_id: o.id,
      p_decision: decision,
      p_reason: decision === 'reject' ? reason.trim() : null,
    });
    setBusyId(null);
    if (error) return showToast(errorText(error, 'Could not save the decision'));
    setRejectingId(null);
    setReason('');
    showToast(decision === 'approve' ? 'Order approved' : 'Order rejected and the customer has been told');
    await onChanged();
    if (openId === o.id) await loadEvents(o.id);
  };

  const setStatus = async (o: OwnerOrder, status: string) => {
    setBusyId(o.id);
    const { error } = await supabase.from('orders').update({ status }).eq('id', o.id);
    setBusyId(null);
    if (error) return showToast(errorText(error, 'Could not update the status'));
    showToast(`Status set to ${statusLabel(status)}`);
    await onChanged();
    if (openId === o.id) await loadEvents(o.id);
  };

  const confirmPayment = async (o: OwnerOrder) => {
    const { error } = await supabase
      .from('orders')
      .update({ payment_status: 'paid', paid_at: new Date().toISOString() })
      .eq('id', o.id);
    if (error) return showToast(errorText(error, 'Could not confirm the payment'));
    showToast('Payment confirmed');
    await onChanged();
    if (openId === o.id) await loadEvents(o.id);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="h-10 rounded-sm border border-ink-200 bg-taupe px-3 text-sm"
          aria-label="Filter orders by status"
        >
          <option value="all">All orders</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {statusLabel(s)}
            </option>
          ))}
          <option value="confirmed">Confirmed</option>
          <option value="shipped">Shipped</option>
        </select>
        <span className="text-xs text-ink-400">{visible.length} order(s)</span>
      </div>

      {visible.length === 0 ? (
        <EmptyState title="No orders here" text="Try another filter, or wait for new orders." />
      ) : (
        visible.map((o) => {
          const tone = statusTone(o.status);
          const pending = o.status === 'pending';
          const payable = o.payment_status === 'awaiting_verification' || o.payment_status === 'cod_due';
          return (
            <div key={o.id} className="card p-6">
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <p className="font-display text-xl font-medium text-ink-950">{o.order_number ?? o.id.slice(0, 8)}</p>
                  <p className="text-xs text-ink-400">
                    {new Date(o.created_at).toLocaleString('en-IN')} · {o.payment_method.toUpperCase()}
                    {o.due_at ? ` · Due ${new Date(o.due_at).toLocaleDateString('en-IN')}` : ''}
                    {o.payment_reference ? ` · Ref ${o.payment_reference}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full border px-3 py-1 text-[10px] uppercase tracking-widest2 ${TONE[tone]}`}>
                    {statusLabel(o.status)}
                  </span>
                  <span className="text-sm font-medium text-ink-950">{formatINR(o.total)}</span>
                </div>
              </div>

              {!pending && o.status !== 'cancelled' && (
                <div className="mt-5">
                  <OrderTrack status={o.status} />
                </div>
              )}

              {o.status === 'cancelled' && o.rejection_reason && (
                <p className="mt-4 rounded-sm bg-wine-100 px-4 py-2 text-sm text-wine-700">
                  Not accepted: {o.rejection_reason}
                </p>
              )}

              <ul className="mt-5 divide-y divide-ink-100 border-t border-ink-100 text-sm">
                {(o.order_items ?? []).map((it) => (
                  <li key={it.id} className="flex justify-between gap-3 py-2">
                    <span className="text-ink-800">
                      {it.product_name}
                      <span className="text-ink-500"> · {it.product_collection}</span>
                      {it.size && <span className="text-ink-500"> · Size {it.size}</span>}
                      {it.color && <span className="text-ink-500"> · {it.color}</span>}
                      {it.customization_summary && (
                        <span className="mt-0.5 block text-[11px] text-ink-400">{it.customization_summary}</span>
                      )}
                    </span>
                    <span className="whitespace-nowrap text-ink-600">
                      {it.quantity} × {formatINR(it.unit_price)}
                    </span>
                  </li>
                ))}
              </ul>

              <p className="mt-3 text-xs text-ink-500">
                <span className="font-medium text-ink-700">Ship to: </span>
                {Object.values(o.shipping_address ?? {})
                  .filter((v) => typeof v === 'string' && v.trim() !== '')
                  .join(', ') || 'No address on file'}
              </p>

              {/* Vendor jobs for this order */}
              {o.status !== 'pending' && o.status !== 'cancelled' && (
                <div className="mt-5 space-y-3 border-t border-ink-100 pt-4">
                  <p className="label-caps">Vendors</p>
                  {(['manufacturing', 'stitching'] as const).map((stage) => {
                    const current = jobs.filter((j) => j.order_id === o.id && j.stage === stage);
                    const active = current.find((j) => j.status === 'offered' || j.status === 'accepted');
                    const kind = stage;
                    const options = vendorList.filter((v) => v.kind === kind);
                    return (
                      <div key={stage} className="flex flex-col gap-2 text-sm md:flex-row md:items-center md:justify-between">
                        <div>
                          <span className="text-ink-700">{stage === 'manufacturing' ? 'Fabric preparation' : 'Stitching'}: </span>
                          {active ? (
                            <span className="text-ink-950">
                              {active.vendor?.name} <span className="text-ink-400">({active.status})</span>
                            </span>
                          ) : (
                            <span className="text-ink-400">
                              {current.some((j) => j.status === 'completed') ? 'Completed' : 'Not assigned'}
                            </span>
                          )}
                          {current.filter((j) => j.status === 'rejected').map((j) => (
                            <span key={j.id} className="block text-[11px] text-wine-700">
                              {j.vendor?.name} rejected: {j.rejection_reason}
                            </span>
                          ))}
                        </div>
                        {options.length > 0 && (
                          <div className="flex items-center gap-2">
                            <select
                              value={pick[`${o.id}|${stage}`] ?? ''}
                              onChange={(e) => setPick({ ...pick, [`${o.id}|${stage}`]: e.target.value })}
                              className="h-9 rounded-sm border border-ink-200 bg-taupe px-2 text-xs"
                              aria-label={`Choose ${stage} vendor`}
                            >
                              <option value="">Choose vendor</option>
                              {options.map((v) => (
                                <option key={v.id} value={v.id}>
                                  {v.name}
                                </option>
                              ))}
                            </select>
                            <button
                              onClick={() => void assignVendor(o, stage)}
                              disabled={busyId === o.id}
                              className="btn-outline px-3 py-2 text-[11px]"
                            >
                              {active ? 'Change' : 'Assign'}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Actions */}
              <div className="mt-5 flex flex-wrap items-end gap-3 border-t border-ink-100 pt-4">
                {pending && rejectingId !== o.id && (
                  <>
                    <button
                      onClick={() => void decide(o, 'approve')}
                      disabled={busyId === o.id}
                      className={btnPrimary}
                    >
                      <CheckCircle2 size={14} /> Approve order
                    </button>
                    <button onClick={() => setRejectingId(o.id)} className={btnOutline}>
                      <XCircle size={14} /> Reject
                    </button>
                  </>
                )}

                {pending && rejectingId === o.id && (
                  <div className="w-full space-y-3">
                    <label className="block text-[11px] uppercase tracking-widest2 text-ink-500">
                      Reason for rejecting (the customer will see this)
                      <textarea
                        rows={2}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        className="mt-1.5 w-full rounded-sm border border-ink-200 bg-taupe px-3 py-2 text-sm normal-case tracking-normal"
                      />
                    </label>
                    <div className="flex flex-wrap gap-3">
                      <button
                        onClick={() => void decide(o, 'reject')}
                        disabled={busyId === o.id}
                        className="rounded-sm bg-wine-600 px-4 py-2.5 text-[11px] uppercase tracking-widest2 text-ivory"
                      >
                        Confirm rejection
                      </button>
                      <button
                        onClick={() => {
                          setRejectingId(null);
                          setReason('');
                        }}
                        className="btn-ghost text-[11px]"
                      >
                        Back
                      </button>
                    </div>
                  </div>
                )}

                {!pending && payable && (
                  <button onClick={() => void confirmPayment(o)} className={btnPrimary}>
                    {o.payment_status === 'cod_due' ? 'Mark paid on delivery' : 'Confirm UPI payment'}
                  </button>
                )}

                {!pending && (
                  <label className="text-[10px] uppercase tracking-widest2 text-ink-500">
                    Update status
                    <select
                      value={o.status}
                      disabled={busyId === o.id}
                      onChange={(e) => void setStatus(o, e.target.value)}
                      className="mt-1.5 block h-10 rounded-sm border border-ink-200 bg-taupe px-3 text-sm normal-case tracking-normal text-ink-900"
                    >
                      {ORDER_STATUSES.filter((s) => s !== 'pending').map((s) => (
                        <option key={s} value={s}>
                          {statusLabel(s)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <button onClick={() => void toggleActivity(o.id)} className="btn-ghost ml-auto px-0 text-[11px]">
                  {openId === o.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />} Activity
                </button>
              </div>

              {openId === o.id && (
                <ol className="mt-4 space-y-3 border-l border-gold-200 pl-5">
                  {(events[o.id] ?? []).length === 0 && (
                    <li className="text-sm text-ink-500">No activity recorded yet.</li>
                  )}
                  {(events[o.id] ?? []).map((e) => (
                    <li key={e.id} className="relative text-sm">
                      <span className="absolute -left-[25px] top-1.5 h-2 w-2 rounded-full bg-gold-600" />
                      <p className="text-ink-900">{describe(e)}</p>
                      <p className="text-[11px] text-ink-400">{new Date(e.created_at).toLocaleString('en-IN')}</p>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
