import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { useShop } from '@/context/ShopContext';
import { supabase } from '@/lib/supabase';
import { Panel, EmptyState } from '@/components/dashboard/DashboardShell';

interface Alert {
  id: string;
  title: string;
  body: string | null;
  read_at: string | null;
  created_at: string;
}

/** Owner alerts: new orders and other events, with mark-as-read. */
export default function AlertsPanel() {
  const { showToast } = useShop();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);

  const load = async () => {
    const { data, error } = await supabase
      .from('notifications')
      .select('id, title, body, read_at, created_at')
      .eq('recipient_role', 'owner')
      .order('created_at', { ascending: false })
      .limit(20);
    if (error) showToast('Could not load alerts');
    setAlerts((data ?? []) as Alert[]);
    setLoading(false);
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const markRead = async (id: string) => {
    const { error } = await supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', id);
    if (error) return showToast('Could not mark the alert as read');
    setAlerts((list) => list.map((a) => (a.id === id ? { ...a, read_at: new Date().toISOString() } : a)));
  };

  const unread = alerts.filter((a) => !a.read_at).length;

  const checkNow = async () => {
    setChecking(true);
    const { data, error } = await supabase.rpc('owner_run_checks');
    setChecking(false);
    if (error) return showToast('Could not run the checks');
    const r = data as { reassigned: number; stalled: number; overdue: number; retried: number };
    showToast(
      `Checks done: ${r.reassigned} reassigned, ${r.retried} retried, ${r.stalled} stalled, ${r.overdue} overdue`
    );
    await load();
  };

  return (
    <Panel
      title="Alerts"
      action={
        <div className="flex items-center gap-3">
          {unread > 0 && (
            <span className="rounded-full bg-gold-500 px-2.5 py-0.5 text-[10px] uppercase tracking-widest2 text-ink-950">
              {unread} new
            </span>
          )}
          <button onClick={() => void checkNow()} disabled={checking} className="btn-outline px-3 py-2 text-[11px]">
            {checking ? 'Checking…' : 'Check now'}
          </button>
        </div>
      }
    >
      {loading ? (
        <div className="animate-shimmer h-16 rounded-sm" />
      ) : alerts.length === 0 ? (
        <EmptyState title="No alerts" text="New orders and important updates will appear here." />
      ) : (
        <ul className="divide-y divide-ink-100">
          {alerts.map((a) => (
            <li key={a.id} className="flex items-start justify-between gap-4 py-3">
              <div className="flex gap-3">
                <Bell size={15} className={`mt-0.5 shrink-0 ${a.read_at ? 'text-ink-300' : 'text-gold-600'}`} />
                <div>
                  <p className={`text-sm ${a.read_at ? 'text-ink-500' : 'font-medium text-ink-950'}`}>{a.title}</p>
                  {a.body && <p className="text-xs text-ink-500">{a.body}</p>}
                  <p className="mt-0.5 text-[11px] text-ink-400">{new Date(a.created_at).toLocaleString('en-IN')}</p>
                </div>
              </div>
              {!a.read_at && (
                <button onClick={() => void markRead(a.id)} className="shrink-0 text-[11px] text-ink-600 hover:text-ink-950">
                  Mark read
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
