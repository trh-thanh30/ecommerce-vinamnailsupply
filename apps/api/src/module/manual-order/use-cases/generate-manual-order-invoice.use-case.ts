import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { manual_order_status } from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { invoiceConfig } from 'app/config';
import { InvoicePdfRendererService } from 'app/module/order/invoice/invoice-pdf-renderer.service';
import { InvoiceTemplateRegistry } from 'app/module/order/invoice/invoice-template.registry';
import type {
  InvoiceRenderContext,
  InvoiceSetting,
} from 'app/module/order/invoice/invoice.types';
import { InvoiceSettingService } from 'app/module/settings/invoice-setting.service';
import { toManualInvoiceOrder } from '../manual-order.mapper';
import { ManualOrderRepository } from '../repository/manual-order.repository';

@Injectable()
export class GenerateManualOrderInvoiceUseCase {
  constructor(
    private readonly manualOrderRepository: ManualOrderRepository,
    private readonly invoiceSettingService: InvoiceSettingService,
    private readonly invoiceTemplateRegistry: InvoiceTemplateRegistry,
    private readonly invoicePdfRenderer: InvoicePdfRendererService,
    @Inject(invoiceConfig.KEY)
    private readonly invoiceCfg: ConfigType<typeof invoiceConfig>,
  ) {}

  private readonly logger = new Logger(GenerateManualOrderInvoiceUseCase.name);

  async execute(code: string) {
    const order = await this.manualOrderRepository.findByCodeForInvoice(code);

    if (!order) {
      throw new NotFoundError('Manual order not found');
    }

    if (order.status === manual_order_status.VOID) {
      throw new BadRequestError('VOID manual orders cannot export invoice');
    }

    const setting =
      (await this.invoiceSettingService.getSetting()) as unknown as InvoiceSetting;
    const template = this.invoiceTemplateRegistry.get(
      setting.template_key || this.invoiceCfg.defaultTemplate,
    );
    const context = {
      order: toManualInvoiceOrder(order),
      setting,
      hidePaymentBlock: true,
    } as unknown as InvoiceRenderContext;

    try {
      return {
        filename: `invoice-${order.invoice_number}.pdf`,
        buffer: await this.invoicePdfRenderer.createHtmlPdf(
          template.renderHtml(context),
        ),
      };
    } catch (error) {
      this.logger.error(
        'Failed to render manual invoice HTML PDF, falling back to simple PDF',
        error,
      );
      return {
        filename: `invoice-${order.invoice_number}.pdf`,
        buffer: this.invoicePdfRenderer.createSimplePdf(
          template.renderTextLines(context),
        ),
      };
    }
  }
}
