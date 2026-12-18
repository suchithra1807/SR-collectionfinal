import { useEffect, useState } from 'react';
import { Briefcase, Bell, Upload } from 'lucide-react';
import { useShop } from '@/context/ShopContext';
import { supabase } from '@/lib/supabase';
import { statusLabel } from '@/lib/orderStatus';
import {
  DashboardShell,
  EmptyState,
  Panel,
  type DashTab,
} from '@/components/dashboard/DashboardShell';

type Tab = 'jobs' | 'updates';

interface Job {
  id: string;
  order_id: string;
  stage: 'manufacturing' | 'stitching';
  status: 'offered' | 'accepted' | 'rejected' | 'completed' | 'reassigned';
  offered_at: string;
  rejection_reason: string | null;
}

interface JobDetail {
  job: { id: string; stage: string; status: string; rejection_reason: string | null };
  order: { order_number: string; status: string; created_at: string };
  items: {
    product: string;
    collection: string;
    size: string | null;
    color: string | null;
    quantity: number;
    design: string | null;
    fabric: string | null;
    fabric_category: string | null;
  }[];
  photos: { path: string; note: string | null; created_at: string }[];
}

interface Update {
  id: string;
  title: string;
  body: string | null;
  created_at: string;
}

const STAGE_LABEL = { manufacturing: 'Fabric preparation', stitching: 'Stitching' } as const;

function errorText(err: unknown, fallback: string) {
  return (err as { message?: string })?.message || fallback;
}

