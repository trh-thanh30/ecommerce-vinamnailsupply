import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import {
  CreateCodPostcodeDto,
  CreateShippingCarrierDto,
  CreateShippingRateDto,
  CreateShippingServiceDto,
  CreateShippingZoneDto,
  UpdateCodPostcodeDto,
  UpdateShippingCarrierDto,
  UpdateShippingRateDto,
  UpdateShippingServiceDto,
  UpdateShippingZoneDto,
} from '../dto/shipping-config.dto';
import { normalizeCodPostcodePattern } from '../cod-postcode.util';

type DbClient = Prisma.TransactionClient | PrismaService;

@Injectable()
export class ShippingRepository {
  constructor(private readonly prisma: PrismaService) {}

  findZones() {
    return this.prisma.shippingZone.findMany({
      orderBy: [{ country: 'asc' }, { postcode_pattern: 'asc' }],
    });
  }

  findCodPostcodes() {
    return this.prisma.codPostcode.findMany({
      orderBy: [{ is_active: 'desc' }, { postcode_pattern: 'asc' }],
    });
  }

  findActiveCodPostcodes() {
    return this.prisma.codPostcode.findMany({
      where: { is_active: true },
      orderBy: { postcode_pattern: 'asc' },
    });
  }

  async findCodPostcode(id: string) {
    const postcode = await this.prisma.codPostcode.findUnique({
      where: { id },
    });
    if (!postcode) throw new NotFoundException('COD postcode not found');
    return postcode;
  }

  createCodPostcode(dto: CreateCodPostcodeDto) {
    return this.prisma.codPostcode.create({
      data: {
        postcode_pattern: normalizeCodPostcodePattern(dto.postcode_pattern),
        display_name: dto.display_name?.trim() || null,
        is_active: dto.is_active ?? true,
      },
    });
  }

  async updateCodPostcode(id: string, dto: UpdateCodPostcodeDto) {
    await this.findCodPostcode(id);
    return this.prisma.codPostcode.update({
      where: { id },
      data: {
        postcode_pattern:
          dto.postcode_pattern === undefined
            ? undefined
            : normalizeCodPostcodePattern(dto.postcode_pattern),
        display_name:
          dto.display_name === undefined
            ? undefined
            : dto.display_name?.trim() || null,
        is_active: dto.is_active,
      },
    });
  }

  async removeCodPostcode(id: string) {
    await this.findCodPostcode(id);
    return this.prisma.codPostcode.delete({ where: { id } });
  }

  async findZone(id: string) {
    const zone = await this.prisma.shippingZone.findUnique({ where: { id } });
    if (!zone) throw new NotFoundException('Shipping zone not found');
    return zone;
  }

  createZone(dto: CreateShippingZoneDto) {
    return this.prisma.shippingZone.create({
      data: {
        ...dto,
        code: dto.code.trim().toUpperCase(),
        country: dto.country?.trim().toUpperCase() ?? 'UK',
        postcode_pattern: dto.postcode_pattern.trim().toUpperCase(),
      },
    });
  }

  async updateZone(id: string, dto: UpdateShippingZoneDto) {
    await this.findZone(id);
    return this.prisma.shippingZone.update({
      where: { id },
      data: {
        ...dto,
        code: dto.code?.trim().toUpperCase(),
        country: dto.country?.trim().toUpperCase(),
        postcode_pattern: dto.postcode_pattern?.trim().toUpperCase(),
      },
    });
  }

  async removeZone(id: string) {
    await this.findZone(id);
    return this.prisma.shippingZone.delete({ where: { id } });
  }

  findCarriers() {
    return this.prisma.shippingCarrier.findMany({
      include: { services: true },
      orderBy: { name: 'asc' },
    });
  }

  async findCarrier(id: string) {
    const carrier = await this.prisma.shippingCarrier.findUnique({
      where: { id },
      include: { services: true },
    });
    if (!carrier) throw new NotFoundException('Shipping carrier not found');
    return carrier;
  }

  createCarrier(dto: CreateShippingCarrierDto) {
    return this.prisma.shippingCarrier.create({
      data: { ...dto, code: dto.code.trim().toUpperCase() },
    });
  }

