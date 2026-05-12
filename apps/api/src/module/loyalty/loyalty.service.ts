import { Injectable } from '@nestjs/common';
import {
  AdjustLoyaltyPointsDto,
  LoyaltyLedgerQueryDto,
  PreviewLoyaltyRedemptionDto,
  RedeemLoyaltyPointsDto,
} from './dto/loyalty.dto';
import { Prisma } from '@prisma/client';
import { UpdateLoyaltySettingDto } from './dto/loyalty-setting.dto';
import { AdjustCustomerLoyaltyPointsUseCase } from './use-cases/adjust-customer-loyalty-points.use-case';
import { AwardOrderLoyaltyPointsUseCase } from './use-cases/award-order-loyalty-points.use-case';
import { GetCustomerLoyaltyUseCase } from './use-cases/get-customer-loyalty.use-case';
import { GetLoyaltySettingUseCase } from './use-cases/get-loyalty-setting.use-case';
import { ListCustomerLoyaltyLedgerUseCase } from './use-cases/list-customer-loyalty-ledger.use-case';
import { PreviewLoyaltyRedemptionUseCase } from './use-cases/preview-loyalty-redemption.use-case';
import { RedeemLoyaltyPointsUseCase } from './use-cases/redeem-loyalty-points.use-case';
import { UpdateLoyaltySettingUseCase } from './use-cases/update-loyalty-setting.use-case';

@Injectable()
export class LoyaltyService {
  constructor(
    private readonly getLoyaltySettingUseCase: GetLoyaltySettingUseCase,
    private readonly updateLoyaltySettingUseCase: UpdateLoyaltySettingUseCase,
    private readonly getCustomerLoyaltyUseCase: GetCustomerLoyaltyUseCase,
    private readonly listCustomerLoyaltyLedgerUseCase: ListCustomerLoyaltyLedgerUseCase,
    private readonly previewLoyaltyRedemptionUseCase: PreviewLoyaltyRedemptionUseCase,
    private readonly adjustCustomerLoyaltyPointsUseCase: AdjustCustomerLoyaltyPointsUseCase,
    private readonly awardOrderLoyaltyPointsUseCase: AwardOrderLoyaltyPointsUseCase,
    private readonly redeemLoyaltyPointsUseCase: RedeemLoyaltyPointsUseCase,
  ) {}

  getSetting() {
    return this.getLoyaltySettingUseCase.execute();
  }

  updateSetting(dto: UpdateLoyaltySettingDto) {
    return this.updateLoyaltySettingUseCase.execute(dto);
  }

  getCustomerLoyalty(customerId: string) {
    return this.getCustomerLoyaltyUseCase.execute(customerId);
  }

  listCustomerLedger(customerId: string, query: LoyaltyLedgerQueryDto) {
    return this.listCustomerLoyaltyLedgerUseCase.execute(customerId, query);
  }

  previewRedemption(customerId: string, dto: PreviewLoyaltyRedemptionDto) {
    return this.previewLoyaltyRedemptionUseCase.execute(customerId, dto);
  }

  adjustCustomerPoints(customerId: string, dto: AdjustLoyaltyPointsDto) {
    return this.adjustCustomerLoyaltyPointsUseCase.execute(customerId, dto);
  }

  awardOrderPoints(orderId: string) {
    return this.awardOrderLoyaltyPointsUseCase.execute(orderId);
  }

  redeemPoints(customerId: string, dto: RedeemLoyaltyPointsDto) {
    return this.redeemLoyaltyPointsUseCase.execute(customerId, dto);
  }

  redeemPointsForCheckout(
    customerId: string,
    input: {
      orderId: string;
      points: number;
      subtotal: number;
      shippingFee: number;
    },
    tx: Prisma.TransactionClient,
  ) {
    return this.redeemLoyaltyPointsUseCase.redeemForCheckout(
      customerId,
      input,
      tx,
    );
  }
}
