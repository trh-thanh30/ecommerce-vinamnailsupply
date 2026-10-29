import { Injectable } from '@nestjs/common';
import { BadRequestError } from 'app/common/response';
import { ShippingService } from 'app/module/shipping-fee/services/shipping-fee.service';
import type { ShippingQuoteCartItem } from 'app/module/shipping-fee/types';
import { CalculateAdminOrderShippingDto } from '../dto/calculate-admin-order-shipping.dto';
import { OrderAdminRepository } from '../repositories/order-admin.repository';

type AdminOrderProduct = Awaited<
  ReturnType<OrderAdminRepository['findOrderProducts']>
>[number];

type AdminShippingQuote = {
  shipping_fee: number;
  currency: 'GBP';
  method: string;
  source: 'CALCULATED';
  breakdown: Array<{ label: string; amount: number }>;
  warnings: string[];
};

@Injectable()
export class CalculateAdminOrderShippingUseCase {
  constructor(
    private readonly orderAdminRepository: OrderAdminRepository,
    private readonly shippingService: ShippingService,
  ) {}

  async execute(
    dto: CalculateAdminOrderShippingDto,
  ): Promise<AdminShippingQuote> {
    if (!dto.items.length) {
      throw new BadRequestError(
        'At least one product is required to calculate shipping',
      );
    }

    const subtotal = this.roundMoney(
      dto.items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0),
    );
    const warnings: string[] = [];

    if (!dto.shipping_address?.trim()) {
      warnings.push(
        'Shipping details were not provided, so the quote uses structured address fields.',
      );
    }

    const products = await this.orderAdminRepository.findOrderProducts(
      dto.items,
    );
    const productById = new Map(
      products.map((product) => [product.id, product]),
    );
    const shippingItems = dto.items.map((item) => {
      const product = productById.get(item.product_id);

      if (!product) {
        throw new BadRequestError(
          'One or more products are no longer available',
        );
      }

      const variant = item.variant_id
        ? product.variants.find((candidate) => candidate.id === item.variant_id)
        : null;

      if (item.variant_id && !variant) {
        throw new BadRequestError(
          'One or more product variants are no longer available',
        );
      }

      return this.toShippingQuoteItem(product, variant, item.quantity);
    });

    const quote = await this.shippingService.getShippingQuote(
      dto.postal_code.trim(),
      shippingItems,
      subtotal,
    );

    if (quote.missing_shipping_items?.length) {
      throw new BadRequestError(
        'Shipping cannot be calculated because some physical products are missing weight or dimensions',
        'SHIPPING_PRODUCT_MEASUREMENTS_REQUIRED',
        { items: quote.missing_shipping_items },
      );
    }

    const hasPhysicalItems = shippingItems.some(
      (item) => item.product.is_physical !== false,
    );

    if (!hasPhysicalItems) {
      return {
        shipping_fee: 0,
        currency: 'GBP',
        method: 'No shipping required',
        source: 'CALCULATED',
        breakdown: [{ label: 'Digital/non-physical items', amount: 0 }],
        warnings,
      };
    }

    if (!quote.options.length) {
      throw new BadRequestError(
        'No shipping service is available for these items and address',
        'SHIPPING_OPTION_UNAVAILABLE',
        { postal_code: dto.postal_code },
      );
    }

    const selectedOption = quote.options[0];

    return {
      shipping_fee: this.roundMoney(selectedOption.total_price),
      currency: 'GBP',
      method: selectedOption.service.name,
      source: 'CALCULATED',
      breakdown: this.buildBreakdown(selectedOption),
      warnings,
    };
  }

  private toShippingQuoteItem(
    product: AdminOrderProduct,
    variant: AdminOrderProduct['variants'][number] | null | undefined,
    quantity: number,
  ): ShippingQuoteCartItem {
    return {
      quantity,
      product: {
        id: product.id,
        name: product.name,
        is_physical: product.is_physical,
        weight: product.weight ? Number(product.weight) : null,
        length: product.length ? Number(product.length) : null,
        width: product.width ? Number(product.width) : null,
        height: product.height ? Number(product.height) : null,
        parcel_type: product.parcel_type,
        is_liquid: product.is_liquid,
        is_big_size: product.is_big_size,
        is_flammable: product.is_flammable,
        no_free_shipping: product.no_free_shipping ?? false,
      },
      variant: variant
        ? {
            id: variant.id,
            weight: variant.weight ? Number(variant.weight) : null,
            length: variant.length ? Number(variant.length) : null,
            width: variant.width ? Number(variant.width) : null,
            height: variant.height ? Number(variant.height) : null,
          }
        : null,
    };
  }

  private buildBreakdown(selectedOption: {
    total_price: number;
    parcel_rates: Array<{ parcel_type: string; price: number }>;
  }) {
    if (!selectedOption.parcel_rates.length) {
      return [
        {
          label: 'Shipping service',
          amount: this.roundMoney(selectedOption.total_price),
        },
      ];
    }

    return selectedOption.parcel_rates.map((rate) => ({
      label: this.formatParcelTypeLabel(rate.parcel_type),
      amount: this.roundMoney(rate.price),
    }));
  }

  private formatParcelTypeLabel(parcelType: string) {
    return parcelType
      .replaceAll('_', ' ')
      .toLowerCase()
      .replace(/\b\w/g, (char) => char.toUpperCase());
  }

  private roundMoney(value: number) {
    return Math.round(value * 100) / 100;
  }
}
