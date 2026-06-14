import type { OrderStatus } from '@repo/shared';

export type OrderStatusAction = {
  status: OrderStatus;
  label: string;
  description: string;
};

export type ActivityTone = 'default' | 'success' | 'warning' | 'danger';

export type OrderActivity = {
  key: string;
  title: string;
  description: string;
  timestamp: Date | string;
  tone: ActivityTone;
};
