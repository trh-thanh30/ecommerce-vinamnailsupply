import { Injectable, Logger } from '@nestjs/common';
import { EmailService } from 'module/email/email.service';
import { BaseUseCase } from 'shared/interfaces/base-usecase.interface';
import { ForgotPasswordDto } from '../dto/forgot-password.dto';
import { VerificationSessionService } from '../services/verification-session.service';
import {
  hashAuthIdentifier,
  normalizeAuthIdentifier,
} from '../utils/auth-security.util';

@Injectable()
export class ForgotPasswordUseCase implements BaseUseCase<
  ForgotPasswordDto,
  string
> {
  private readonly logger = new Logger(ForgotPasswordUseCase.name);

  constructor(
    private readonly verificationSessionService: VerificationSessionService,
    private readonly emailService: EmailService,
  ) {}

  async execute(dto: ForgotPasswordDto): Promise<string> {
    const email = normalizeAuthIdentifier(dto.email);

    // Always create an opaque session so the public response cannot reveal
    // whether the account exists.
    const sessionId =
      await this.verificationSessionService.createSession(email);
    await this.emailService
      .queueAuthRecovery({ action: 'forgot-password', email })
      .catch((error: unknown) => {
        this.logger.warn({
          event: 'auth.password_reset_dispatch_failed',
          identifierHash: hashAuthIdentifier(email),
          reason: error instanceof Error ? error.name : 'UnknownError',
        });
      });

    return sessionId;
  }
}
