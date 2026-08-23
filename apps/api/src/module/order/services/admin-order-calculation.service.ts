import { Injectable } from '@nestjs/common';
import { fulfillment_method, payment_method, Prisma } from '@prisma/client';
import { calculateIncludedVat } from '@repo/shared/core';
import { BadRequestError, NotFoundError } from 'app/common/response';
import {
  AdminOrderPaymentType,
  type CreateAdminOrderDto,
} from '../dto/create-admin-order.dto';
import { OrderAdminRepository } from '../repository/order-admin.repository';

type AdminOrderProduct = Awaited<
  ReturnType<OrderAdminRepository['findOrderProducts']>
>[number];

export type CalculatedAdminOrderItem = {
  productId: string;
  variantId: string | null;
  name: string;
  sku: string | null;
  attributes: AdminOrderJsonObject;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
  lineNote: string | null;
  taxCategoryId: string | null;
  taxCategoryCode: string | null;
  taxCategoryName: string | null;
  taxRate: number;
  taxAmount: number;
  taxLabel: 'VAT';
};

type AdminOrderJsonValue =
  | string
  | number
  | boolean
  | null
  | AdminOrderJsonObject
  | AdminOrderJsonValue[];

type AdminOrderJsonObject = {
  [key: string]: AdminOrderJsonValue;
};

export type CalculatedAdminOrder = {
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  vatEnabled: boolean;
  vatRate: number;
  vatAmount: number;
  totalAmount: number;
  items: CalculatedAdminOrderItem[];
};

export type AdminOrderPricingTotals = Omit<CalculatedAdminOrder, 'items'>;

export type AdminOrderSnapshotPricingInput = {
  items: Array<{
    unit_price: number;
    quantity: number;
    tax_rate: number;
  }>;
  discount_amount: number;
  shipping_fee: number;
};

export type AdminOrderPricingInput = {
  items: Array<{
    product_id: string;
    variant_id?: string | null;
    quantity: number;
    unit_price: number;
    line_note?: string | null;
  }>;
  discount_amount: number;
  shipping_fee: number;
};

@Injectable()
export class AdminOrderCalculationService {
  constructor(private readonly orderAdminRepository: OrderAdminRepository) {}

  async calculate(
    dto: CreateAdminOrderDto,
    client?: Prisma.TransactionClient,
  ): Promise<CalculatedAdminOrder> {
    const fulfillmentMethod =
      dto.fulfillment_method ?? fulfillment_method.SHIPPING;

    this.validateItems(dto);
    this.validateFulfillment(dto, fulfillmentMethod);

    if (dto.customer_id) {
      const customer = await this.orderAdminRepository.findCustomerForOrder(
        dto.customer_id,
        client,
      );

      if (!customer) {
        throw new NotFoundError('Customer not found');
      }
    }

    return this.calculatePricing(
      {
        items: dto.items,
        discount_amount: dto.discount_amount || 0,
        shipping_fee:
          fulfillmentMethod === fulfillment_method.PICKUP
            ? 0
            : dto.shipping_fee || 0,
      },
      client,
    );
  }

  calculateEdit(
    input: AdminOrderPricingInput,
    client: Prisma.TransactionClient,
  ) {
    this.validateItems(input);
    return this.calculatePricing(input, client);
  }

