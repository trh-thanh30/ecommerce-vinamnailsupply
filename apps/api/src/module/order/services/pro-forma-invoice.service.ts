import { Injectable, Logger } from '@nestjs/common';
import { fulfillment_method } from '@prisma/client';
import { DEFAULT_SELLER_NAME, DEFAULT_SELLER_PHONE } from '@repo/shared/core';
import { InvoiceSettingService } from 'app/module/settings/services/invoice-setting.service';
import type { CreateAdminOrderDto } from '../dto/create-admin-order.dto';
import { InvoicePdfRendererService } from '../invoice/invoice-pdf-renderer.service';
import { resolveInvoicePdfFormatFromTemplate } from '../invoice/types/invoice.types';
import type { ProFormaInvoiceDocument } from '../invoice/types/pro-forma-invoice.types';
import { ProFormaInvoiceTemplate } from '../invoice/templates/pro-forma-invoice.template';
import { AdminOrderCalculationService } from './admin-order-calculation.service';

@Injectable()
export class ProFormaInvoiceService {
  private readonly logger = new Logger(ProFormaInvoiceService.name);

  constructor(
    private readonly calculationService: AdminOrderCalculationService,
    private readonly invoiceSettingService: InvoiceSettingService,
    private readonly template: ProFormaInvoiceTemplate,
    private readonly pdfRenderer: InvoicePdfRendererService,
  ) {}

  async generatePdf(dto: CreateAdminOrderDto) {
    const calculation = await this.calculationService.calculate(dto);
    const setting = await this.invoiceSettingService.getSettingReadOnly();
    const format = resolveInvoicePdfFormatFromTemplate(setting.template_key);
    const document = this.buildDocument(dto, calculation);
    const context = {
      document,
      setting,
      format,
    };

    let buffer: Buffer;

    try {
      buffer = await this.pdfRenderer.createHtmlPdf(
        this.template.renderHtml(context),
        format,
      );
    } catch (error) {
      this.logger.error(
        'Failed to render Pro forma HTML PDF, falling back to simple PDF',
        error,
      );
      buffer = this.pdfRenderer.createSimplePdf(
        this.template.renderTextLines(context),
      );
    }

    return {
      filename: `pro-forma-invoice-${this.formatFilenameDate(document.generatedAt)}.pdf`,
      buffer,
    };
  }

  private buildDocument(
    dto: CreateAdminOrderDto,
    calculation: Awaited<ReturnType<AdminOrderCalculationService['calculate']>>,
  ): ProFormaInvoiceDocument {
    const fulfillmentMethod =
      dto.fulfillment_method ?? fulfillment_method.SHIPPING;
    const address =
      dto.shipping_address?.trim() ||
      [
        dto.address_line1,
        dto.address_line2,
        dto.city,
        dto.state,
        dto.postal_code || dto.zip_code,
        dto.country,
      ]
        .map((part) => part?.trim())
        .filter(Boolean)
        .join(', ') ||
      (fulfillmentMethod === fulfillment_method.PICKUP
        ? 'In-store pickup'
        : '');

    return {
      generatedAt: new Date(),
      customerName: dto.receiver_name?.trim() || 'Walk-in customer',
      customerEmail: dto.email?.trim() || '',
      customerPhone: dto.receiver_phone?.trim() || '',
      customerAddress: address,
      sellerName: dto.seller_name?.trim() || DEFAULT_SELLER_NAME,
      sellerPhone: dto.seller_phone?.trim() || DEFAULT_SELLER_PHONE,
      fulfillmentMethod,
      subtotal: calculation.subtotal,
      discountAmount: calculation.discountAmount,
      shippingFee: calculation.shippingFee,
      vatEnabled: calculation.vatEnabled,
      vatAmount: calculation.vatAmount,
      totalAmount: calculation.totalAmount,
      note: dto.note?.trim() || null,
      items: calculation.items.map((item) => ({
        name: item.name,
        sku: item.sku,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        totalPrice: item.totalPrice,
        lineNote: item.lineNote,
      })),
    };
  }

  private formatFilenameDate(date: Date) {
    return date
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}Z$/, 'Z');
  }
}
