/** Order statuses used across the owner dashboard and the customer dashboard. */

export const ORDER_STATUSES = [
  'pending',
  'approved',
  'vendor_assignment',
  'manufacturing_accepted',
  'fabric_preparation',
  'ready_for_stitching',
  'stitching_accepted',
  'stitching_in_progress',
  'stitching_completed',
  'quality_check',
  'packing',
  'ready_for_dispatch',
  'dispatched',
  'in_transit',
  'delivered',
  'on_hold',
  'exception',
  'cancelled',
] as const;

/** Earlier statuses kept so existing orders still display correctly. */
const LEGACY_LABEL: Record<string, string> = {
  confirmed: 'Confirmed',
  shipped: 'Shipped',
};

const LABEL: Record<string, string> = {
  pending: 'Pending approval',
  approved: 'Approved',
  vendor_assignment: 'Vendor assignment',
  manufacturing_accepted: 'Manufacturing accepted',
  fabric_preparation: 'Fabric preparation',
  ready_for_stitching: 'Ready for stitching',
  stitching_accepted: 'Stitching accepted',
  stitching_in_progress: 'Stitching in progress',
  stitching_completed: 'Stitching completed',
  quality_check: 'Quality check',
  packing: 'Packing',
  ready_for_dispatch: 'Ready for dispatch',
  dispatched: 'Dispatched',
  in_transit: 'In transit',
  delivered: 'Delivered',
  on_hold: 'On hold',
  exception: 'Needs attention',
  cancelled: 'Cancelled',
  ...LEGACY_LABEL,
};

export function statusLabel(status: string): string {
  return LABEL[status] ?? status.replace(/_/g, ' ');
}

/** Tone for status badges: attention, progress, done or stopped. */
export function statusTone(status: string): 'attention' | 'progress' | 'done' | 'stopped' {
  if (['pending', 'on_hold', 'exception'].includes(status)) return 'attention';
  if (['delivered'].includes(status)) return 'done';
  if (['cancelled'].includes(status)) return 'stopped';
  return 'progress';
}

/**
 * Customer-facing progress step: 0 placed, 1 in production, 2 on the way, 3 delivered.
 * -1 means no step (for example, on hold or cancelled).
 */
export function customerStep(status: string): number {
  if (status === 'pending') return 0;
  if (
    [
      'approved', 'confirmed', 'vendor_assignment', 'manufacturing_accepted', 'fabric_preparation',
      'ready_for_stitching', 'stitching_accepted', 'stitching_in_progress', 'stitching_completed',
      'quality_check', 'packing', 'ready_for_dispatch',
    ].includes(status)
  )
    return 1;
  if (['dispatched', 'shipped', 'in_transit'].includes(status)) return 2;
  if (status === 'delivered') return 3;
  return -1;
}
