import { Injectable } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { VerificationSessionService } from 'module/auth/services/verification-session.service';
import { AuthRecoveryJobData } from 'module/email/email-job.types';
import { VerificationService } from 'module/verification/verification.service';
import { WorkerEmailService } from './worker.service';

const OTP_TTL_SECONDS = 15 * 60;

@Injectable()
export class AuthRecoveryProcessorService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly verificationService: VerificationService,
    private readonly verificationSessionService: VerificationSessionService,
    private readonly emailService: WorkerEmailService,
  ) {}

  async process(data: AuthRecoveryJobData): Promise<void> {
    const email = await this.resolveEmail(data);
    if (!email) {
      return;
    }

    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { is_verified: true },
    });

    if (data.action === 'forgot-password') {
      if (!user) {
        return;
      }
      await this.sendForgotPasswordEmail(email);
      return;
    }

    if (!user || user.is_verified) {
      if (data.action === 'resend-verification') {
        await this.verificationSessionService.deleteSession(data.sessionId);
      }
      return;
    }

    await this.sendVerificationEmail(email);
    if (data.action === 'resend-verification') {
      await this.verificationSessionService.extendSession(data.sessionId);
    }
  }

  private async resolveEmail(
    data: AuthRecoveryJobData,
  ): Promise<string | null> {
    if (data.action !== 'resend-verification') {
      return data.email;
    }

    return await this.verificationSessionService.getEmail(data.sessionId);
  }

  private async sendForgotPasswordEmail(email: string): Promise<void> {
    const { code, expiresAt } = await this.verificationService.generate({
      namespace: 'password_reset',
      subject: email,
      ttlSec: OTP_TTL_SECONDS,
      length: 6,
      maxAttempts: 5,
      rateLimitMax: 3,
      rateLimitWindowSec: OTP_TTL_SECONDS,
    });

    await this.emailService.sendTemplatedEmail(email, 'forgot-password', {
      code,
      ttl: this.toRemainingMinutes(expiresAt),
      subject: 'Reset your password',
    });
  }

  private async sendVerificationEmail(email: string): Promise<void> {
    const { code, expiresAt } = await this.verificationService.generate({
      namespace: 'email_verification',
      subject: email,
      ttlSec: OTP_TTL_SECONDS,
      length: 6,
      maxAttempts: 5,
      rateLimitMax: 6,
      rateLimitWindowSec: 24 * 60 * 60,
    });

    await this.emailService.sendTemplatedEmail(email, 'verification', {
      code,
      ttl: this.toRemainingMinutes(expiresAt),
      subject: 'Verify your email to complete registration',
    });
  }

  private toRemainingMinutes(expiresAt: number): number {
    const remainingMilliseconds = Math.max(0, expiresAt - Date.now());
    return Math.ceil(remainingMilliseconds / 60_000);
  }
}
