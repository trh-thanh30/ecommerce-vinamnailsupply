import type { InvoiceTemplateKey } from '@repo/shared';
import type { InvoiceSettingService } from 'app/module/settings/invoice-setting.service';
import type { OrderRepository } from '../repository/order.repository';

export type { InvoiceTemplateKey };

export type InvoiceOrder = Awaited<
  ReturnType<OrderRepository['findInvoiceByCode']>
>;

export type InvoiceSetting = Awaited<
  ReturnType<InvoiceSettingService['getSetting']>
>;

export interface InvoiceRenderContext {
  order: NonNullable<InvoiceOrder>;
  setting: InvoiceSetting;
}

export interface InvoiceTemplate {
  readonly key: InvoiceTemplateKey;
  renderHtml(context: InvoiceRenderContext): string;
  renderTextLines(context: InvoiceRenderContext): string[];
}