  calculateSnapshotPricing(
    input: AdminOrderSnapshotPricingInput,
  ): AdminOrderPricingTotals {
    this.validateItems(input);

    const subtotal = this.roundMoney(
      input.items.reduce(
        (sum, item) => sum + Number(item.unit_price || 0) * item.quantity,
        0,
      ),
    );
    const discountAmount = this.roundMoney(input.discount_amount || 0);
    const shippingFee = this.roundMoney(input.shipping_fee || 0);
    const totalAmount = Math.max(
      0,
      this.roundMoney(subtotal - discountAmount + shippingFee),
    );
    const itemRates = new Set(
      input.items.map((item) => Number(item.tax_rate || 0)),
    );
    const positiveRates = [...itemRates].filter((rate) => rate > 0);
    const hasSingleTaxableRate =
      itemRates.size === 1 && positiveRates.length === 1;
    const vatRate = hasSingleTaxableRate ? positiveRates[0] : 0;
    const vatAmount = hasSingleTaxableRate
      ? this.roundMoney(calculateIncludedVat(totalAmount, vatRate))
      : this.roundMoney(
          input.items.reduce((sum, item) => {
            const lineTotal = Number(item.unit_price || 0) * item.quantity;
            const discountShare =
              subtotal > 0 ? (lineTotal / subtotal) * discountAmount : 0;
            return (
              sum +
              calculateIncludedVat(
                Math.max(0, lineTotal - discountShare),
                Number(item.tax_rate || 0),
              )
            );
          }, 0),
        );

    return {
      subtotal,
      discountAmount,
      shippingFee,
      vatEnabled: vatAmount > 0,
      vatRate,
      vatAmount,
      totalAmount,
    };
  }

  private async calculatePricing(
    input: AdminOrderPricingInput,
    client?: Prisma.TransactionClient,
  ): Promise<CalculatedAdminOrder> {
    const products = await this.orderAdminRepository.findOrderProducts(
      input.items,
      client,
    );
    const productById = new Map(
      products.map((product) => [product.id, product]),
    );
    const subtotal = this.roundMoney(
      input.items.reduce(
        (sum, item) => sum + Number(item.unit_price || 0) * item.quantity,
        0,
      ),
    );
    const discountAmount = this.roundMoney(input.discount_amount || 0);
    const shippingFee = this.roundMoney(input.shipping_fee || 0);
    const items = input.items.map((item) => {
      const product = productById.get(item.product_id);

      if (!product) {
        throw new NotFoundError('Product not found');
      }

      const variant = item.variant_id
        ? product.variants.find((candidate) => candidate.id === item.variant_id)
        : null;

      if (item.variant_id && !variant) {
        throw new NotFoundError('Product variant not found');
      }

      return this.buildItemSnapshot(
        item,
        product,
        variant,
        subtotal,
        discountAmount,
      );
    });
    const positiveRates = [
      ...new Set(items.map((item) => item.taxRate).filter((rate) => rate > 0)),
    ];
    const itemRates = new Set(items.map((item) => item.taxRate));
    const hasSingleTaxableRate =
      itemRates.size === 1 && positiveRates.length === 1;
    const totalAmount = Math.max(
      0,
      this.roundMoney(subtotal - discountAmount + shippingFee),
    );
    const vatRate = hasSingleTaxableRate ? positiveRates[0] : 0;
    const vatAmount = hasSingleTaxableRate
      ? this.roundMoney(calculateIncludedVat(totalAmount, vatRate))
      : this.roundMoney(items.reduce((sum, item) => sum + item.taxAmount, 0));

    return {
      subtotal,
      discountAmount,
      shippingFee,
      vatEnabled: vatAmount > 0,
      vatRate,
      vatAmount,
      totalAmount,
      items,
    };
  }

  private validateItems(dto: { items: readonly unknown[] }) {
    if (!dto.items.length) {
      throw new BadRequestError('At least one product is required');
    }
  }

