import { Injectable } from '@nestjs/common';
import { InventoryRepository } from '../repository/inventory.repository';

@Injectable()
export class GetInventoryLogsUseCase {
  constructor(private readonly inventoryRepository: InventoryRepository) {}

  execute(inventoryId: string) {
    return this.inventoryRepository.findLogs(inventoryId);
  }
}