export default function VendorDashboard() {
  const { signOut, showToast } = useShop();
  const [tab, setTab] = useState<Tab>('jobs');
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [updates, setUpdates] = useState<Update[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);

  const loadJobs = async () => {
    const { data, error } = await supabase
      .from('order_assignments')
      .select('id, order_id, stage, status, offered_at, rejection_reason')
      .order('offered_at', { ascending: false });
    if (error) showToast(errorText(error, 'Could not load your jobs'));
    setJobs((data ?? []) as Job[]);
  };

  useEffect(() => {
    void loadJobs();
    supabase
      .from('notifications')
      .select('id, title, body, created_at')
      .eq('recipient_role', 'vendor')
      .order('created_at', { ascending: false })
      .limit(30)
      .then(({ data }) => setUpdates((data ?? []) as Update[]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tabs: DashTab[] = [
    { key: 'jobs', label: 'My jobs', icon: Briefcase, badge: jobs?.filter((j) => j.status === 'offered').length || undefined },
    { key: 'updates', label: 'Updates', icon: Bell },
  ];

  return (
    <DashboardShell
      eyebrow="Vendor portal"
      title="Your work"
      subtitle="Only the jobs assigned to you appear here."
      tabs={tabs}
      active={tab}
      onTab={(k) => setTab(k as Tab)}
      onSignOut={() => void signOut()}
    >
      {tab === 'jobs' && (
        <div className="space-y-4">
          {jobs === null ? (
            <div className="animate-shimmer h-40 rounded-sm" />
          ) : jobs.length === 0 ? (
            <EmptyState title="No jobs yet" text="When the SR team assigns you an order, it will appear here." />
          ) : (
            jobs.map((j) => (
              <JobCard
                key={j.id}
                job={j}
                open={openId === j.id}
                onToggle={() => setOpenId(openId === j.id ? null : j.id)}
                onChanged={loadJobs}
              />
            ))
          )}
        </div>
      )}

      {tab === 'updates' && (
        <Panel title="Updates">
          {updates.length === 0 ? (
            <p className="text-sm text-ink-500">No updates yet.</p>
          ) : (
            <ul className="divide-y divide-ink-100">
              {updates.map((u) => (
                <li key={u.id} className="py-3">
                  <p className="text-sm font-medium text-ink-900">{u.title}</p>
                  {u.body && <p className="text-xs text-ink-500">{u.body}</p>}
                  <p className="mt-0.5 text-[11px] text-ink-400">{new Date(u.created_at).toLocaleString('en-IN')}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}
    </DashboardShell>
  );
}

function JobCard({ job, open, onToggle, onChanged }: { job: Job; open: boolean; onToggle: () => void; onChanged: () => Promise<void> }) {
  const { showToast } = useShop();
  const [detail, setDetail] = useState<JobDetail | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});

  const load = async () => {
    const { data, error } = await supabase.rpc('vendor_job_detail', { p_assignment: job.id });
    if (error) return showToast(errorText(error, 'Could not load this job'));
    const d = data as JobDetail;
    setDetail(d);
    const urls: Record<string, string> = {};
    await Promise.all(
      (d.photos ?? []).map(async (p) => {
        const { data: signed } = await supabase.storage.from('vendor-uploads').createSignedUrl(p.path, 3600);
        if (signed?.signedUrl) urls[p.path] = signed.signedUrl;
      })
    );
    setPhotoUrls(urls);
  };

  useEffect(() => {
    if (open) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const respond = async (accept: boolean) => {
    if (!accept && reason.trim().length < 3) return showToast('Please give a reason for rejecting this job');
    setBusy(true);
    const { error } = await supabase.rpc('vendor_respond', {
      p_assignment: job.id,
      p_accept: accept,
      p_reason: accept ? null : reason.trim(),
    });
    setBusy(false);
    if (error) return showToast(errorText(error, 'Could not save your answer'));
    showToast(accept ? 'Job accepted' : 'Job rejected. The SR team has been told.');
    setRejecting(false);
    setReason('');
    await onChanged();
  };

  const advance = async (to: string) => {
    setBusy(true);
    const { error } = await supabase.rpc('vendor_progress', { p_assignment: job.id, p_to: to });
    setBusy(false);
    if (error) return showToast(errorText(error, 'Could not update the progress'));
    showToast('Progress updated');
    await onChanged();
    await load();
  };

  const uploadPhoto = async (file: File) => {
    setUploading(true);
    try {
      const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const path = `${job.id}/${Date.now()}-${safe}`;
      const { error: upErr } = await supabase.storage
        .from('vendor-uploads')
        .upload(path, file, { upsert: false, contentType: file.type || undefined });
      if (upErr) throw upErr;
      const { error: rowErr } = await supabase.from('assignment_photos').insert({ assignment_id: job.id, path });
      if (rowErr) throw rowErr;
      showToast('Photo uploaded');
      await load();
    } catch (err) {
      showToast(errorText(err, 'Could not upload the photo'));
    } finally {
      setUploading(false);
    }
  };

  // Progress buttons for the current step only
  const next = (() => {
    if (job.status !== 'accepted' || !detail) return null;
    const st = detail.order.status;
    if (job.stage === 'manufacturing') {
      if (st === 'manufacturing_accepted') return { to: 'fabric_preparation', label: 'Start fabric preparation' };
      if (st === 'fabric_preparation') return { to: 'ready_for_stitching', label: 'Fabric ready — hand over for stitching' };
    } else {
      if (st === 'stitching_accepted') return { to: 'stitching_in_progress', label: 'Start stitching' };
      if (st === 'stitching_in_progress') return { to: 'stitching_completed', label: 'Stitching completed' };
    }
    return null;
  })();

  const tone =
    job.status === 'offered' ? 'border-gold-200 bg-beige text-gold-800'
    : job.status === 'accepted' ? 'border-ink-200 bg-beige text-ink-700'
    : job.status === 'completed' ? 'border-success-100 bg-success-100 text-success-600'
    : 'border-wine-100 bg-wine-100 text-wine-700';

  return (
    <div className="card p-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <button onClick={onToggle} className="text-left">
          <p className="font-display text-xl font-medium text-ink-950">{STAGE_LABEL[job.stage]}</p>
          <p className="text-[11px] uppercase tracking-widest2 text-ink-400">
            Offered {new Date(job.offered_at).toLocaleDateString('en-IN')}
          </p>
        </button>
        <span className={`w-fit rounded-full border px-3 py-1 text-[10px] uppercase tracking-widest2 ${tone}`}>
          {job.status === 'offered' ? 'Awaiting your answer' : job.status}
        </span>
      </div>

      {open && detail && (
        <div className="mt-6 space-y-6 border-t border-ink-100 pt-5">
          <div className="text-sm text-ink-600">
            <p>
              Order <span className="font-medium text-ink-950">{detail.order.order_number}</span> · current step:{' '}
              {statusLabel(detail.order.status)}
            </p>
          </div>

          <div>
            <p className="label-caps">Items to make</p>
            <ul className="mt-3 divide-y divide-ink-100 text-sm">
              {detail.items.map((it, i) => (
                <li key={i} className="py-3">
                  <p className="font-medium text-ink-900">
                    {it.product} <span className="text-ink-500">· {it.collection}</span>
                  </p>
                  <p className="text-ink-600">
                    Qty {it.quantity}
                    {it.size ? ` · Size ${it.size}` : ''}
                    {it.color ? ` · ${it.color}` : ''}
                  </p>
                  {it.fabric && (
                    <p className="text-ink-600">
                      Fabric: {it.fabric}
                      {it.fabric_category && it.fabric_category !== it.fabric ? ` (${it.fabric_category})` : ''}
                    </p>
                  )}
                  {it.design && <p className="mt-1 text-xs text-ink-500">Design: {it.design}</p>}
                </li>
              ))}
            </ul>
          </div>

          {job.status === 'offered' && (
            <div className="space-y-3">
              {!rejecting ? (
                <div className="flex flex-wrap gap-3">
                  <button onClick={() => void respond(true)} disabled={busy} className="btn-gold px-5 py-2.5 text-[11px]">
                    Accept job
                  </button>
                  <button onClick={() => setRejecting(true)} className="btn-outline px-5 py-2.5 text-[11px]">
                    Reject
                  </button>
                </div>
              ) : (
                <>
                  <label className="block text-[11px] uppercase tracking-widest2 text-ink-500">
                    Reason for rejecting
                    <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1.5 w-full rounded-sm border border-ink-200 bg-taupe px-3 py-2 text-sm normal-case tracking-normal" />
                  </label>
                  <div className="flex gap-3">
                    <button onClick={() => void respond(false)} disabled={busy} className="rounded-sm bg-wine-600 px-4 py-2.5 text-[11px] uppercase tracking-widest2 text-ivory">
                      Confirm rejection
                    </button>
                    <button onClick={() => { setRejecting(false); setReason(''); }} className="btn-ghost text-[11px]">
                      Back
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {next && (
            <button onClick={() => void advance(next.to)} disabled={busy} className="btn-gold px-5 py-2.5 text-[11px]">
              {next.label}
            </button>
          )}

          {job.status === 'accepted' && (
            <div>
              <p className="label-caps">Photos</p>
              <label className="btn-outline mt-3 inline-flex cursor-pointer px-4 py-2.5 text-[11px]">
                <Upload size={14} /> {uploading ? 'Uploading…' : 'Upload photo'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void uploadPhoto(f);
                    e.target.value = '';
                  }}
                />
              </label>
              {detail.photos.length > 0 && (
                <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5">
                  {detail.photos.map((p) =>
                    photoUrls[p.path] ? (
                      <img key={p.path} src={photoUrls[p.path]} alt="" className="aspect-square rounded-sm object-cover" />
                    ) : null
                  )}
                </div>
              )}
            </div>
          )}

          {job.status === 'rejected' && detail.job.rejection_reason && (
            <p className="text-sm text-wine-700">You rejected this job: {detail.job.rejection_reason}</p>
          )}
        </div>
      )}
    </div>
  );
}

