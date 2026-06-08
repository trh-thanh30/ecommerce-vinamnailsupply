import { Injectable } from '@nestjs/common';
import { type User } from '@prisma/client';
import { NotFoundError } from 'app/common/response';
import {
  mapManualOrderAddress,
  mapManualOrderFields,
  mapManualOrderItem,
  serializeManualOrder,
} from '../manual-order.mapper';
import { CreateManualOrderDto } from '../dto/manual-order.dto';
import { ManualOrderRepository } from '../repository/manual-order.repository';
import { AssertUniqueManualInvoiceNumberUseCase } from './assert-unique-manual-invoice-number.use-case';
import { GenerateManualOrderCodeUseCase } from './generate-manual-order-code.use-case';

@Injectable()
export class CreateManualOrderUseCase {
  constructor(
    private readonly manualOrderRepository: ManualOrderRepository,
    private readonly generateCodeUseCase: GenerateManualOrderCodeUseCase,
    private readonly assertUniqueInvoiceNumberUseCase: AssertUniqueManualInvoiceNumberUseCase,
  ) {}

  async execute(dto: CreateManualOrderDto, actor: User) {
    const customer = await this.manualOrderRepository.findCustomer(
      dto.customer_id,
    );

    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    const invoiceNumber =
      dto.invoice_number?.trim() ||
      (await this.generateCodeUseCase.execute('invoice_number', 'INV'));
    await this.assertUniqueInvoiceNumberUseCase.execute(invoiceNumber);

    const order = await this.manualOrderRepository.transaction(async (tx) => {
      const existingAddress = dto.address_id
        ? await this.manualOrderRepository.findAddress(
            dto.address_id,
            dto.customer_id,
            tx,
          )
        : null;

      if (dto.address_id && !existingAddress) {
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

      return this.manualOrderRepository.create(
        {
          manual_order_code: await this.generateCodeUseCase.execute(
            'manual_order_code',
            'MO',
          ),
          invoice_number: invoiceNumber,
          invoice_date: dto.invoice_date
            ? new Date(dto.invoice_date)
            : new Date(),
          customer_id: dto.customer_id,
          address_id: address.id,
          customer_tier: dto.customer_tier ?? customer.customer_tier,
          ...mapManualOrderFields(dto),
          created_by_id: actor.id,
          items: {
            create: dto.items.map((item) => mapManualOrderItem(item)),
          },
        },
        tx,
      );
    });

    return serializeManualOrder(order);
  }
}
