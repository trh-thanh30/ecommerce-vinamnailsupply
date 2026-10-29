import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import {
  EmailQueueJobData,
  SendEmailJobData,
} from 'module/email/email-job.types';
import { AuthRecoveryProcessorService } from './services/auth-recovery.processor.service';
import { WorkerEmailService } from './services/worker.service';
import { InvoiceEmailDeliveryTrackerService } from './services/invoice-email-delivery-tracker.service';
import { maskEmail, redactEmails } from 'common/utils/email-security.util';

@Injectable()
@Processor('email', { concurrency: 5 })
export class EmailProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailProcessor.name);
  private readonly processedJobs = new Set<string>();

  constructor(
    private readonly emailService: WorkerEmailService,
    private readonly authRecoveryProcessor: AuthRecoveryProcessorService,
    private readonly invoiceEmailDeliveryTracker: InvoiceEmailDeliveryTrackerService,
  ) {
    super();
  }

  async process(job: Job<EmailQueueJobData>): Promise<void> {
    const data = job.data;
    if (data.kind === 'auth-recovery') {
      await this.authRecoveryProcessor.process(data);
      return;
    }

    await this.processEmail(job, data);
  }

  private async processEmail(
    job: Job<EmailQueueJobData>,
    data: SendEmailJobData,
  ): Promise<void> {
    const { to, subject, text, html, template, context, idempotencyKey } = data;

    // Idempotency check - skip if already processed
    if (idempotencyKey && this.processedJobs.has(idempotencyKey)) {
      this.logger.log(
        `Skipping duplicate job ${job.id} with idempotency key: ${idempotencyKey}`,
      );
      return;
    }

    try {
      this.logger.log(`Processing email job ${job.id} to ${maskEmail(to)}`);

      // send progress
      await job.updateProgress(50);

      if (
        data.deliveryAcceptedAt &&
        data.deliveryTracking?.type === 'order-invoice'
      ) {
        await this.invoiceEmailDeliveryTracker.markSent(data.deliveryTracking);
        await job.updateProgress(100);
        return;
      }

      if (template && context) {
        // Send templated email
        await this.emailService.sendTemplatedEmail(to, template, context);
      } else {
        // Send regular email
        await this.emailService.sendEmail(
          to,
          subject || 'No Subject',
          text || '',
          html,
        );
      }

      if (data.deliveryTracking?.type === 'order-invoice') {
        data.deliveryAcceptedAt = new Date().toISOString();
        await job.updateData(data);
        await this.invoiceEmailDeliveryTracker.markSent(data.deliveryTracking);
      }

      // Mark as processed for idempotency only after all required side effects succeed.
      if (idempotencyKey) {
        this.processedJobs.add(idempotencyKey);
        // Clean up old processed jobs to prevent memory leak
        if (this.processedJobs.size > 10000) {
          // Keep only recent 5000 jobs
          const recentJobs = Array.from(this.processedJobs).slice(-5000);
          this.processedJobs.clear();
          recentJobs.forEach((key) => this.processedJobs.add(key));
        }
      }

      // mark job as completed
      await job.updateProgress(100);

      this.logger.log(`Email job ${job.id} completed successfully`);
    } catch (error) {
      this.logger.error(`Email job ${job.id} failed: ${redactEmails(error)}`);
      throw error; // Re-throw to mark job as failed
    }
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job<EmailQueueJobData>) {
    this.logger.log(`Email job ${job.id} completed`);
  }

  @OnWorkerEvent('failed')
  async onFailed(job: Job<EmailQueueJobData>, err: Error) {
    this.logger.error(`Email job ${job.id} failed: ${redactEmails(err)}`);

    const tracking =
      job.data.kind === 'auth-recovery' ? undefined : job.data.deliveryTracking;
    const maxAttempts = job.opts.attempts ?? 1;
    if (
      tracking?.type === 'order-invoice' &&
      !('deliveryAcceptedAt' in job.data && job.data.deliveryAcceptedAt) &&
      job.attemptsMade >= maxAttempts
    ) {
      await this.invoiceEmailDeliveryTracker.markFailed(tracking);
    }
  }

  @OnWorkerEvent('active')
  onActive(job: Job<EmailQueueJobData>) {
    this.logger.log(`Email job ${job.id} started processing`);
  }
}
