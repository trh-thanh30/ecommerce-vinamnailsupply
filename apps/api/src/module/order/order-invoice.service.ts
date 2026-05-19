import { Inject, Injectable, Logger } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import type { VatSetting } from '@repo/shared';
import {
  BadRequestError,
  NotFoundError,
  UnauthorizedError,
} from 'app/common/response';
import { invoiceConfig } from 'app/config';
import { InvoiceSettingService } from 'app/module/settings/invoice-setting.service';
import { VatSettingService } from 'app/module/vat-setting/vat-setting.service';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { InvoicePdfRendererService } from './invoice/invoice-pdf-renderer.service';
import { InvoiceTemplateRegistry } from './invoice/invoice-template.registry';
import type { InvoiceOrder, InvoiceSetting } from './invoice/invoice.types';
import { OrderRepository } from './repository/order.repository';

interface InvoiceTokenPayload {
  orderId: string;
  orderCode: string;
}

@Injectable()
export class OrderInvoiceService {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly invoiceSettingService: InvoiceSettingService,
    private readonly vatSettingService: VatSettingService,
    private readonly invoiceTemplateRegistry: InvoiceTemplateRegistry,
    private readonly invoicePdfRenderer: InvoicePdfRendererService,
    @Inject(invoiceConfig.KEY)
    private readonly invoiceCfg: ConfigType<typeof invoiceConfig>,
  ) {}

  private readonly logger = new Logger(OrderInvoiceService.name);

  buildDownloadUrl(orderId: string, orderCode: string) {
    const token = this.signToken({ orderId, orderCode });

    return `${this.invoiceCfg.publicApiUrl}/order/${encodeURIComponent(orderCode)}/invoice.pdf?token=${encodeURIComponent(token)}`;
  }

  async generateInvoicePdf(orderCode: string, token: string) {
    const payload = this.verifyToken(token);

    if (payload.orderCode !== orderCode) {
      throw new UnauthorizedError('Invalid invoice token');
    }

    const order = await this.orderRepository.findInvoiceByCode(orderCode);

    if (!order || order.id !== payload.orderId) {
      throw new NotFoundError('Invoice');
    }

    return this.createInvoicePdf(order);
  }

  async generateAdminInvoicePdf(orderCode: string) {
    const order = await this.orderRepository.findInvoiceByCode(orderCode);

    if (!order) {
      throw new NotFoundError('Invoice');
    }

    return this.createInvoicePdf(order);
  }

  async generateCustomerInvoicePdf(orderCode: string, customerId: string) {
    const order = await this.orderRepository.findInvoiceByCodeForCustomer(
      orderCode,
      customerId,
    );

    if (!order) {
      throw new NotFoundError('Invoice');
    }

    return this.createInvoicePdf(order);
  }

  private async createInvoicePdf(order: NonNullable<InvoiceOrder>) {
    const [setting, vatSetting] = await Promise.all([
      this.invoiceSettingService.getSetting(),
      this.vatSettingService.getSetting(),
    ]);

    return {
      filename: `invoice-${order.order_code}.pdf`,
      buffer: await this.renderPdf(
        order,
        setting as unknown as InvoiceSetting,
        vatSetting as unknown as VatSetting,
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
    vatSetting?: VatSetting,
  ) {
    const template = this.invoiceTemplateRegistry.get(
      setting.template_key || this.invoiceCfg.defaultTemplate,
    );
    const context = { order, setting, vatSetting };

    try {
      return await this.invoicePdfRenderer.createHtmlPdf(
        template.renderHtml(context),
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
