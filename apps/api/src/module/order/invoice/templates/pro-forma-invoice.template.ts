import { Injectable } from '@nestjs/common';
import { InvoiceTemplateRegistry } from '../invoice-template.registry';
import type {
  InvoiceSetting,
  InvoiceTemplateOrder,
} from '../types/invoice.types';
import type {
  ProFormaInvoiceDocument,
  ProFormaInvoiceRenderContext,
} from '../types/pro-forma-invoice.types';

const PRO_FORMA_TITLE = 'PRO FORMA INVOICE';
const PRO_FORMA_DISCLAIMER =
  'This document is a quotation only. It is not a tax invoice and does not confirm an order.';

@Injectable()
export class ProFormaInvoiceTemplate {
  constructor(private readonly registry: InvoiceTemplateRegistry) {}

  renderTextLines(context: ProFormaInvoiceRenderContext) {
    const template = this.registry.get(
      context.format === 'THERMAL_80'
        ? 'receipt'
        : context.setting.template_key,
    );

    return template.renderTextLines(this.toInvoiceContext(context));
  }

  renderHtml(context: ProFormaInvoiceRenderContext) {
    const template = this.registry.get(
      context.format === 'THERMAL_80'
        ? 'receipt'
        : context.setting.template_key,
    );

    return template.renderHtml(this.toInvoiceContext(context));
  }

  private toInvoiceContext({
    document,
    setting,
    format,
  }: ProFormaInvoiceRenderContext) {
    const isThermal = format === 'THERMAL_80';
    return {
      order: this.toTemplateOrder(document),
      setting: this.toProFormaSetting(
        isThermal ? { ...setting, template_key: 'receipt' } : setting,
        document.note,
      ),
      hidePaymentBlock: true,
      format,
    };
  }

  private toTemplateOrder(
    document: ProFormaInvoiceDocument,
  ): InvoiceTemplateOrder {
    return {
      invoice_number: null,
      created_at: document.generatedAt,
      receiver_name: document.customerName,
      receiver_phone: document.customerPhone,
      email: document.customerEmail,
      shipping_address: document.customerAddress,
      zip_code: null,
      fulfillment_method: document.fulfillmentMethod,
      seller_name: document.sellerName,
      seller_phone: document.sellerPhone,
      subtotal: document.subtotal,
      discount_amount: document.discountAmount,
      shipping_fee: document.shippingFee,
      vat_enabled: document.vatEnabled,
      vat_amount: document.vatAmount,
      vat_label: 'VAT',
      total_amount: document.totalAmount,
      address: null,
      customer: null,
      payments: [],
      items: document.items.map((item) => ({
        name: item.name,
        sku: item.sku,
        unit_price: item.unitPrice,
        quantity: item.quantity,
        total_price: item.totalPrice,
        line_note: item.lineNote,
      })),
    };
  }

  private toProFormaSetting(
    setting: InvoiceSetting,
    documentNote: string | null,
  ): InvoiceSetting {
    return {
      ...setting,
      invoice_title: PRO_FORMA_TITLE,
      invoice_number_label: 'Invoice number',
      payment_note: null,
      footer_note: documentNote
        ? `${PRO_FORMA_DISCLAIMER} Note: ${documentNote}`
        : PRO_FORMA_DISCLAIMER,
    };
  }
}
