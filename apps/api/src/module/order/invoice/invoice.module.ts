import { Module } from '@nestjs/common';
import { InvoicePdfRendererService } from './invoice-pdf-renderer.service';
import { InvoiceTemplateRegistry } from './invoice-template.registry';
import { DefaultInvoiceTemplate } from './templates/default-invoice.template';
import { ModernInvoiceTemplate } from './templates/modern-invoice.template';
import { ReceiptInvoiceTemplate } from './templates/receipt-invoice.template';

@Module({
  providers: [
    InvoicePdfRendererService,
    InvoiceTemplateRegistry,
    DefaultInvoiceTemplate,
    ReceiptInvoiceTemplate,
    ModernInvoiceTemplate,
  ],
  exports: [InvoicePdfRendererService, InvoiceTemplateRegistry],
})
export class InvoiceModule {}
