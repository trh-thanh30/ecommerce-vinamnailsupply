import { Injectable } from '@nestjs/common';
import { manual_order_status, type User } from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { serializeManualOrder } from '../manual-order.mapper';
import { ManualOrderRepository } from '../repository/manual-order.repository';

@Injectable()
export class SubmitManualOrderUseCase {
  constructor(private readonly manualOrderRepository: ManualOrderRepository) {}

  async execute(code: string, actor: User) {
    const current = await this.manualOrderRepository.findByCode(code);

    if (!current) {
      throw new NotFoundError('Manual order not found');
    }

    if (current.status === manual_order_status.VOID) {
      throw new BadRequestError('VOID manual orders cannot be submitted');
    }

    if (!current.items.length) {
      throw new BadRequestError('Manual order must have at least one item');
    }

    const order = await this.manualOrderRepository.update(current.id, {
      status: manual_order_status.SUBMITTED,
      updated_by_id: actor.id,
    });

    return serializeManualOrder(order);
  }
}
