import { Injectable, Logger } from '@nestjs/common';
import { SendVerificationEmailUseCase } from 'module/email/use-cases/send-verification-email.usecase';
import { UsersService } from 'module/user/user.service';
import { VerificationService } from 'module/verification/verification.service';
import { BaseUseCase } from 'shared/interfaces/base-usecase.interface';
import { VerificationSessionService } from '../service/verification-session.service';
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

  constructor(
    private readonly usersService: UsersService,
    private readonly verificationService: VerificationService,
    private readonly verificationSessionService: VerificationSessionService,
    private readonly sendVerificationEmailUseCase: SendVerificationEmailUseCase,
  ) {}

  async execute(dto: ResendVerificationDto): Promise<void> {
    // Get email from session
    const email = await this.verificationSessionService.getEmail(dto.sessionId);
    if (!email) {
      return;
    }

    const user = await this.usersService.findByEmail(email);
    if (!user || user.is_verified) {
      await this.verificationSessionService.deleteSession(dto.sessionId);
      return;
    }

    try {
      // Generate new verification code with rate limit (6 times per day)
      const { expiresAt, code } = await this.verificationService.generate({
        namespace: 'email_verification',
        subject: email,
        ttlSec: 15 * 60, // 15 minutes
        length: 6,
        maxAttempts: 5,
        rateLimitMax: 6, // 6 times per day
        rateLimitWindowSec: 24 * 60 * 60, // 24 hours
      });

      const ttl = expiresAt - Date.now(); // in milliseconds

      // Send verification email
      await this.sendVerificationEmailUseCase.execute({
        to: email,
        code,
        ttl,
      });

      // Extend session TTL
      await this.verificationSessionService.extendSession(dto.sessionId);
    } catch (error) {
      this.logger.warn({
        event: 'auth.verification_resend_failed',
        identifierHash: hashAuthIdentifier(email),
        reason: error instanceof Error ? error.name : 'UnknownError',
      });
    }
  }
}
