import { Injectable, Logger } from '@nestjs/common';
import { EmailService } from 'module/email/email.service';
import { BaseUseCase } from 'shared/interfaces/base-usecase.interface';
import { RequestVerificationDto } from '../dto/request-verification.dto';
import { VerificationSessionService } from '../services/verification-session.service';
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
    private readonly verificationSessionService: VerificationSessionService,
    private readonly emailService: EmailService,
  ) {}

  async execute(dto: RequestVerificationDto): Promise<{ sessionId: string }> {
    const email = normalizeAuthIdentifier(dto.email);

    // Return the same opaque shape for missing, verified and unverified
    // accounts to prevent account enumeration.
    const sessionId =
      await this.verificationSessionService.createSession(email);

    await this.emailService
      .queueAuthRecovery({ action: 'request-verification', email })
      .catch((error: unknown) => {
        this.logger.warn({
          event: 'auth.verification_dispatch_failed',
          identifierHash: hashAuthIdentifier(email),
          reason: error instanceof Error ? error.name : 'UnknownError',
        });
      });

    return { sessionId };
  }
}
