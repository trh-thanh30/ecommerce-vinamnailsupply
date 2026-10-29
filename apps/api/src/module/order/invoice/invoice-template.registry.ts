import { Injectable } from '@nestjs/common';
import type {
  InvoiceTemplate,
  InvoiceTemplateKey,
} from './types/invoice.types';
import { DefaultInvoiceTemplate } from './templates/default-invoice.template';
import { ModernInvoiceTemplate } from './templates/modern-invoice.template';
import { ReceiptInvoiceTemplate } from './templates/receipt-invoice.template';

@Injectable()
export class InvoiceTemplateRegistry {
  private readonly templates: Record<InvoiceTemplateKey, InvoiceTemplate>;

  constructor(
    defaultTemplate: DefaultInvoiceTemplate,
    receiptTemplate: ReceiptInvoiceTemplate,
    modernTemplate: ModernInvoiceTemplate,
  ) {
    this.templates = {
      default: defaultTemplate,
      receipt: receiptTemplate,
      modern: modernTemplate,
    };
  }

  get(templateKey?: string): InvoiceTemplate {
    if (this.isTemplateKey(templateKey)) {
      return this.templates[templateKey];
    }

    return this.templates.default;
  }

  private isTemplateKey(value?: string): value is InvoiceTemplateKey {
    return value !== undefined && value in this.templates;
  }
}
