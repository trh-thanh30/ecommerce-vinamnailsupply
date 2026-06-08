import { Injectable } from '@nestjs/common';
import type { User } from '@prisma/client';
import {
  CreateManualOrderDto,
  UpdateManualOrderDto,
} from './dto/manual-order.dto';
import type { ManualOrderListQuery } from './manual-order.types';
import { CreateManualOrderUseCase } from './use-cases/create-manual-order.use-case';
import { GenerateManualOrderInvoiceUseCase } from './use-cases/generate-manual-order-invoice.use-case';
import { GetManualOrderStatsUseCase } from './use-cases/get-manual-order-stats.use-case';
import { GetManualOrderUseCase } from './use-cases/get-manual-order.use-case';
import { ListManualOrdersUseCase } from './use-cases/list-manual-orders.use-case';
import { SearchManualOrderCustomersUseCase } from './use-cases/search-manual-order-customers.use-case';
import { SearchManualOrderProductsUseCase } from './use-cases/search-manual-order-products.use-case';
import { SubmitManualOrderUseCase } from './use-cases/submit-manual-order.use-case';
import { UpdateManualOrderUseCase } from './use-cases/update-manual-order.use-case';
import { VoidManualOrderUseCase } from './use-cases/void-manual-order.use-case';

@Injectable()
export class ManualOrderService {
  constructor(
    private readonly listManualOrdersUseCase: ListManualOrdersUseCase,
    private readonly getManualOrderUseCase: GetManualOrderUseCase,
    private readonly createManualOrderUseCase: CreateManualOrderUseCase,
    private readonly updateManualOrderUseCase: UpdateManualOrderUseCase,
    private readonly submitManualOrderUseCase: SubmitManualOrderUseCase,
    private readonly voidManualOrderUseCase: VoidManualOrderUseCase,
    private readonly searchManualOrderCustomersUseCase: SearchManualOrderCustomersUseCase,
    private readonly searchManualOrderProductsUseCase: SearchManualOrderProductsUseCase,
    private readonly generateManualOrderInvoiceUseCase: GenerateManualOrderInvoiceUseCase,
    private readonly getManualOrderStatsUseCase: GetManualOrderStatsUseCase,
  ) {}

  list(query: ManualOrderListQuery) {
    return this.listManualOrdersUseCase.execute(query);
  }

  getStats() {
    return this.getManualOrderStatsUseCase.execute();
  }

  getByCode(code: string) {
    return this.getManualOrderUseCase.execute(code);
  }

  create(dto: CreateManualOrderDto, actor: User) {
    return this.createManualOrderUseCase.execute(dto, actor);
  }

  update(code: string, dto: UpdateManualOrderDto, actor: User) {
    return this.updateManualOrderUseCase.execute(code, dto, actor);
  }

  submit(code: string, actor: User) {
    return this.submitManualOrderUseCase.execute(code, actor);
  }

  void(code: string, actor: User) {
    return this.voidManualOrderUseCase.execute(code, actor);
  }

  searchCustomers(q: string, limit = 8) {
    return this.searchManualOrderCustomersUseCase.execute(q, limit);
  }

  searchProducts(q: string, customerId?: string, limit = 8) {
    return this.searchManualOrderProductsUseCase.execute(q, customerId, limit);
  }

  generateInvoicePdf(code: string) {
    return this.generateManualOrderInvoiceUseCase.execute(code);
  }
}
