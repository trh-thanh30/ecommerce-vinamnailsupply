import { Injectable, Logger } from '@nestjs/common';
import {
  DEFAULT_PARCEL_TYPE,
  DEFAULT_SHIPPING_WEIGHT_KG,
} from 'app/module/shipping-fee/constant';
import {
  ParcelGroup,
  ShippingQuote,
  ShippingQuoteCartItem,
} from 'app/module/shipping-fee/types';
import { ShippingSettingService } from 'app/module/shipping-setting/shipping-setting.service';
import { ShippingRepository } from '../repository/shipping-fee.repository';

type ActiveShippingZone = Awaited<
  ReturnType<ShippingRepository['findActiveZones']>
>[number];

type ShippingRateMatch = Awaited<
  ReturnType<ShippingRepository['findRatesForParcelGroup']>
>[number];

type ParcelRateQuote = {
  parcel_type: string;
  chargeable_weight: number;
  price: number;
};

type ShippingServiceRateGroup = {
  service: ShippingRateMatch['service'];
  totalPrice: number;
  parcelRates: ParcelRateQuote[];
};

@Injectable()
export class GetShippingQuoteUseCase {
  private readonly logger = new Logger(GetShippingQuoteUseCase.name);

  constructor(
    private readonly shippingRepository: ShippingRepository,
    private readonly shippingSettingService: ShippingSettingService,
  ) {}

  async execute(
    postcode: string,
    cartItems: ShippingQuoteCartItem[],
    subtotal = 0,
  ): Promise<ShippingQuote> {
    const selectedItems = cartItems.filter(
      (item) => item.is_selected !== false,
    );
    const physicalItems = selectedItems.filter(
      (item) => item.product.is_physical !== false,
    );

    if (physicalItems.length === 0) {
      return {
        postcode,
        zone: null,
        free_shipping: await this.resolveFreeShipping([], subtotal, false),
        options: [],
      };
    }

    const freeShipping = await this.resolveFreeShipping(
      physicalItems,
      subtotal,
      false,
    );

    const zone = await this.detectZone(postcode);
    if (!zone) {
      this.logger.warn(
        `No active shipping zone found for postcode ${postcode}. Returning empty shipping options.`,
      );

      return {
        postcode,
        zone: null,
        restricted_goods: {
          contains_liquid: physicalItems.some((item) => item.product.is_liquid),
          contains_flammable: physicalItems.some(
            (item) => item.product.is_flammable,
          ),
        },
        free_shipping: {
          ...freeShipping,
          applied: false,
        },
        parcel_groups: this.groupByParcelType(physicalItems),
        options: [],
      };
    }

    const containsLiquid = physicalItems.some((item) => item.product.is_liquid);
    const containsFlammable = physicalItems.some(
      (item) => item.product.is_flammable,
    );
    const parcelGroups = this.groupByParcelType(physicalItems);
    const ratesByService = new Map<string, ShippingServiceRateGroup>();

    for (const group of parcelGroups) {
      const rates = await this.shippingRepository.findRatesForParcelGroup({
        zoneId: zone.id,
        parcelType: group.parcelType,
        chargeableWeight: group.chargeableWeight,
      });

      const supportedRates = rates.filter((rate) => {
        if (containsLiquid && !rate.service.supports_liquid) return false;
        if (containsFlammable && !rate.service.supports_flammable) return false;
        return true;
      });

      for (const rate of supportedRates) {
        const serviceId = rate.service_id;
        const current = ratesByService.get(serviceId) ?? {
          service: rate.service,
          totalPrice: 0,
          parcelRates: [],
        };

        current.totalPrice += Number(rate.price);
        current.parcelRates.push({
          parcel_type: group.parcelType,
          chargeable_weight: group.chargeableWeight,
          price: Number(rate.price),
        });
        ratesByService.set(serviceId, current);
      }
    }

    const requiredGroupCount = parcelGroups.length;
    const options = Array.from(ratesByService.values())
      .filter((option) => option.parcelRates.length === requiredGroupCount)
      .map((option) => ({
        carrier: {
          id: option.service.carrier.id,
          code: option.service.carrier.code,
          name: option.service.carrier.name,
        },
        service: {
          id: option.service.id,
          code: option.service.code,
          name: option.service.name,
          description: option.service.description,
        },
        total_price: freeShipping.eligible
          ? 0
          : Number(option.totalPrice.toFixed(2)),
        parcel_rates: option.parcelRates,
      }))
      .sort((a, b) => a.total_price - b.total_price);

    const appliedFreeShipping = freeShipping.eligible && options.length > 0;

    return {
      postcode,
      zone: {
        id: zone.id,
        code: zone.code,
        name: zone.name,
        postcode_pattern: zone.postcode_pattern,
      },
      restricted_goods: {
        contains_liquid: containsLiquid,
        contains_flammable: containsFlammable,
      },
      free_shipping: {
        ...freeShipping,
        applied: appliedFreeShipping,
      },
      parcel_groups: parcelGroups,
      options,
    };
  }

