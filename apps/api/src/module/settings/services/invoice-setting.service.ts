import { Injectable } from '@nestjs/common';
import {
  order_status,
  payment_method,
  payment_status,
  Prisma,
  tax_mode,
} from '@prisma/client';
import {
  DEFAULT_INVOICE_SETTING_VALUES,
  DEFAULT_TEMPLATE_COLORS,
  type InvoiceTemplateColorMap,
  type InvoiceTemplateKey,
  type InvoiceSetting as SharedInvoiceSetting,
} from '@repo/shared/core';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { InvoiceTemplateRegistry } from 'app/module/order/invoice/invoice-template.registry';
import {
  resolveInvoicePdfFormatFromTemplate,
  type InvoiceOrder,
} from 'app/module/order/invoice/types/invoice.types';

import { UpdateInvoiceSettingDto } from '../dto/invoice-setting.dto';

export const DEFAULT_INVOICE_SETTING_ID = 'default';

export const DEFAULT_INVOICE_SETTING = {
  id: DEFAULT_INVOICE_SETTING_ID,
  ...DEFAULT_INVOICE_SETTING_VALUES,
  template_colors: DEFAULT_TEMPLATE_COLORS as unknown as Prisma.InputJsonValue,
} satisfies Prisma.InvoiceSettingUncheckedCreateInput;

@Injectable()
export class InvoiceSettingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly invoiceTemplateRegistry: InvoiceTemplateRegistry,
  ) {}

  getSetting() {
    return this.prisma.invoiceSetting.upsert({
      where: { id: DEFAULT_INVOICE_SETTING_ID },
      update: {},
      create: DEFAULT_INVOICE_SETTING,
    });
  }

  async getSettingReadOnly(): Promise<SharedInvoiceSetting> {
    const setting = await this.prisma.invoiceSetting.findUnique({
      where: { id: DEFAULT_INVOICE_SETTING_ID },
    });

    return (setting ??
      DEFAULT_INVOICE_SETTING) as unknown as SharedInvoiceSetting;
  }

  updateSetting(dto: UpdateInvoiceSettingDto) {
    return this.prisma.invoiceSetting.upsert({
      where: { id: DEFAULT_INVOICE_SETTING_ID },
      create: {
        ...DEFAULT_INVOICE_SETTING,
        ...this.normalizePayload(dto),
      },
      update: this.normalizePayload(dto),
    });
  }

  previewSetting(dto: UpdateInvoiceSettingDto) {
    const setting = this.buildPreviewSetting(dto);
    const template = this.invoiceTemplateRegistry.get(setting.template_key);

    return {
      html: template.renderHtml({
        order: PREVIEW_INVOICE_ORDER,
        setting,
        format: resolveInvoicePdfFormatFromTemplate(setting.template_key),
      }),
    };
  }

  private normalizePayload(dto: UpdateInvoiceSettingDto) {
    const { template_colors, ...rest } = dto;

    const normalized = Object.fromEntries(
      Object.entries(rest).map(([key, value]) => [
        key,
        (key === 'payment_note' || key === 'logo_url') &&
        typeof value === 'string' &&
        !value.trim()
          ? null
          : typeof value === 'string'
            ? value.trim()
            : value,
      ]),
    ) as Omit<UpdateInvoiceSettingDto, 'template_colors'>;

    // Deep-merge incoming template_colors with defaults so a partial update
    // (e.g. only changing 'default') does not wipe out the other templates.
    if (template_colors) {
      const merged: InvoiceTemplateColorMap = { ...DEFAULT_TEMPLATE_COLORS };
      for (const key of Object.keys(template_colors) as InvoiceTemplateKey[]) {
        if (template_colors[key]) {
          merged[key] = {
            ...DEFAULT_TEMPLATE_COLORS[key],
            ...template_colors[key],
          };
        }
      }
      return {
        ...normalized,
        template_colors: merged as unknown as Prisma.InputJsonValue,
      };
    }

    return normalized;
  }

  private buildPreviewSetting(
    dto: UpdateInvoiceSettingDto,
  ): SharedInvoiceSetting {
    const now = new Date();
    const payload = this.normalizePayload(dto);

    return {
      id: DEFAULT_INVOICE_SETTING_ID,
      created_at: now,
      updated_at: now,
      ...DEFAULT_INVOICE_SETTING_VALUES,
      ...payload,
    } as unknown as SharedInvoiceSetting;
  }
}

