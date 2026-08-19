import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { BcryptService } from 'common/helpers/bcrypt.util';
import { BadRequestError } from 'common/response/client-errors/bad-request';
import { UnauthorizedError } from 'common/response/client-errors/unauthorized';
import { VerificationService } from 'module/verification/verification.service';
import { BaseUseCase } from 'shared/interfaces/base-usecase.interface';
import { ResetPasswordDto } from '../dto/reset-password.dto';
import { VerificationSessionService } from '../service/verification-session.service';
import { hashAuthIdentifier } from '../utils/auth-security.util';

@Injectable()
export class ResetPasswordUseCase implements BaseUseCase<
  ResetPasswordDto,
  void
> {
  private readonly logger = new Logger(ResetPasswordUseCase.name);

  constructor(
    private readonly verificationService: VerificationService,
    private readonly verificationSessionService: VerificationSessionService,
    private readonly prismaService: PrismaService,
    private readonly bcryptService: BcryptService,
  ) {}

  async execute(dto: ResetPasswordDto): Promise<void> {
    const { sessionId, code, password } = dto;

    // Get email from session
    const email = await this.verificationSessionService.getEmail(sessionId);
    if (!email) {
      throw new UnauthorizedError('Invalid or expired password reset session');
    }

    // Verify and consume the code using verification service
    const isValid = await this.verificationService.verifyAndConsume({
      namespace: 'password_reset',
      subject: email,
      code,
    });

    if (!isValid) {
      throw new BadRequestError('Invalid or expired verification code');
    }

    const user = await this.prismaService.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new BadRequestError('Invalid or expired verification code');
    }

    // Hash new password
    const hashedPassword = await this.bcryptService.hashPassword(password);

    // Update user password
    await this.prismaService.user.update({
      where: { email },
      data: { password: hashedPassword, refresh_token: null },
    });

    // Delete verification session after successful reset
    await this.verificationSessionService.deleteSession(sessionId);

    this.logger.log({
      event: 'auth.password_reset_succeeded',
      identifierHash: hashAuthIdentifier(email),
      userId: user.id,
    });
  }
}
