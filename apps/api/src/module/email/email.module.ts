import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { EmailService } from './email.service';
import { AdminEmailRecipientResolver } from './services/admin-email-recipient.resolver';
import { SendEmailUseCase } from './use-cases/send-email.usecase';
import { SendVerificationEmailUseCase } from './use-cases/send-verification-email.usecase';
import { SendForgotPasswordEmailUseCase } from './use-cases/send-forgot-password-email.usecase';

@Module({
  imports: [
    PrismaModule,
    BullModule.registerQueue({
      name: 'email',
    }),
  ],
  providers: [
    EmailService,
    AdminEmailRecipientResolver,
    SendEmailUseCase,
    SendVerificationEmailUseCase,
    SendForgotPasswordEmailUseCase,
  ],
  exports: [
    EmailService,
    AdminEmailRecipientResolver,
    SendEmailUseCase,
    SendVerificationEmailUseCase,
    SendForgotPasswordEmailUseCase,
  ],
})
export class EmailModule {}
