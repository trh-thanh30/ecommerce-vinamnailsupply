import { Injectable } from '@nestjs/common';
import { Address, Coupon, Prisma, tax_mode } from '@prisma/client';
import { CreateOrderUseCase } from './use-cases/create-order.use-case';
import { GetCustomerOrderUseCase } from './use-cases/get-customer-order.use-case';
import { ListCustomerOrdersUseCase } from './use-cases/list-customer-orders.use-case';

type CartItemInput = Prisma.CartItemGetPayload<{
  include: { product: true; variant: true };
}>;

@Injectable()
export class OrderService {
  constructor(
    private readonly createOrderUseCase: CreateOrderUseCase,
    private readonly listCustomerOrdersUseCase: ListCustomerOrdersUseCase,
    private readonly getCustomerOrderUseCase: GetCustomerOrderUseCase,
  ) {}

  createOrder(
    customerId: string,
    address: Address,
    selectedItems: CartItemInput[],
    coupon: Coupon | null,
    subtotal: number,
    discountAmount: number,
    finalShippingFee: number,
    totalAmount: number,
    vatSnapshot?: {
      vat_enabled: boolean;
      vat_rate: number;
      vat_label: string;
      vat_amount: number;
      tax_mode: tax_mode;
    },
    note?: string,
    tx?: Prisma.TransactionClient,
  ) {
    return this.createOrderUseCase.execute(
      customerId,
      address,
      selectedItems,
      coupon,
      subtotal,
      discountAmount,
      finalShippingFee,
      totalAmount,
      vatSnapshot,
      note,
      tx,
    );
  }

  findAll(
    customerId: string,
    query: {
      where: Record<string, unknown>;
      skip: number;
      take: number;
      orderBy: Record<string, 'asc' | 'desc'>;
    },
  ) {
    return this.listCustomerOrdersUseCase.execute(customerId, query);
  }

  findOne(id: string, customerId: string) {
    return this.getCustomerOrderUseCase.execute(id, customerId);
  }

  findOneByCode(orderCode: string, customerId: string) {
    return this.getCustomerOrderUseCase.executeByCode(orderCode, customerId);
  }
}
