import { PrismaClient } from '@prisma/client';

const zones = [
  {
    name: 'UK Fallback',
    code: 'UK_FALLBACK',
    country: 'UK',
    postcode_pattern: '*',
  },
  {
    name: 'London South West',
    code: 'UK_LONDON_SW',
    country: 'UK',
    postcode_pattern: 'SW',
  },
  {
    name: 'London East',
    code: 'UK_LONDON_E',
    country: 'UK',
    postcode_pattern: 'E',
  },
  {
    name: 'Scottish Highlands',
    code: 'UK_HIGHLANDS',
    country: 'UK',
    postcode_pattern: 'AB',
  },
  {
    name: 'Northern Ireland',
    code: 'UK_NI',
    country: 'UK',
    postcode_pattern: 'BT',
  },
  {
    name: 'Channel Islands Jersey',
    code: 'UK_JERSEY',
    country: 'UK',
    postcode_pattern: 'JE',
  },
  {
    name: 'Channel Islands Guernsey',
    code: 'UK_GUERNSEY',
    country: 'UK',
    postcode_pattern: 'GY',
  },
  {
    name: 'Isle of Man',
    code: 'UK_IOM',
    country: 'UK',
    postcode_pattern: 'IM',
  },
];

const carriers = [
  { name: 'Royal Mail', code: 'ROYAL_MAIL' },
  { name: 'DPD', code: 'DPD' },
  { name: 'Specialist Courier', code: 'SPECIALIST_COURIER' },
];

const services = [
  {
    carrierCode: 'ROYAL_MAIL',
    name: 'Tracked 48',
    code: 'RM_TRACKED_48',
    description: 'Sample tracked economy service',
    supports_liquid: true,
    supports_flammable: false,
  },
  {
    carrierCode: 'DPD',
    name: 'Next Day',
    code: 'DPD_NEXT_DAY',
    description: 'Sample next day parcel service',
    supports_liquid: true,
    supports_flammable: false,
  },
  {
    carrierCode: 'SPECIALIST_COURIER',
    name: 'Restricted Goods',
    code: 'SPECIALIST_RESTRICTED',
    description: 'Sample service for liquid or flammable goods',
    supports_liquid: true,
    supports_flammable: true,
  },
];

const parcelTypes = ['LETTER', 'LARGE_LETTER', 'SMALL_PARCEL'] as const;
const weightBands = [
  { from: 0, to: 0.1, multiplier: 1 },
  { from: 0.1, to: 0.5, multiplier: 1.35 },
  { from: 0.5, to: 1, multiplier: 1.75 },
  { from: 1, to: 2, multiplier: 2.35 },
  { from: 2, to: 5, multiplier: 3.4 },
];

const serviceBasePrice: Record<string, number> = {
  RM_TRACKED_48: 2.5,
  DPD_NEXT_DAY: 4.75,
  SPECIALIST_RESTRICTED: 7.5,
};

const zoneSurcharge: Record<string, number> = {
  UK_FALLBACK: 0,
  UK_LONDON_SW: 0,
  UK_LONDON_E: 0,
  UK_HIGHLANDS: 2.25,
  UK_NI: 3,
  UK_JERSEY: 4.5,
  UK_GUERNSEY: 4.5,
  UK_IOM: 4,
};

const parcelSurcharge: Record<(typeof parcelTypes)[number], number> = {
  LETTER: 0,
  LARGE_LETTER: 0.85,
  SMALL_PARCEL: 1.75,
};

const zoneCodes = zones.map((zone) => zone.code);
const serviceCodes = services.map((service) => service.code);

export interface SeedUkShippingOptions {
  mode?: 'upsert' | 'create-only';
}

