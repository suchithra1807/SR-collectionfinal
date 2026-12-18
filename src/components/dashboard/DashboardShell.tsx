import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { LogOut } from 'lucide-react';
import { customerStep } from '@/lib/orderStatus';

/** Shared layout for the customer and seller dashboards, so both look the same. */

export interface DashTab {
  key: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

interface ShellProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  tabs: DashTab[];
  active: string;
  onTab: (key: string) => void;
  onSignOut: () => void;
  children: ReactNode;
}

export function DashboardShell({
  eyebrow,
  title,
  subtitle,
  tabs,
  active,
  onTab,
  onSignOut,
  children,
}: ShellProps) {
  return (
    <div className="container-page py-10 lg:py-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label-caps text-taupe">{eyebrow}</p>
          <h1 className="mt-1 font-display text-4xl font-medium text-ivory">{title}</h1>
          {subtitle && <p className="mt-2 max-w-xl text-sm leading-relaxed text-taupe">{subtitle}</p>}
        </div>
        <button onClick={onSignOut} className="btn-ghost self-start sm:self-auto">
          <LogOut size={15} /> Sign out
        </button>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[230px_1fr]">
        <nav className="card h-fit p-2 lg:sticky lg:top-32">
          <ul className="flex gap-1 overflow-x-auto lg:flex-col">
            {tabs.map((t) => {
              const on = active === t.key;
              return (
                <li key={t.key} className="shrink-0 lg:shrink">
                  <button
                    onClick={() => onTab(t.key)}
                    className={`flex w-full items-center gap-3 whitespace-nowrap rounded-sm px-4 py-3 text-[11px] uppercase tracking-widest2 transition-colors ${
                      on ? 'bg-ink-950 text-ivory' : 'text-ink-600 hover:bg-beige hover:text-ink-950'
                    }`}
                  >
                    <t.icon size={15} />
                    <span className="flex-1 text-left">{t.label}</span>
                    {!!t.badge && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] ${
                          on ? 'bg-gold-500 text-ink-950' : 'bg-beige text-gold-800'
                        }`}
                      >
                        {t.badge}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}

export function StatCard({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="card p-5">
      <p className="label-caps">{label}</p>
      <p className="mt-2 font-display text-3xl font-medium text-ink-950">{value}</p>
      {hint && <p className="mt-1 text-[11px] text-ink-400">{hint}</p>}
    </div>
  );
}

export function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="card p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-medium text-ink-950">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="card p-10 text-center">
      <h3 className="font-display text-2xl text-ink-950">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-ink-500">{text}</p>
    </div>
  );
}

export const ORDER_STEPS = ['Placed', 'In production', 'On the way', 'Delivered'] as const;

/** Visual progress for an order, from the customer's point of view. */
export function OrderTrack({ status }: { status: string }) {
  if (status === 'cancelled') {
    return <p className="text-xs uppercase tracking-widest2 text-wine-600">Not accepted</p>;
  }
  const current = customerStep(status);
  return (
    <ol className="flex items-center gap-2">
      {ORDER_STEPS.map((step, i) => (
        <li key={step} className="flex flex-1 items-center gap-2">
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${i <= current ? 'bg-gold-600' : 'bg-taupe'}`} />
          <span className={`text-[10px] uppercase tracking-widest2 ${i <= current ? 'text-ink-900' : 'text-ink-400'}`}>
            {step}
          </span>
          {i < ORDER_STEPS.length - 1 && <span className={`h-px flex-1 ${i < current ? 'bg-gold-600' : 'bg-taupe'}`} />}
        </li>
      ))}
    </ol>
  );
}

export const PAYMENT_LABEL: Record<string, string> = {
  pending: 'Payment pending',
  cod_due: 'Pay on delivery',
  awaiting_verification: 'Verifying UPI payment',
  paid: 'Paid',
  failed: 'Payment failed',
  refunded: 'Refunded',
};
