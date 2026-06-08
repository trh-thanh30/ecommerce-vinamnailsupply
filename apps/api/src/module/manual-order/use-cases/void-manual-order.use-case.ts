import { Injectable } from '@nestjs/common';
import { manual_order_status, type User } from '@prisma/client';
import { NotFoundError } from 'app/common/response';
import { serializeManualOrder } from '../manual-order.mapper';
import { ManualOrderRepository } from '../repository/manual-order.repository';

@Injectable()
export class VoidManualOrderUseCase {
  constructor(private readonly manualOrderRepository: ManualOrderRepository) {}

  async execute(code: string, actor: User) {
    const current = await this.manualOrderRepository.findByCode(code);

    if (!current) {
      throw new NotFoundError('Manual order not found');
    }

    if (current.status === manual_order_status.VOID) {
      return serializeManualOrder(current);
    }

    const order = await this.manualOrderRepository.update(current.id, {
      status: manual_order_status.VOID,
      updated_by_id: actor.id,
    });

    return serializeManualOrder(order);
  }
}
