import type { InvoiceTemplateKey, InvoiceSetting } from '@repo/shared/core';
import type { OrderRepository } from '../repository/order.repository';

export type { InvoiceTemplateKey, InvoiceSetting };

export type InvoiceOrder = Awaited<
  ReturnType<OrderRepository['findInvoiceByCode']>
>;

export interface InvoiceRenderContext {
  order: NonNullable<InvoiceOrder>;
  setting: InvoiceSetting;
  hidePaymentBlock?: boolean;
}

export interface InvoiceTemplate {
  readonly key: InvoiceTemplateKey;
  renderHtml(context: InvoiceRenderContext): string;
  renderTextLines(context: InvoiceRenderContext): string[];
}
