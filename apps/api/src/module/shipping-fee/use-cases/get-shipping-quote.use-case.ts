import { Injectable, Logger } from '@nestjs/common';
import { DEFAULT_PARCEL_TYPE } from 'app/module/shipping-fee/constant';
import {
  MissingShippingItem,
  ParcelGroup,
  ShippingQuote,
  ShippingQuoteCartItem,
} from 'app/module/shipping-fee/types';
import { ShippingSettingService } from 'app/module/shipping-setting/shipping-setting.service';
import { ShippingRepository } from '../repositories/shipping-fee.repository';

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

type RegularFreeShippingQuote = {
  enabled: boolean;
  min_order_value: number;
  regular_shipping_enabled: boolean;
  regular_shipping_fee: number;
  combine_regular_fee_with_measured: boolean;
  eligible: boolean;
  applied: boolean;
  remaining_amount: number;
  has_excluded_items: boolean;
};

type LiquidShippingQuote = NonNullable<ShippingQuote['liquid_shipping']>;

type ShippingSettingConfig = Awaited<
  ReturnType<ShippingSettingService['getDefault']>
>;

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
    const shippingSetting = await this.shippingSettingService.getDefault();
    const liquidItems = physicalItems.filter((item) => item.product.is_liquid);
    const measuredItems = physicalItems.filter((item) =>
      this.requiresMeasuredShipping(item),
    );
    const regularItems = physicalItems.filter(
      (item) => !item.product.is_liquid && !this.requiresMeasuredShipping(item),
    );

    if (physicalItems.length === 0) {
      return {
        postcode,
        zone: null,
        free_shipping: this.resolveRegularFreeShipping(
          shippingSetting,
          [],
          subtotal,
          false,
        ),
        liquid_shipping: this.resolveLiquidShipping(shippingSetting, []),
        options: [],
      };
    }

    const freeShipping = this.resolveRegularFreeShipping(
      shippingSetting,
      regularItems,
      subtotal,
      false,
    );
    const liquidShipping = this.resolveLiquidShipping(
      shippingSetting,
      liquidItems,
    );
    const regularShippingFee =
      regularItems.length > 0 && freeShipping.regular_shipping_enabled
        ? freeShipping.regular_shipping_fee
        : 0;
    const missingShippingItems =
      this.findMissingShippingMeasurements(measuredItems);

    if (missingShippingItems.length > 0) {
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
        liquid_shipping: liquidShipping,
        parcel_groups: [],
        missing_shipping_items: missingShippingItems,
        options: [],
      };
    }

    if (measuredItems.length === 0) {
      const appliedFreeShipping =
        regularItems.length > 0 && freeShipping.eligible;
      const totalShippingFee =
        (appliedFreeShipping ? 0 : regularShippingFee) +
        liquidShipping.total_fee;

      return {
        postcode,
        zone: null,
        restricted_goods: {
          contains_liquid: liquidItems.length > 0,
          contains_flammable: false,
        },
        free_shipping: {
          ...freeShipping,
          applied: appliedFreeShipping,
        },
        liquid_shipping: liquidShipping,
        parcel_groups: [],
        options: [
          {
            carrier: {
              id: 'regular-flat',
              code: 'REGULAR',
              name: 'Standard Shipping',
            },
            service: {
              id: 'regular-flat',
              code: 'REGULAR_FLAT',
              name: 'Standard Delivery',
              description:
                'Flat rate shipping for non-liquid, non-bulky products',
            },
            total_price: Number(totalShippingFee.toFixed(2)),
            parcel_rates: [],
          },
        ],
      };
    }

    const zone = await this.detectZone(postcode);
    if (!zone) {
      this.logger.warn(
        `No active shipping zone found for postcode ${postcode}. Returning empty shipping options.`,
      );

      return {
        postcode,
        zone: null,
        restricted_goods: {
          contains_liquid: liquidItems.length > 0,
          contains_flammable: physicalItems.some(
            (item) => item.product.is_flammable,
          ),
        },
        free_shipping: {
          ...freeShipping,
          applied: false,
        },
        liquid_shipping: liquidShipping,
        parcel_groups: this.groupByParcelType(measuredItems),
        options: [],
      };
    }

    const containsLiquid = liquidItems.length > 0;
    const containsFlammable = measuredItems.some(
      (item) => item.product.is_flammable,
    );
    const parcelGroups = this.groupByParcelType(measuredItems);
    const ratesByService = new Map<string, ShippingServiceRateGroup>();

    for (const group of parcelGroups) {
      const rates = await this.shippingRepository.findRatesForParcelGroup({
        zoneId: zone.id,
        parcelType: group.parcelType,
        chargeableWeight: group.chargeableWeight,
      });

      const supportedRates = rates.filter((rate) => {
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
        total_price: this.resolveMeasuredOptionTotal(
          option.totalPrice,
          freeShipping,
          regularItems.length > 0,
          liquidShipping.total_fee,
        ),
        parcel_rates: option.parcelRates,
      }))
      .sort((a, b) => a.total_price - b.total_price);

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
        eligible: false,
        applied: false,
      },
      liquid_shipping: liquidShipping,
      parcel_groups: parcelGroups,
      options,
    };
  }

  private resolveRegularFreeShipping(
    setting: ShippingSettingConfig,
    items: ShippingQuoteCartItem[],
    subtotal: number,
    applied: boolean,
  ): RegularFreeShippingQuote {
    const enabled = setting?.free_shipping_enabled ?? true;
    const regularShippingEnabled = setting?.regular_shipping_enabled ?? true;
    const regularShippingFee = Number(setting?.regular_shipping_fee ?? 8);
    const minOrderValue = Number(
      setting?.regular_free_shipping_min_order_value ??
        setting?.free_shipping_min_order_value ??
        150,
    );
    const combineRegularFeeWithMeasured =
      setting?.combine_regular_fee_with_measured ?? false;
    const hasExcludedItems = items.some(
      (item) => item.product.no_free_shipping,
    );
    const remainingAmount = Math.max(minOrderValue - subtotal, 0);
    const eligible =
      enabled &&
      regularShippingEnabled &&
      !hasExcludedItems &&
      remainingAmount === 0;

    return {
      enabled,
      min_order_value: minOrderValue,
      regular_shipping_enabled: regularShippingEnabled,
      regular_shipping_fee: regularShippingFee,
      combine_regular_fee_with_measured: combineRegularFeeWithMeasured,
      eligible,
      applied,
      remaining_amount: Number(remainingAmount.toFixed(2)),
      has_excluded_items: hasExcludedItems,
    };
  }

  private resolveMeasuredOptionTotal(
    measuredTotalPrice: number,
    freeShipping: RegularFreeShippingQuote,
    hasRegularItems: boolean,
    liquidShippingFee: number,
  ) {
    const shouldAddRegularFee =
      hasRegularItems &&
      freeShipping.combine_regular_fee_with_measured &&
      freeShipping.regular_shipping_enabled &&
      !freeShipping.eligible;

    const total =
      measuredTotalPrice +
      liquidShippingFee +
      (shouldAddRegularFee ? freeShipping.regular_shipping_fee : 0);

    return Number(total.toFixed(2));
  }

  private resolveLiquidShipping(
    setting: ShippingSettingConfig,
    items: ShippingQuoteCartItem[],
  ): LiquidShippingQuote {
    const enabled = setting?.liquid_shipping_enabled ?? true;
    const unitsPerPackage = Math.max(
      1,
      Number(setting?.liquid_units_per_package ?? 4),
    );
    const feePerPackage = Number(setting?.liquid_shipping_fee_per_package ?? 8);
    const totalQuantity = items.reduce(
      (total, item) => total + Math.max(0, item.quantity || 0),
      0,
    );
    const packageCount =
      enabled && totalQuantity > 0
        ? Math.ceil(totalQuantity / unitsPerPackage)
        : 0;
    const totalFee = packageCount * feePerPackage;

    return {
      enabled,
      units_per_package: unitsPerPackage,
      fee_per_package: feePerPackage,
      total_quantity: totalQuantity,
      package_count: packageCount,
      total_fee: Number(totalFee.toFixed(2)),
    };
  }

  private requiresMeasuredShipping(item: ShippingQuoteCartItem) {
    return Boolean(item.product.is_flammable || item.product.is_big_size);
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
    const weight = this.resolvePositiveNumber(
      item.variant?.weight,
      item.product.weight,
    );
    const length = this.resolvePositiveNumber(
      item.variant?.length,
      item.product.length,
    );
    const width = this.resolvePositiveNumber(
      item.variant?.width,
      item.product.width,
    );
    const height = this.resolvePositiveNumber(
      item.variant?.height,
      item.product.height,
    );
    const volumetricWeight =
      length && width && height ? (length * width * height) / 5000 : null;

    if (weight && volumetricWeight) {
      return Math.max(weight, volumetricWeight);
    }

    return weight ?? volumetricWeight ?? 0;
  }

  private findMissingShippingMeasurements(
    items: ShippingQuoteCartItem[],
  ): MissingShippingItem[] {
    return items
      .filter((item) => !this.hasChargeableWeightBasis(item))
      .map((item) => ({
        product_id: item.product.id,
        variant_id: item.variant?.id ?? null,
        name: item.product.name ?? null,
        reason: 'MISSING_WEIGHT_OR_DIMENSIONS',
      }));
  }

  private hasChargeableWeightBasis(item: ShippingQuoteCartItem) {
    const weight = this.resolvePositiveNumber(
      item.variant?.weight,
      item.product.weight,
    );
    if (weight) return true;

    const length = this.resolvePositiveNumber(
      item.variant?.length,
      item.product.length,
    );
    const width = this.resolvePositiveNumber(
      item.variant?.width,
      item.product.width,
    );
    const height = this.resolvePositiveNumber(
      item.variant?.height,
      item.product.height,
    );

    return Boolean(length && width && height);
  }

  private resolvePositiveNumber(
    overrideValue?: number | string | null,
    fallbackValue?: number | string | null,
  ) {
    const value = overrideValue ?? fallbackValue;
    if (value === undefined || value === null) return null;

    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }

  private normalizePostcode(postcode: string) {
    return postcode.replace(/\s+/g, '').trim().toUpperCase();
  }
}
