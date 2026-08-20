import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import {
  createEmailFingerprint,
  maskEmail,
  redactEmails,
} from 'common/helpers/email-security.util';
import {
  AuthRecoveryJobData,
  AuthRecoveryJobInput,
  EmailQueueJobData,
  SendEmailJobData,
} from './email-job.types';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(
    @InjectQueue('email') private readonly emailQueue: Queue<EmailQueueJobData>,
  ) {}

  async sendJob(data: SendEmailJobData): Promise<void> {
    try {
      await this.emailQueue.add(
        'send-email',
        data,
        data.deliveryTracking
          ? {
              attempts: 6,
              backoff: { type: 'exponential', delay: 5000 },
            }
          : undefined,
      );
      this.logger.log(`Email job queued for ${maskEmail(data.to)}`);
    } catch (error) {
      this.logger.error(
        `Failed to queue email for ${maskEmail(data.to)}: ${redactEmails(error)}`,
      );
      throw new Error('Email queuing failed');
    }
  }

  async queueAuthRecovery(data: AuthRecoveryJobInput): Promise<void> {
    try {
      await this.emailQueue.add('auth-recovery', {
        ...data,
        kind: 'auth-recovery',
      } as AuthRecoveryJobData);
      this.logger.log({
        event: 'auth.recovery_job_queued',
        action: data.action,
      });
    } catch (error) {
      this.logger.error({
        event: 'auth.recovery_job_queue_failed',
        action: data.action,
        reason: error instanceof Error ? error.name : 'UnknownError',
      });
      throw new Error('Auth recovery queuing failed');
    }
  }

  async sendMail(
    to: string,
    subject: string,
    text: string,
    html?: string,
  ): Promise<void> {
    const idempotencyKey = `email:${createEmailFingerprint(to, subject)}`;
    await this.sendJob({
      to,
      subject,
      text,
      html,
      idempotencyKey,
    });
  }
}
