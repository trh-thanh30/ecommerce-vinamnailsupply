import { Injectable } from '@nestjs/common';
import {
  ShippingQuote,
  ShippingQuoteCartItem,
} from 'app/module/shipping-fee/types';
import {
  CreateShippingCarrierDto,
  CreateShippingRateDto,
  CreateShippingServiceDto,
  CreateShippingZoneDto,
  UpdateShippingCarrierDto,
  UpdateShippingRateDto,
  UpdateShippingServiceDto,
  UpdateShippingZoneDto,
} from '../dto/shipping-config.dto';
import { ShippingRepository } from '../repository/shipping-fee.repository';
import { GetShippingQuoteUseCase } from '../use-cases/get-shipping-quote.use-case';

@Injectable()
export class ShippingService {
  constructor(
    private readonly shippingRepository: ShippingRepository,
    private readonly getShippingQuoteUseCase: GetShippingQuoteUseCase,
  ) {}

  getShippingQuote(
    postcode: string,
    cartItems: ShippingQuoteCartItem[],
    subtotal?: number,
  ): Promise<ShippingQuote> {
    return this.getShippingQuoteUseCase.execute(postcode, cartItems, subtotal);
  }

  findZones() {
    return this.shippingRepository.findZones();
  }

  createZone(dto: CreateShippingZoneDto) {
    return this.shippingRepository.createZone(dto);
  }

  updateZone(id: string, dto: UpdateShippingZoneDto) {
    return this.shippingRepository.updateZone(id, dto);
  }

  removeZone(id: string) {
    return this.shippingRepository.removeZone(id);
  }

  findCarriers() {
    return this.shippingRepository.findCarriers();
  }

  createCarrier(dto: CreateShippingCarrierDto) {
    return this.shippingRepository.createCarrier(dto);
  }

  updateCarrier(id: string, dto: UpdateShippingCarrierDto) {
    return this.shippingRepository.updateCarrier(id, dto);
  }

  removeCarrier(id: string) {
    return this.shippingRepository.removeCarrier(id);
  }

  findServices() {
    return this.shippingRepository.findServices();
  }

  createService(dto: CreateShippingServiceDto) {
    return this.shippingRepository.createService(dto);
  }

  updateService(id: string, dto: UpdateShippingServiceDto) {
    return this.shippingRepository.updateService(id, dto);
  }

  removeService(id: string) {
    return this.shippingRepository.removeService(id);
  }

  findRates() {
    return this.shippingRepository.findRates();
  }

  createRate(dto: CreateShippingRateDto) {
    return this.shippingRepository.createRate(dto);
  }

  updateRate(id: string, dto: UpdateShippingRateDto) {
    return this.shippingRepository.updateRate(id, dto);
  }

  removeRate(id: string) {
    return this.shippingRepository.removeRate(id);
  }
}
