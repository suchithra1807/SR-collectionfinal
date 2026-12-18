/**
 * Store policies. Shown at /policies/<section> and linked from the footer.
 * Review every section with your business advisor before going live. Facts that the rest of the site
 * already states (dispatch time, payment methods, contact hours) are used as they appear there.
 */

export const CONTACT_EMAIL = 'care@srcollection.in';
export const CONTACT_HOURS = 'Mon – Sat, 10am – 7pm IST';

export interface PolicySection {
  id: 'shipping' | 'returns' | 'privacy' | 'terms' | 'contact';
  title: string;
  intro: string;
  points: { heading: string; text: string }[];
}

export const POLICY_SECTIONS: PolicySection[] = [
  {
    id: 'shipping',
    title: 'Shipping & Delivery',
    intro: 'How your order reaches you.',
    points: [
      {
        heading: 'Made to measure',
        text: 'Every piece is tailored after you order, so it is dispatched in 10–14 working days. The dispatch date is confirmed by email and in your account.',
      },
      {
        heading: 'Delivery charges',
        text: 'Delivery is shown at checkout before you pay. The amount, if any, is included in your order total.',
      },
      {
        heading: 'Payment before dispatch',
        text: 'You pay by UPI at checkout. Enter the transaction ID so we can match your payment.',
      },
      {
        heading: 'Tracking',
        text: 'Your order status is shown in your account under Orders, from placed to delivered.',
      },
    ],
  },
  {
    id: 'returns',
    title: 'Returns & Exchanges',
    intro: 'Every piece is made to your size and chosen options, so please check the details before you order.',
    points: [
      {
        heading: 'Check your size',
        text: 'Choose your size carefully. Use the size guide on the product page. Sizes are shown on each product.',
      },
      {
        heading: 'Lining',
        text: 'Choose with or without lining before you order. A lining charge applies to the piece when you choose lining.',
      },
      {
        heading: 'Damaged or wrong item',
        text: 'If your order arrives damaged, or is not the piece you ordered, contact us within a short period of delivery with photographs of the item and its packing. We will arrange a replacement or refund.',
      },
      {
        heading: 'Change of mind',
        text: 'Pieces made to measure cannot be returned for a change of mind. Please contact us before dispatch if you need to change your order.',
      },
    ],
  },
  {
    id: 'privacy',
    title: 'Privacy Policy',
    intro: 'What we collect and why.',
    points: [
      {
        heading: 'What we collect',
        text: 'Your name, email address, phone number and delivery address when you create an account or place an order. For UPI payments, the transaction ID you enter. We also keep your order history, wishlist and bag.',
      },
      {
        heading: 'How we use it',
        text: 'To process and deliver your orders, to contact you about them, and to tell you when a size you asked for is back in stock.',
      },
      {
        heading: 'Who sees it',
        text: 'Only the SR Collection team handles your details. We do not sell your information. Our service providers store the data needed to run the site.',
      },
      {
        heading: 'Your choices',
        text: 'You can update your details in your account. To ask us to delete your account or data, email us at the address below.',
      },
    ],
  },
  {
    id: 'terms',
    title: 'Terms of Sale',
    intro: 'The conditions for buying from SR Collection.',
    points: [
      {
        heading: 'Prices',
        text: 'Prices are in Indian rupees, including GST where applicable. Where a price range is shown, the final amount is the one in your order total at checkout.',
      },
      {
        heading: 'Stock and sizes',
        text: 'Sold-out sizes cannot be added to the bag. You can ask to be told when a size is back.',
      },
      {
        heading: 'Your order',
        text: 'An order is confirmed when it is placed. We may contact you if we cannot complete it, and in that case we will refund any payment received.',
      },
      {
        heading: 'Accounts',
        text: 'Keep your sign-in details private. You are responsible for activity on your account.',
      },
    ],
  },
  {
    id: 'contact',
    title: 'Contact Us',
    intro: 'We are happy to help with sizing, orders and deliveries.',
    points: [
      { heading: 'Email', text: CONTACT_EMAIL },
      { heading: 'Hours', text: CONTACT_HOURS },
    ],
  },
];

export const findPolicy = (id: string | undefined) => POLICY_SECTIONS.find((s) => s.id === id) ?? null;
