import { Inject, Injectable, Logger } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from 'app/common/response';
import { invoiceConfig } from 'app/config';
import { InvoiceSettingService } from 'app/module/settings/invoice-setting.service';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { InvoicePdfRendererService } from '../invoice/invoice-pdf-renderer.service';
import { InvoiceTemplateRegistry } from '../invoice/invoice-template.registry';
import type {
  InvoiceOrder,
  InvoicePdfFormat,
  InvoiceSetting,
} from '../invoice/invoice.types';
import { sanitizeInvoiceFilenameSegment } from '@repo/shared/core';
import { canCustomerDownloadInvoice } from '../helpers/invoice-lifecycle';
import { getInvoiceCorrectionRevision } from '../helpers/invoice-correction';
import { OrderRepository } from '../repository/order.repository';

interface InvoiceTokenPayload {
  orderId: string;
  orderCode: string;
  revisionId?: string | null;
}

@Injectable()
export class OrderInvoiceService {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly invoiceSettingService: InvoiceSettingService,
    private readonly invoiceTemplateRegistry: InvoiceTemplateRegistry,
    private readonly invoicePdfRenderer: InvoicePdfRendererService,
    @Inject(invoiceConfig.KEY)
    private readonly invoiceCfg: ConfigType<typeof invoiceConfig>,
  ) {}

  private readonly logger = new Logger(OrderInvoiceService.name);

  buildDownloadUrl(
    orderId: string,
    orderCode: string,
    revisionId: string | null = null,
  ) {
    const token = this.signToken({ orderId, orderCode, revisionId });

    return `${this.invoiceCfg.publicApiUrl}/order/${encodeURIComponent(orderCode)}/invoice.pdf?token=${encodeURIComponent(token)}`;
  }

  async generateInvoicePdf(
    orderCode: string,
    token: string,
    format: InvoicePdfFormat = 'A4',
  ) {
    const payload = this.verifyToken(token);

    if (payload.orderCode !== orderCode) {
      throw new UnauthorizedError('Invalid invoice token');
    }

    const order = await this.orderRepository.findInvoiceByCode(orderCode);

    if (!order || order.id !== payload.orderId) {
      throw new NotFoundError('Invoice');
    }

    const tokenRevision = payload.revisionId ?? null;
    const currentRevision = getInvoiceCorrectionRevision(order.metadata);
    if (tokenRevision !== currentRevision) {
      throw new ForbiddenError(
        'This invoice link is outdated. Use the latest invoice email',
      );
    }

    if (order.invoice_number && !canCustomerDownloadInvoice(order)) {
      throw new ForbiddenError(
        'Invoice is available after it has been sent by Admin',
      );
    }

    return this.createInvoicePdf(order, format);
  }

  async generateAdminInvoicePdf(
    orderCode: string,
    format: InvoicePdfFormat = 'A4',
  ) {
    const order = await this.orderRepository.findInvoiceByCode(orderCode);

    if (!order) {
      throw new NotFoundError('Invoice');
    }

    return this.createInvoicePdf(order, format);
  }

  async generateCustomerInvoicePdf(
    orderCode: string,
    customerId: string,
    format: InvoicePdfFormat = 'A4',
  ) {
    const order = await this.orderRepository.findInvoiceByCodeForCustomer(
      orderCode,
      customerId,
    );

    if (!order) {
      throw new NotFoundError('Invoice');
    }

    if (!order.invoice_number) {
      return this.createInvoicePdf(order, format);
    }

    if (!canCustomerDownloadInvoice(order)) {
      throw new ForbiddenError(
        'Invoice is available after it has been sent by Admin',
      );
    }

    return this.createInvoicePdf(order, format);
  }

  private async createInvoicePdf(
    order: NonNullable<InvoiceOrder>,
    format: InvoicePdfFormat,
  ) {
    if (!order.invoice_number) {
      this.logger.warn({
        event: 'invoice.document.blocked_unissued',
        orderId: order.id,
        orderCode: order.order_code,
      });
      throw new ConflictError('Invoice has not been issued for this order');
    }

    const setting = await this.invoiceSettingService.getSetting();
    const invoiceNumber = order.invoice_number;

    return {
      filename: `invoice-${sanitizeInvoiceFilenameSegment(invoiceNumber)}.pdf`,
      buffer: await this.renderPdf(
        order,
        setting as unknown as InvoiceSetting,
        format,
      ),
    };
  }

  private signToken(payload: InvoiceTokenPayload) {
    const body = Buffer.from(JSON.stringify(payload), 'utf8').toString(
      'base64url',
    );
    const signature = this.sign(body);

    return `${body}.${signature}`;
  }

  private verifyToken(token?: string): InvoiceTokenPayload {
    if (!token) {
      throw new BadRequestError('Missing invoice token');
    }

    const [body, signature] = token.split('.');

    if (!body || !signature || !this.isValidSignature(body, signature)) {
      throw new UnauthorizedError('Invalid invoice token');
    }

    try {
      const payload = JSON.parse(
        Buffer.from(body, 'base64url').toString('utf8'),
      ) as InvoiceTokenPayload;

      if (!payload.orderId || !payload.orderCode) {
        throw new Error('Invalid token payload');
      }

      return payload;
    } catch {
      throw new UnauthorizedError('Invalid invoice token');
    }
  }

  private isValidSignature(body: string, signature: string) {
    const expected = this.sign(body);
    const actualBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expected);

    return (
      actualBuffer.length === expectedBuffer.length &&
      timingSafeEqual(actualBuffer, expectedBuffer)
    );
  }

  private sign(value: string) {
    return createHmac('sha256', this.invoiceCfg.tokenSecret)
      .update(value)
      .digest('base64url');
  }

  private async renderPdf(
    order: NonNullable<InvoiceOrder>,
    setting: InvoiceSetting,
    format: InvoicePdfFormat,
  ) {
    const template = this.invoiceTemplateRegistry.get(
      format === 'THERMAL_80'
        ? 'receipt'
        : setting.template_key || this.invoiceCfg.defaultTemplate,
    );
    const context = { order, setting };

    try {
      return await this.invoicePdfRenderer.createHtmlPdf(
        template.renderHtml({ ...context, format }),
        format,
      );
    } catch (error) {
      this.logger.error(
        'Failed to render HTML PDF, falling back to simple PDF',
        error,
      );
      return this.invoicePdfRenderer.createSimplePdf(
        template.renderTextLines(context),
      );
    }
  }
}
