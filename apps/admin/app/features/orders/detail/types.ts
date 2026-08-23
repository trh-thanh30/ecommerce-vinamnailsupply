import type { OrderStatus } from '@repo/shared';

export type OrderStatusAction = {
  status: OrderStatus;
  label: string;
  description: string;
};

export type ActivityTone = 'default' | 'info' | 'success' | 'warning' | 'danger';

export type OrderActivity = {
  key: string;
  title: string;
  description: string;
  timestamp: Date | string;
  tone: ActivityTone;
  impacts?: Array<{
    label: string;
    tone: Extract<ActivityTone, 'default' | 'warning'>;
  }>;
  itemChanges?: {
    before: OrderActivityItemSnapshot[];
    after: OrderActivityItemSnapshot[];
  };
};

export type OrderActivityItemSnapshot = {
  productId: string | null;
  variantId: string | null;
  name: string | null;
  sku: string | null;
  quantity: number;
  unitPrice: number;
  lineNote: string | null;
};
