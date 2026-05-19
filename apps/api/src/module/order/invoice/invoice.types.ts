import type {
  InvoiceTemplateKey,
  InvoiceSetting,
  VatSetting,
} from '@repo/shared';
import type { OrderRepository } from '../repository/order.repository';

export type { InvoiceTemplateKey, InvoiceSetting };

export type InvoiceOrder = Awaited<
  ReturnType<OrderRepository['findInvoiceByCode']>
>;

export interface InvoiceRenderContext {
  order: NonNullable<InvoiceOrder>;
  setting: InvoiceSetting;
  vatSetting?: VatSetting;
}

export interface InvoiceTemplate {
  readonly key: InvoiceTemplateKey;
  renderHtml(context: InvoiceRenderContext): string;
  renderTextLines(context: InvoiceRenderContext): string[];
}
