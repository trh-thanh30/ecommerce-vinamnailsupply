import { Injectable } from '@nestjs/common';
import { manual_order_status, type User } from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { UpdateManualOrderDto } from '../dto/manual-order.dto';
import {
  mapManualOrderAddress,
  mapManualOrderFields,
  mapManualOrderItem,
  serializeManualOrder,
} from '../manual-order.mapper';
import { ManualOrderRepository } from '../repository/manual-order.repository';
import { AssertUniqueManualInvoiceNumberUseCase } from './assert-unique-manual-invoice-number.use-case';

@Injectable()
export class UpdateManualOrderUseCase {
  constructor(
    private readonly manualOrderRepository: ManualOrderRepository,
    private readonly assertUniqueInvoiceNumberUseCase: AssertUniqueManualInvoiceNumberUseCase,
  ) {}

  async execute(code: string, dto: UpdateManualOrderDto, actor: User) {
    const current = await this.manualOrderRepository.findByCode(code);

    if (!current) {
      throw new NotFoundError('Manual order not found');
    }

    if (current.status === manual_order_status.VOID) {
      throw new BadRequestError('VOID manual orders cannot be edited');
    }

    const invoiceNumber = dto.invoice_number?.trim() || current.invoice_number;
    await this.assertUniqueInvoiceNumberUseCase.execute(
      invoiceNumber,
      current.id,
    );

    const customer = await this.manualOrderRepository.findCustomer(
      dto.customer_id,
    );

    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    const order = await this.manualOrderRepository.transaction(async (tx) => {
      const requestedAddressId = dto.address_id || current.address_id;
      const existingAddress = requestedAddressId
        ? await this.manualOrderRepository.findAddress(
            requestedAddressId,
            dto.customer_id,
            tx,
          )
        : null;

      if (requestedAddressId && !existingAddress) {
        throw new NotFoundError('Address not found');
      }

      const address = existingAddress
        ? await this.manualOrderRepository.updateAddress(
            existingAddress.id,
            mapManualOrderAddress(dto),
            tx,
          )
        : await this.manualOrderRepository.createAddress(
            {
              ...mapManualOrderAddress(dto),
              is_default: false,
            },
            tx,
          );

      return this.manualOrderRepository.update(
        current.id,
        {
          invoice_number: invoiceNumber,
          invoice_date: dto.invoice_date
            ? new Date(dto.invoice_date)
            : current.invoice_date,
          customer_id: dto.customer_id,
          address_id: address.id,
          customer_tier: dto.customer_tier ?? customer.customer_tier,
          ...mapManualOrderFields(dto),
          updated_by_id: actor.id,
          items: {
            deleteMany: {},
            create: dto.items.map((item) => mapManualOrderItem(item)),
          },
        },
        tx,
      );
    });

    return serializeManualOrder(order);
  }
}
