import { Prisma, tax_mode } from '@prisma/client';
import type {
  CreateManualOrderDto,
  UpdateManualOrderDto,
} from './dto/manual-order.dto';
import type { ManualOrderItemDto } from './dto/manual-order-item.dto';
import type { ManualOrderEntity } from './manual-order.types';

type ManualOrderLike = Record<string, unknown> & {
  subtotal: Prisma.Decimal | number;
  discount_amount: Prisma.Decimal | number;
  shipping_fee: Prisma.Decimal | number;
  vat_rate: Prisma.Decimal | number;
  vat_amount: Prisma.Decimal | number;
  total_amount: Prisma.Decimal | number;
  address?: {
    id: string;
    address_line1: string;
    address_line2: string | null;
    city: string;
    state: string | null;
    postal_code: string;
    country: string;
  } | null;
  items?: Array<
    Record<string, unknown> & {
      unit_price: Prisma.Decimal | number;
      total_price: Prisma.Decimal | number;
      tax_rate: Prisma.Decimal | number;
      tax_amount: Prisma.Decimal | number;
    }
  >;
};

export function mapManualOrderFields(
  dto: CreateManualOrderDto | UpdateManualOrderDto,
) {
  return {
    receiver_name: dto.receiver_name,
    email: dto.email,
    receiver_phone: dto.receiver_phone,
    shipping_address: dto.shipping_address,
    zip_code: dto.zip_code,
    subtotal: new Prisma.Decimal(dto.subtotal),
    discount_amount: new Prisma.Decimal(dto.discount_amount ?? 0),
    shipping_fee: new Prisma.Decimal(dto.shipping_fee ?? 0),
    vat_enabled: dto.vat_enabled ?? false,
    vat_rate: new Prisma.Decimal(dto.vat_rate ?? 0),
    vat_label: dto.vat_label || 'VAT',
    vat_amount: new Prisma.Decimal(dto.vat_amount ?? 0),
    tax_mode: dto.tax_mode ?? tax_mode.INCLUDED,
    total_amount: new Prisma.Decimal(dto.total_amount),
    note: dto.note ?? null,
  };
}

function splitReceiverName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return {
    firstName: parts[0] || name.trim() || '-',
    lastName: parts.slice(1).join(' ') || '-',
  };
}

export function mapManualOrderAddress(
  dto: CreateManualOrderDto | UpdateManualOrderDto,
) {
  const { firstName, lastName } = splitReceiverName(dto.receiver_name);

  return {
    customer_id: dto.customer_id,
    email: dto.email,
    receiver_name: dto.receiver_name,
    first_name: firstName,
    last_name: lastName,
    phone: dto.receiver_phone,
    address_line1: dto.address_line1,
    address_line2: dto.address_line2?.trim() || null,
    city: dto.city,
    state: dto.state?.trim() || null,
    postal_code: dto.postal_code || dto.zip_code,
    country: dto.country,
  };
}

export function mapManualOrderItem(item: ManualOrderItemDto) {
  return {
    product_id: item.product_id ?? null,
    variant_id: item.variant_id ?? null,
    name: item.name,
    sku: item.sku ?? null,
    attributes: (item.attributes ?? {}) as Prisma.InputJsonValue,
    image_url: item.image_url ?? null,
    unit_price: new Prisma.Decimal(item.unit_price),
    quantity: item.quantity,
    total_price: new Prisma.Decimal(item.total_price),
    tax_category_id: item.tax_category_id ?? null,
    tax_category_code: item.tax_category_code ?? null,
    tax_category_name: item.tax_category_name ?? null,
    tax_rate: new Prisma.Decimal(item.tax_rate ?? 0),
    tax_amount: new Prisma.Decimal(item.tax_amount ?? 0),
    tax_label: item.tax_label || 'VAT',
  };
}

export function serializeManualOrder<T extends ManualOrderLike>(order: T) {
  return {
    ...order,
    subtotal: Number(order.subtotal),
    discount_amount: Number(order.discount_amount),
    shipping_fee: Number(order.shipping_fee),
    vat_rate: Number(order.vat_rate),
    vat_amount: Number(order.vat_amount),
    total_amount: Number(order.total_amount),
    address_line1: order.address?.address_line1,
    address_line2: order.address?.address_line2,
    city: order.address?.city,
    state: order.address?.state,
    country: order.address?.country,
    postal_code: order.address?.postal_code,
    items: (order.items ?? []).map((item) => ({
      ...item,
      unit_price: Number(item.unit_price),
      total_price: Number(item.total_price),
      tax_rate: Number(item.tax_rate),
      tax_amount: Number(item.tax_amount),
    })),
  };
}

export function toManualInvoiceOrder(order: ManualOrderEntity) {
  return {
    ...order,
    order_code: order.invoice_number,
    created_at: order.invoice_date,
    address: null,
    payments: [],
    customer: {
      ...order.customer,
      username: order.receiver_name,
      user: {
        full_name: order.receiver_name,
        email: order.email,
      },
    },
  };
}

export function clampSuggestionLimit(value: number) {
  return Math.min(Math.max(Number(value) || 8, 1), 20);
}