  private async resolveFreeShipping(
    items: ShippingQuoteCartItem[],
    subtotal: number,
    applied: boolean,
  ) {
    const setting = await this.shippingSettingService.getDefault();
    const enabled = setting?.free_shipping_enabled ?? true;
    const minOrderValue = Number(setting?.free_shipping_min_order_value ?? 50);
    const hasExcludedItems = items.some(
      (item) => item.product.no_free_shipping,
    );
    const remainingAmount = Math.max(minOrderValue - subtotal, 0);
    const eligible = enabled && !hasExcludedItems && remainingAmount === 0;

    return {
      enabled,
      min_order_value: minOrderValue,
      eligible,
      applied,
      remaining_amount: Number(remainingAmount.toFixed(2)),
      has_excluded_items: hasExcludedItems,
    };
  }

  private async detectZone(
    postcode: string,
  ): Promise<ActiveShippingZone | null> {
    const normalizedPostcode = this.normalizePostcode(postcode);
    const zones = await this.shippingRepository.findActiveZones('UK');
    return (
      [...zones]
        .sort((a, b) => b.postcode_pattern.length - a.postcode_pattern.length)
        .find((candidate) =>
          String(candidate.postcode_pattern).toUpperCase() === '*'
            ? true
            : normalizedPostcode.startsWith(
                String(candidate.postcode_pattern).toUpperCase(),
              ),
        ) ?? null
    );
  }

  private groupByParcelType(items: ShippingQuoteCartItem[]): ParcelGroup[] {
    const groups = new Map<string, number>();

    for (const item of items) {
      const parcelType = this.resolveParcelType(item);
      const chargeableWeight = this.calculateChargeableWeight(item);
      const quantity = item.quantity || 1;
      groups.set(
        parcelType,
        (groups.get(parcelType) ?? 0) + chargeableWeight * quantity,
      );
    }

    return Array.from(groups.entries()).map(
      ([parcelType, chargeableWeight]) => ({
        parcelType,
        chargeableWeight: Number(chargeableWeight.toFixed(2)),
      }),
    );
  }

  private resolveParcelType(item: ShippingQuoteCartItem) {
    const parcelType = item.product.parcel_type?.trim();
    if (parcelType) return parcelType;

    this.logger.warn(
      `Using default parcel type ${DEFAULT_PARCEL_TYPE} for product ${item.product.id}`,
    );
    return DEFAULT_PARCEL_TYPE;
  }

  private calculateChargeableWeight(item: ShippingQuoteCartItem) {
    const weight = this.resolveNumber(
      item.variant?.weight,
      item.product.weight,
    );
    const length = this.resolveNumber(
      item.variant?.length,
      item.product.length,
    );
    const width = this.resolveNumber(item.variant?.width, item.product.width);
    const height = this.resolveNumber(
      item.variant?.height,
      item.product.height,
    );

    const resolvedWeight = this.resolveShippingWeight(item, weight);

    if (!length || !width || !height) {
      return resolvedWeight;
    }

    const volumetricWeight = (length * width * height) / 5000;
    return Math.max(resolvedWeight, volumetricWeight);
  }

  private resolveShippingWeight(
    item: ShippingQuoteCartItem,
    weight: number | null,
  ) {
    if (weight) return weight;

    this.logger.warn(
      `Using default shipping weight ${DEFAULT_SHIPPING_WEIGHT_KG}kg for product ${item.product.id}`,
    );
    return DEFAULT_SHIPPING_WEIGHT_KG;
  }

  private resolveNumber(
    overrideValue?: number | string | null,
    fallbackValue?: number | string | null,
  ) {
    const value = overrideValue ?? fallbackValue;
    if (value === undefined || value === null) return null;

    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  private normalizePostcode(postcode: string) {
    return postcode.replace(/\s+/g, '').trim().toUpperCase();
  }
}
