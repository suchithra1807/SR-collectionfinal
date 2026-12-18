/**
 * SR Collection — payment options shown at checkout.
 *
 * Replace `upiId` with your real UPI ID (for example yourname@okaxis) before going live.
 * Card and net banking need a payment gateway (such as Razorpay). They are not offered until one
 * is connected, so customers are never shown a payment method that does not work.
 */
export const paymentConfig = {
  upiId: 'srcollections@upi',
  payeeName: 'SR Collections',
  options: {
    upi: true,
  },
};
