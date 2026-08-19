import { Injectable, Logger } from '@nestjs/common';
import { SendForgotPasswordEmailUseCase } from 'module/email/use-cases/send-forgot-password-email.usecase';
import { UsersService } from 'module/user/user.service';
import { VerificationService } from 'module/verification/verification.service';
import { BaseUseCase } from 'shared/interfaces/base-usecase.interface';
import { ForgotPasswordDto } from '../dto/forgot-password.dto';
import { VerificationSessionService } from '../service/verification-session.service';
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
    private readonly usersService: UsersService,
    private readonly verificationService: VerificationService,
    private readonly verificationSessionService: VerificationSessionService,
    private readonly sendForgotPasswordEmailUseCase: SendForgotPasswordEmailUseCase,
  ) {}

  async execute(dto: ForgotPasswordDto): Promise<string> {
    const email = normalizeAuthIdentifier(dto.email);

    // Always create an opaque session so the public response cannot reveal
    // whether the account exists.
    const sessionId =
      await this.verificationSessionService.createSession(email);
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      return sessionId;
    }

    try {
      // Generate a reset code and its expiration time
      const { expiresAt, code } = await this.verificationService.generate({
        namespace: 'password_reset',
        subject: email,
        ttlSec: 15 * 60, // 15 minutes
        length: 6,
        maxAttempts: 5,
        rateLimitMax: 3,
        rateLimitWindowSec: 60 * 15, // 15 minutes
      });
      const ttl = new Date(expiresAt);

      // Send forgot password email asynchronously
      await this.sendForgotPasswordEmailUseCase.execute({
        to: email,
        code,
        ttl,
      });

      return sessionId;
    } catch (error) {
      this.logger.warn({
        event: 'auth.password_reset_delivery_failed',
        identifierHash: hashAuthIdentifier(email),
        reason: error instanceof Error ? error.name : 'UnknownError',
      });
      return sessionId;
    }
  }
}
