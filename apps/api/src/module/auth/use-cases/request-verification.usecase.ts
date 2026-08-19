import { Injectable, Logger } from '@nestjs/common';
import { SendVerificationEmailUseCase } from 'module/email/use-cases/send-verification-email.usecase';
import { UsersService } from 'module/user/user.service';
import { VerificationService } from 'module/verification/verification.service';
import { BaseUseCase } from 'shared/interfaces/base-usecase.interface';
import { RequestVerificationDto } from '../dto/request-verification.dto';
import { VerificationSessionService } from '../service/verification-session.service';
import {
  hashAuthIdentifier,
  normalizeAuthIdentifier,
} from '../utils/auth-security.util';

@Injectable()
export class RequestVerificationUseCase implements BaseUseCase<
  RequestVerificationDto,
  { sessionId: string }
> {
  private readonly logger = new Logger(RequestVerificationUseCase.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly verificationService: VerificationService,
    private readonly verificationSessionService: VerificationSessionService,
    private readonly sendVerificationEmailUseCase: SendVerificationEmailUseCase,
  ) {}

  async execute(dto: RequestVerificationDto): Promise<{ sessionId: string }> {
    const email = normalizeAuthIdentifier(dto.email);

    // Return the same opaque shape for missing, verified and unverified
    // accounts to prevent account enumeration.
    const sessionId =
      await this.verificationSessionService.createSession(email);

    const user = await this.usersService.findByEmail(email);
    if (!user || user.is_verified) {
      return { sessionId };
    }

    await this.sendVerificationCode(email).catch((error: unknown) => {
      this.logger.warn({
        event: 'auth.verification_delivery_failed',
        identifierHash: hashAuthIdentifier(email),
        reason: error instanceof Error ? error.name : 'UnknownError',
      });
    });

    return { sessionId };
  }

  private async sendVerificationCode(email: string): Promise<void> {
    const { expiresAt, code } = await this.verificationService.generate({
      namespace: 'email_verification',
      subject: email,
      ttlSec: 15 * 60, // 15 minutes
      length: 6,
      maxAttempts: 5,
      rateLimitMax: 6,
      rateLimitWindowSec: 24 * 60 * 60, // 24 hours
    });

    const ttl = expiresAt - Date.now();

    await this.sendVerificationEmailUseCase.execute({
      to: email,
      code,
      ttl,
    });
  }
}
