export interface PaymentMethodIcon {
  label: string;
  src: string;
}

export const PAYMENT_CARD_ICONS: PaymentMethodIcon[] = [
  { label: 'Visa', src: '/icon/visa.svg' },
  { label: 'Mastercard', src: '/icon/master-card.svg' },
  { label: 'Maestro', src: '/icon/mastro.svg' },
  { label: 'Stripe', src: '/icon/stripe.svg' },
];