  async updateCarrier(id: string, dto: UpdateShippingCarrierDto) {
    await this.findCarrier(id);
    return this.prisma.shippingCarrier.update({
      where: { id },
      data: { ...dto, code: dto.code?.trim().toUpperCase() },
    });
  }

  async removeCarrier(id: string) {
    await this.findCarrier(id);
    return this.prisma.shippingCarrier.delete({ where: { id } });
  }

  findServices() {
    return this.prisma.shippingService.findMany({
      include: { carrier: true },
      orderBy: [{ carrier: { name: 'asc' } }, { name: 'asc' }],
    });
  }

  async findService(id: string) {
    const service = await this.prisma.shippingService.findUnique({
      where: { id },
      include: { carrier: true },
    });
    if (!service) throw new NotFoundException('Shipping service not found');
    return service;
  }

  createService(dto: CreateShippingServiceDto) {
    return this.prisma.shippingService.create({
      data: {
        ...dto,
        code: dto.code.trim().toUpperCase(),
        description: dto.description?.trim() || null,
      },
      include: { carrier: true },
    });
  }

  async updateService(id: string, dto: UpdateShippingServiceDto) {
    await this.findService(id);
    return this.prisma.shippingService.update({
      where: { id },
      data: {
        ...dto,
        code: dto.code?.trim().toUpperCase(),
        description:
          dto.description === undefined
            ? undefined
            : dto.description?.trim() || null,
      },
      include: { carrier: true },
    });
  }

  async removeService(id: string) {
    await this.findService(id);
    return this.prisma.shippingService.delete({ where: { id } });
  }

  findRates() {
    return this.prisma.shippingRate.findMany({
      include: { zone: true, service: { include: { carrier: true } } },
      orderBy: [
        { zone: { postcode_pattern: 'asc' } },
        { parcel_type: 'asc' },
        { weight_from: 'asc' },
      ],
    });
  }

  async findRate(id: string) {
    const rate = await this.prisma.shippingRate.findUnique({
      where: { id },
      include: { zone: true, service: { include: { carrier: true } } },
    });
    if (!rate) throw new NotFoundException('Shipping rate not found');
    return rate;
  }

  createRate(dto: CreateShippingRateDto) {
    const { zone_id, service_id, ...data } = dto;

    return this.prisma.shippingRate.create({
      data: {
        ...data,
        zone: { connect: { id: zone_id } },
        service: { connect: { id: service_id } },
      },
      include: { zone: true, service: { include: { carrier: true } } },
    });
  }

  async updateRate(id: string, dto: UpdateShippingRateDto) {
    await this.findRate(id);
    const { zone_id, service_id, ...data } = dto;

    return this.prisma.shippingRate.update({
      where: { id },
      data: {
        ...data,
        ...(zone_id ? { zone: { connect: { id: zone_id } } } : {}),
        ...(service_id ? { service: { connect: { id: service_id } } } : {}),
      },
      include: { zone: true, service: { include: { carrier: true } } },
    });
  }

  async removeRate(id: string) {
    await this.findRate(id);
    return this.prisma.shippingRate.delete({ where: { id } });
  }

  async findActiveZones(country = 'UK', client: DbClient = this.prisma) {
    return await client.shippingZone.findMany({
      where: { country, is_active: true },
      orderBy: { postcode_pattern: 'desc' },
    });
  }

  async findRatesForParcelGroup(
    params: {
      zoneId: string;
      parcelType: string;
      chargeableWeight: number;
    },
    client: DbClient = this.prisma,
  ) {
    return await client.shippingRate.findMany({
      where: {
        zone_id: params.zoneId,
        parcel_type: params.parcelType,
        is_active: true,
        weight_from: { lte: params.chargeableWeight },
        weight_to: { gte: params.chargeableWeight },
        service: {
          is_active: true,
          carrier: { is_active: true },
        },
      },
      include: {
        service: {
          include: {
            carrier: true,
          },
        },
      },
      orderBy: { price: 'asc' },
    });
  }
}
