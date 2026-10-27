import { Module } from '@nestjs/common';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { EmailModule } from 'app/module/email/email.module';
import { NotificationModule } from 'app/module/notification/notification.module';
import { WholesaleApplicationRepository } from './repositories/wholesale-application.repository';
import { CreateWholesaleApplicationUseCase } from './use-cases/create-wholesale-application.use-case';
import { GetWholesaleApplicationUseCase } from './use-cases/get-wholesale-application.use-case';
import { ListWholesaleApplicationsUseCase } from './use-cases/list-wholesale-applications.use-case';
import { ReviewWholesaleApplicationUseCase } from './use-cases/review-wholesale-application.use-case';
import { WholesaleApplicationController } from './wholesale-application.controller';
import { WholesaleApplicationService } from './wholesale-application.service';

@Module({
  imports: [PrismaModule, NotificationModule, EmailModule],
  controllers: [WholesaleApplicationController],
  providers: [
    WholesaleApplicationService,
    WholesaleApplicationRepository,
    CreateWholesaleApplicationUseCase,
    ListWholesaleApplicationsUseCase,
    GetWholesaleApplicationUseCase,
    ReviewWholesaleApplicationUseCase,
  ],
})
export class WholesaleApplicationModule {}
