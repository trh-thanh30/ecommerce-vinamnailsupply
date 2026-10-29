import { Injectable } from '@nestjs/common';
import { Prisma, loyalty_transaction_type } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';

type DbClient = Prisma.TransactionClient | PrismaService;
export type LoyaltySettingUpdateData = Partial<{
  is_enabled: boolean;
  money_per_point: Prisma.Decimal;
  point_value: Prisma.Decimal;
  award_after_payment: boolean;
  expiration_mode: Prisma.Enumloyalty_expiration_modeFieldUpdateOperationsInput['set'];
  expiration_days: number;
  redemption_mode: Prisma.Enumloyalty_redemption_modeFieldUpdateOperationsInput['set'];
  min_points_to_redeem: number;
  max_redeem_percent: number;
  allow_coupon_stacking: boolean;
}>;

@Injectable()
export class LoyaltyRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return this.prisma.$transaction(fn);
  }

  getSetting(client: DbClient = this.prisma) {
    return client.loyaltySetting.upsert({
      where: { id: 'default' },
      update: {},
      create: { id: 'default' },
    });
  }

  updateSetting(
    data: LoyaltySettingUpdateData,
    client: DbClient = this.prisma,
  ) {
    return client.loyaltySetting.upsert({
      where: { id: 'default' },
      create: {
        id: 'default',
        ...data,
      },
      update: data,
    });
  }

  findCustomerById(id: string, client: DbClient = this.prisma) {
    return client.customer.findUnique({ where: { id } });
  }

  updateCustomerBalance(
    customerId: string,
    points: number,
    client: DbClient = this.prisma,
  ) {
    return client.customer.update({
      where: { id: customerId },
      data: { loyalty_points_balance: { increment: points } },
    });
  }

  createLedger(
    data: Prisma.LoyaltyLedgerUncheckedCreateInput,
    client: DbClient = this.prisma,
  ) {
    return client.loyaltyLedger.create({ data });
  }

  listLedger(params: {
    customerId: string;
    skip: number;
    take: number;
    type?: loyalty_transaction_type;
  }) {
    const where: Prisma.LoyaltyLedgerWhereInput = {
      customer_id: params.customerId,
      ...(params.type ? { type: params.type } : {}),
    };

    return Promise.all([
      this.prisma.loyaltyLedger.findMany({
        where,
        skip: params.skip,
        take: params.take,
        orderBy: { created_at: 'desc' },
      }),
      this.prisma.loyaltyLedger.count({ where }),
    ]);
  }

  findOrderForAward(orderId: string, client: DbClient = this.prisma) {
    return client.order.findUnique({
      where: { id: orderId },
      include: {
        payments: {
          orderBy: { created_at: 'desc' },
          take: 1,
        },
      },
    });
  }

  findEarnLedgerForOrder(orderId: string, client: DbClient = this.prisma) {
    return client.loyaltyLedger.findFirst({
      where: { order_id: orderId, type: loyalty_transaction_type.EARN },
    });
  }

  findRedeemLedgerForOrder(orderId: string, client: DbClient = this.prisma) {
    return client.loyaltyLedger.findFirst({
      where: { order_id: orderId, type: loyalty_transaction_type.REDEEM },
    });
  }
}
