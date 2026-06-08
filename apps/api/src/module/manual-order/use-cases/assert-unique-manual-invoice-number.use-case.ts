import { Injectable } from '@nestjs/common';
import { ConflictError } from 'app/common/response';
import { ManualOrderRepository } from '../repository/manual-order.repository';

@Injectable()
export class AssertUniqueManualInvoiceNumberUseCase {
  constructor(private readonly manualOrderRepository: ManualOrderRepository) {}

  async execute(invoiceNumber: string, excludeId?: string) {
    const conflict = await this.manualOrderRepository.findInvoiceNumber(
      invoiceNumber,
      excludeId,
    );

    if (conflict) {
      throw new ConflictError('Invoice number already exists');
    }
  }
}
