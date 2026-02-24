import { Injectable } from '@nestjs/common';
import { NotFoundError } from 'common/response/client-errors/not-found';
import { SendForgotPasswordEmailUseCase } from 'module/email/use-cases/send-forgot-password-email.usecase';
import { UsersService } from 'module/user/user.service';
import { VerificationService } from 'module/verification/verification.service';
import { BaseUseCase } from 'shared/interfaces/base-usecase.interface';
import { ForgotPasswordDto } from '../dto/forgot-password.dto';
import { VerificationSessionService } from '../service/verification-session.service';

@Injectable()
export class ForgotPasswordUseCase implements BaseUseCase<
  ForgotPasswordDto,
  string
> {
  constructor(
    private readonly usersService: UsersService,
    private readonly verificationService: VerificationService,
    private readonly verificationSessionService: VerificationSessionService,
    private readonly sendForgotPasswordEmailUseCase: SendForgotPasswordEmailUseCase,
  ) {}

  async execute(dto: ForgotPasswordDto): Promise<string> {
    const { email } = dto;

    // Find user by email
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      throw new NotFoundError('User with this email not found');
    }

    // Create verification session (random ID, not email-based)
    const sessionId =
      await this.verificationSessionService.createSession(email);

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

      console.log('Password reset code', {
        to: email,
        code,
        expiresAt: ttl.toISOString(),
      });

      // Send forgot password email asynchronously
      await this.sendForgotPasswordEmailUseCase.execute({
        to: email,
        code,
        ttl,
      });

      return sessionId;
    } catch (error) {
      console.error('Failed to generate or send password reset code:', error);
      throw error;
    }
  }
}
