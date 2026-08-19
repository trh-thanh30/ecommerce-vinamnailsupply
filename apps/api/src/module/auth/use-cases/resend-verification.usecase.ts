import { Injectable, Logger } from '@nestjs/common';
import { EmailService } from 'module/email/email.service';
import { BaseUseCase } from 'shared/interfaces/base-usecase.interface';
import { hashAuthIdentifier } from '../utils/auth-security.util';

export interface ResendVerificationDto {
  sessionId: string;
}

@Injectable()
export class ResendVerificationUseCase implements BaseUseCase<
  ResendVerificationDto,
  void
> {
  private readonly logger = new Logger(ResendVerificationUseCase.name);

  constructor(private readonly emailService: EmailService) {}

  async execute(dto: ResendVerificationDto): Promise<void> {
    await this.emailService
      .queueAuthRecovery({
        action: 'resend-verification',
        sessionId: dto.sessionId,
      })
      .catch((error: unknown) => {
        this.logger.warn({
          event: 'auth.verification_resend_dispatch_failed',
          identifierHash: hashAuthIdentifier(dto.sessionId),
          reason: error instanceof Error ? error.name : 'UnknownError',
        });
      });
  }
}