const PREVIEW_INVOICE_ORDER = {
  id: 'preview-order-id',
  order_code: 'ORD000039',
  invoice_number: 'ORD000039',
  customer_id: 'preview-customer-id',
  address_id: 'preview-address-id',
  coupon_id: null,
  status: order_status.DELIVERED,
  created_at: new Date('2026-04-28T09:30:00.000Z'),
  updated_at: new Date('2026-04-28T09:30:00.000Z'),
  receiver_name: 'Customer Name',
  receiver_phone: '0123456789',
  shipping_address: 'Owens Road, Harestock, Winchester, England, SO22 6RX',
  zip_code: 'SO22 6RX',
  note: null,
  cancel_reason: null,
  confirmed_at: new Date('2026-04-28T09:35:00.000Z'),
  shipped_at: null,
  delivered_at: null,
  subtotal: new Prisma.Decimal(18),
  discount_amount: new Prisma.Decimal(0),
  shipping_fee: new Prisma.Decimal(0),
  vat_amount: new Prisma.Decimal(3),
  vat_rate: new Prisma.Decimal(20),
  vat_enabled: true,
  vat_label: 'VAT',
  tax_mode: tax_mode.INCLUDED,
  total_amount: new Prisma.Decimal(18),
  address: {
    id: 'preview-address-id',
    email: 'customer@example.com',
    company: null,
    receiver_name: 'Customer Name',
    first_name: 'Customer',
    last_name: 'Name',
    phone: '0123456789',
    address_line1: 'Owens Road',
    address_line2: null,
    city: 'Winchester',
    state: 'England',
    country: 'United Kingdom',
    postal_code: 'SO22 6RX',
    note: null,
    created_at: new Date('2026-04-28T09:30:00.000Z'),
    updated_at: new Date('2026-04-28T09:30:00.000Z'),
    customer_id: 'preview-customer-id',
    is_default: true,
  },
  customer: {
    id: 'preview-customer-id',
    username: 'Customer Name',
    email: 'customer@example.com',
    phone: '0123456789',
    user_id: 'preview-user-id',
    created_at: new Date('2026-04-28T09:30:00.000Z'),
    updated_at: new Date('2026-04-28T09:30:00.000Z'),
    user: {
      full_name: 'Thanh Thanh',
    },
  },
  payments: [
    {
      id: 'preview-payment-id',
      status: payment_status.PAID,
      amount: new Prisma.Decimal(18),
      payment_method: payment_method.STRIPE,
      payment_intent_id: 'preview-payment-intent-id',
      client_secret: null,
      transaction_id: 'preview-transaction-id',
      gateway_ref: null,
      gateway_data: null,
      paid_at: new Date('2026-04-28T09:35:00.000Z'),
      order_id: 'preview-order-id',
      created_at: new Date('2026-04-28T09:30:00.000Z'),
      updated_at: new Date('2026-04-28T09:30:00.000Z'),
    },
  ],
  items: [
    {
      id: 'preview-item-1',
      order_id: 'preview-order-id',
      product_id: 'preview-product-1',
      variant_id: 'preview-variant-1',
      combo_id: null,
      name: 'Holo, Hie DIVA #004',
      sku: 'DIVA004-ALL',
      attributes: null,
      image_url: null,
      quantity: 1,
      unit_price: new Prisma.Decimal(9),
      total_price: new Prisma.Decimal(9),
    },
    {
      id: 'preview-item-2',
      order_id: 'preview-order-id',
      product_id: 'preview-product-2',
      variant_id: 'preview-variant-2',
      combo_id: null,
      name: '#04 - Galactic Sapphire',
      sku: 'DC-9D-CE-04',
      attributes: null,
      image_url: null,
      quantity: 1,
      unit_price: new Prisma.Decimal(9),
      total_price: new Prisma.Decimal(9),
    },
  ],
} as NonNullable<InvoiceOrder>;
