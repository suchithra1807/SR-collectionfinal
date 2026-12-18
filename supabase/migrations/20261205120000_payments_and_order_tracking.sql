/*
# Payments and order tracking

- orders.payment_status: where the payment stands (cod_due, awaiting_verification, paid, failed, refunded).
- orders.payment_reference: UPI transaction ID the customer enters at checkout.
- orders.paid_at: when the seller confirmed the payment.
Customers can create orders with these fields (existing INSERT grant). Only sellers can change
payment_status and paid_at (orders UPDATE is granted to sellers only, see the seller migration).
*/

ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'pending';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_reference text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS paid_at timestamptz;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'orders_payment_status_check'
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_payment_status_check
      CHECK (payment_status IN ('pending', 'cod_due', 'awaiting_verification', 'paid', 'failed', 'refunded'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON public.orders (payment_status);
