import { Injectable } from '@nestjs/common';
import { ManualOrderRepository } from '../repository/manual-order.repository';

@Injectable()
export class GenerateManualOrderCodeUseCase {
  constructor(private readonly manualOrderRepository: ManualOrderRepository) {}

  async execute(
    field: 'manual_order_code' | 'invoice_number',
    prefix: 'MO' | 'INV',
  ) {
    const last = await this.manualOrderRepository.findLastCode(field, prefix);
    const value = last?.[field];
    const start = value ? Number(value.slice(prefix.length)) + 1 : 1;

    return `${prefix}${String(start).padStart(6, '0')}`;
  }
}
