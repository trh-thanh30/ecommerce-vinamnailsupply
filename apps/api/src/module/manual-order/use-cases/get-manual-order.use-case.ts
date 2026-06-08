import { Injectable } from '@nestjs/common';
import { NotFoundError } from 'app/common/response';
import { serializeManualOrder } from '../manual-order.mapper';
import { ManualOrderRepository } from '../repository/manual-order.repository';

@Injectable()
export class GetManualOrderUseCase {
  constructor(private readonly manualOrderRepository: ManualOrderRepository) {}

  async execute(code: string) {
    const order = await this.manualOrderRepository.findByCode(code);

    if (!order) {
      throw new NotFoundError('Manual order not found');
    }

    return serializeManualOrder(order);
  }
}