export async function seedUkShipping(
  prisma: PrismaClient,
  options: SeedUkShippingOptions = {},
) {
  const mode = options.mode ?? 'upsert';

  console.log(
    '\n🚚 Seeding UK shipping zones, carriers, services, and rates...',
  );

  for (const zone of zones) {
    const existing = await prisma.shippingZone.findUnique({
      where: { code: zone.code },
    });

    if (mode === 'create-only') {
      if (existing) {
        console.log(`↪️  Shipping zone ${zone.code} exists. Skipping.`);
        continue;
      }

      await prisma.shippingZone.create({
        data: { ...zone, is_active: true },
      });
    } else {
      await prisma.shippingZone.upsert({
        where: { code: zone.code },
        update: { ...zone, is_active: true },
        create: { ...zone, is_active: true },
      });
    }
  }

  for (const carrier of carriers) {
    const existing = await prisma.shippingCarrier.findUnique({
      where: { code: carrier.code },
    });

    if (mode === 'create-only') {
      if (existing) {
        console.log(`↪️  Shipping carrier ${carrier.code} exists. Skipping.`);
        continue;
      }

      await prisma.shippingCarrier.create({
        data: { ...carrier, is_active: true },
      });
    } else {
      await prisma.shippingCarrier.upsert({
        where: { code: carrier.code },
        update: { ...carrier, is_active: true },
        create: { ...carrier, is_active: true },
      });
    }
  }

  for (const service of services) {
    const carrier = await prisma.shippingCarrier.findUniqueOrThrow({
      where: { code: service.carrierCode },
    });

    const existing = await prisma.shippingService.findUnique({
      where: { code: service.code },
    });

    const data = {
      carrier_id: carrier.id,
      name: service.name,
      code: service.code,
      description: service.description,
      supports_liquid: service.supports_liquid,
      supports_flammable: service.supports_flammable,
      is_active: true,
    };

    if (mode === 'create-only') {
      if (existing) {
        console.log(`↪️  Shipping service ${service.code} exists. Skipping.`);
        continue;
      }

      await prisma.shippingService.create({ data });
    } else {
      await prisma.shippingService.upsert({
        where: { code: service.code },
        update: {
          carrier_id: data.carrier_id,
          name: data.name,
          description: data.description,
          supports_liquid: data.supports_liquid,
          supports_flammable: data.supports_flammable,
          is_active: data.is_active,
        },
        create: data,
      });
    }
  }

  const seededZones = await prisma.shippingZone.findMany({
    where: { code: { in: zoneCodes } },
  });
  const seededServices = await prisma.shippingService.findMany({
    where: { code: { in: serviceCodes } },
  });

  for (const zone of seededZones) {
    for (const service of seededServices) {
      for (const parcelType of parcelTypes) {
        for (const band of weightBands) {
          const basePrice = serviceBasePrice[service.code];
          const surcharge = zoneSurcharge[zone.code];

          if (basePrice === undefined || surcharge === undefined) {
            throw new Error(
              `Missing shipping seed price configuration for zone ${zone.code} and service ${service.code}.`,
            );
          }

          const price =
            basePrice * band.multiplier +
            surcharge +
            parcelSurcharge[parcelType];

          const existing = await prisma.shippingRate.findFirst({
            where: {
              zone_id: zone.id,
              service_id: service.id,
              parcel_type: parcelType,
              weight_from: band.from,
              weight_to: band.to,
            },
          });

          const data = {
            zone_id: zone.id,
            service_id: service.id,
            parcel_type: parcelType,
            weight_from: band.from,
            weight_to: band.to,
            price: Number(price.toFixed(2)),
            is_active: true,
          };

          if (existing) {
            if (mode === 'upsert') {
              await prisma.shippingRate.update({
                where: { id: existing.id },
                data,
              });
            }
          } else {
            await prisma.shippingRate.create({
              data: {
                zone: { connect: { id: zone.id } },
                service: { connect: { id: service.id } },
                parcel_type: data.parcel_type,
                weight_from: data.weight_from,
                weight_to: data.weight_to,
                price: data.price,
                is_active: data.is_active,
              },
            });
          }
        }
      }
    }
  }

  console.log('✅ UK shipping seed completed.');
}
