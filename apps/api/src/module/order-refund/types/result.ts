import { order_refund_status } from '@prisma/client';

export type RefundResult = {
  order_code: string;
  refund_id: string;
  order_refund_code: string;
  refund_type: 'FULL' | 'PARTIAL';
  refund_amount: string;
  stripe_refund_id: string | null;
  status: order_refund_status;
};
