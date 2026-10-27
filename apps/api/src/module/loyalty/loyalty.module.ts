import { Module } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { LoyaltyController } from './loyalty.controller';
import { LoyaltyService } from './loyalty.service';
import { LoyaltyRepository } from './repositories/loyalty.repository';
import { AdjustCustomerLoyaltyPointsUseCase } from './use-cases/adjust-customer-loyalty-points.use-case';
import { AwardOrderLoyaltyPointsUseCase } from './use-cases/award-order-loyalty-points.use-case';
import { GetCustomerLoyaltyUseCase } from './use-cases/get-customer-loyalty.use-case';
import { GetLoyaltySettingUseCase } from './use-cases/get-loyalty-setting.use-case';
import { ListCustomerLoyaltyLedgerUseCase } from './use-cases/list-customer-loyalty-ledger.use-case';
import { PreviewLoyaltyRedemptionUseCase } from './use-cases/preview-loyalty-redemption.use-case';
import { RedeemLoyaltyPointsUseCase } from './use-cases/redeem-loyalty-points.use-case';
import { UpdateLoyaltySettingUseCase } from './use-cases/update-loyalty-setting.use-case';

@Module({
  controllers: [LoyaltyController],
  providers: [
    LoyaltyService,
    LoyaltyRepository,
    PrismaService,
    GetLoyaltySettingUseCase,
    UpdateLoyaltySettingUseCase,
    GetCustomerLoyaltyUseCase,
    ListCustomerLoyaltyLedgerUseCase,
    PreviewLoyaltyRedemptionUseCase,
    AdjustCustomerLoyaltyPointsUseCase,
    AwardOrderLoyaltyPointsUseCase,
    RedeemLoyaltyPointsUseCase,
  ],
  exports: [LoyaltyService],
})
export class LoyaltyModule {}