  private validateFulfillment(
    dto: CreateAdminOrderDto,
    fulfillmentMethod: fulfillment_method,
  ) {
    if (fulfillmentMethod === fulfillment_method.PICKUP) {
      const paymentType =
        dto.payment?.type ??
        dto.payment_method ??
        payment_method.CASH_ON_DELIVERY;
      if (paymentType === AdminOrderPaymentType.CASH_ON_DELIVERY) {
        throw new BadRequestError(
          'Cash on delivery is not available for in-store pickup orders',
        );
      }

      const hasPickupAddressInput = Boolean(
        dto.shipping_address?.trim() ||
        dto.address_line1?.trim() ||
        dto.city?.trim() ||
        dto.postal_code?.trim(),
      );
      if (dto.save_address && !dto.address_id && hasPickupAddressInput) {
        const requiredAddressFields: Array<[unknown, string]> = [
          [dto.address_line1, 'Address line 1'],
          [dto.city, 'City'],
          [dto.country, 'Country'],
          [dto.postal_code, 'Postal code'],
        ];
        const missing = requiredAddressFields
          .filter(([value]) => typeof value !== 'string' || !value.trim())
          .map(([, label]) => label);

        if (missing.length) {
          throw new BadRequestError(
            `Pickup address is optional, but a saved address requires: ${missing.join(', ')}`,
          );
        }
      }
      return;
    }

    const requiredFields: Array<[unknown, string]> = [
      [dto.customer_id, 'Customer'],
      [dto.receiver_name, 'Receiver name'],
      [dto.shipping_address, 'Shipping address'],
      [dto.zip_code, 'Postcode'],
      [dto.address_line1, 'Address line 1'],
      [dto.city, 'City'],
      [dto.country, 'Country'],
      [dto.postal_code, 'Postal code'],
    ];
    const missing = requiredFields
      .filter(([value]) => typeof value !== 'string' || !value.trim())
      .map(([, label]) => label);

    if (missing.length) {
      throw new BadRequestError(
        `Shipping orders require: ${missing.join(', ')}`,
      );
    }
  }

  private buildItemSnapshot(
    item: AdminOrderPricingInput['items'][number],
    product: AdminOrderProduct,
    variant: AdminOrderProduct['variants'][number] | null | undefined,
    subtotal: number,
    discountAmount: number,
  ): CalculatedAdminOrderItem {
    const lineTotal = this.roundMoney(item.unit_price * item.quantity);
    const discountShare =
      subtotal > 0 ? (lineTotal / subtotal) * discountAmount : 0;
    const taxableGrossAmount = Math.max(0, lineTotal - discountShare);
    const taxRate = Number(product.tax_category?.rate ?? 0);
    const taxAmount = this.roundMoney(
      calculateIncludedVat(taxableGrossAmount, taxRate),
    );

    return {
      productId: product.id,
      variantId: variant?.id ?? null,
      name: variant ? `${product.name} - ${variant.name}` : product.name,
      sku: variant?.sku ?? product.sku ?? null,
      attributes: this.normalizeAttributes(variant?.attributes),
      imageUrl: variant?.image_url ?? product.images?.[0] ?? null,
      unitPrice: item.unit_price,
      quantity: item.quantity,
      totalPrice: lineTotal,
      lineNote: item.line_note?.trim() || null,
      taxCategoryId: product.tax_category_id ?? null,
      taxCategoryCode: product.tax_category?.code ?? null,
      taxCategoryName: product.tax_category?.name ?? null,
      taxRate,
      taxAmount,
      taxLabel: 'VAT',
    };
  }

  private roundMoney(value: number) {
    return Math.round(value * 100) / 100;
  }

  private normalizeAttributes(value: unknown): AdminOrderJsonObject {
    if (!this.isRecord(value)) return {};

    return Object.fromEntries(
      Object.entries(value).flatMap(([key, entry]) => {
        const normalized = this.normalizeJsonValue(entry);
        return normalized === undefined ? [] : [[key, normalized]];
      }),
    );
  }

  private normalizeJsonValue(value: unknown): AdminOrderJsonValue | undefined {
    if (
      value === null ||
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean'
    ) {
      return value;
    }

    if (Array.isArray(value)) {
      return value.flatMap((entry) => {
        const normalized = this.normalizeJsonValue(entry);
        return normalized === undefined ? [] : [normalized];
      });
    }

    return this.isRecord(value) ? this.normalizeAttributes(value) : undefined;
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}
