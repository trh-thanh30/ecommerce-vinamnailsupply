import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import * as fs from 'fs';
import * as Handlebars from 'handlebars';
import mjml2html from 'mjml';
import * as nodemailer from 'nodemailer';
import * as path from 'path';
import { z } from 'zod';
import { DEFAULT_STOREFRONT_FOOTER_CONFIG } from '@repo/shared/core';

import EmailConfig from 'config/email.config';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { maskEmail, redactEmails } from 'common/utils/email-security.util';

const emailSchema = z.string().email();

type EmailTemplate = {
  render: HandlebarsTemplateDelegate;
  engine: 'html' | 'mjml';
};

@Injectable()
export class WorkerEmailService implements OnModuleInit {
  private readonly logger = new Logger(WorkerEmailService.name);
  private readonly transporter: nodemailer.Transporter;
  private readonly templateCache = new Map<string, EmailTemplate>();

  constructor(
    @Inject(EmailConfig.KEY)
    private readonly emailConfig: ConfigType<typeof EmailConfig>,
    private readonly prisma: PrismaService,
  ) {
    this.transporter = nodemailer.createTransport({
      host: this.emailConfig.host,
      port: this.emailConfig.port,
      secure: this.emailConfig.secure,
      auth: {
        user: this.emailConfig.user,
        pass: this.emailConfig.pass,
      },
      ...({ family: 4 } as any), // Force IPv4 to prevent IPv6 timeouts on cloud providers
    });
  }

  async onModuleInit() {
    this.logger.log(
      `Initializing Email Worker with SMTP: ${this.emailConfig.host}:${this.emailConfig.port} (secure: ${this.emailConfig.secure})`,
    );
    // Verify transporter on initialization
    await this.verifyTransporter();
  }

  private async verifyTransporter(): Promise<void> {
    try {
      await this.transporter.verify();
      this.logger.log('Email transporter verified successfully');
    } catch (error) {
      this.logger.error(
        `Email transporter verification failed: ${error.message}`,
      );
      throw new Error('Email transporter configuration is invalid');
    }
  }

  private getCompiledTemplate(templateName: string): EmailTemplate {
    const shouldUseTemplateCache = process.env.NODE_ENV === 'production';

    if (!shouldUseTemplateCache || !this.templateCache.has(templateName)) {
      const configuredTemplatesDir = path.resolve(
        process.cwd(),
        this.emailConfig.templatesPath,
      );
      // __dirname points to src/workers/email/services in development and
      // dist/workers/email/services in production, so this fallback works in both layouts.
      const applicationTemplatesDir = path.resolve(
        __dirname,
        '..',
        '..',
        '..',
        'module',
        'email',
        'templates',
      );
      const candidates: Array<{
        path: string;
        engine: EmailTemplate['engine'];
      }> = [
        {
          path: path.join(configuredTemplatesDir, `${templateName}.mjml.hbs`),
          engine: 'mjml',
        },
        {
          path: path.join(configuredTemplatesDir, `${templateName}.hbs`),
          engine: 'html',
        },
        {
          path: path.join(applicationTemplatesDir, `${templateName}.mjml.hbs`),
          engine: 'mjml',
        },
        {
          path: path.join(applicationTemplatesDir, `${templateName}.hbs`),
          engine: 'html',
        },
      ];
      const resolvedTemplate = candidates.find((candidate) =>
        fs.existsSync(candidate.path),
      );

      if (!resolvedTemplate) {
        throw new Error(
          `Email template '${templateName}' not found. Searched: ${candidates
            .map((candidate) => candidate.path)
            .join(', ')}`,
        );
      }

      const templateSource = fs.readFileSync(resolvedTemplate.path, 'utf8');
      this.templateCache.set(templateName, {
        render: Handlebars.compile(templateSource),
        engine: resolvedTemplate.engine,
      });
    }
    return this.templateCache.get(templateName)!;
  }

  private async renderTemplate(
    template: EmailTemplate,
    context: Record<string, any>,
  ) {
    const output = template.render(context);

    if (template.engine === 'html') {
      return output;
    }

    const result = await mjml2html(output, {
      minify: true,
      validationLevel: 'soft',
    });

    if (result.errors.length > 0) {
      this.logger.warn(
        `MJML rendered with ${result.errors.length} warning(s): ${result.errors
          .map((error) => error.formattedMessage)
          .join(' | ')}`,
      );
    }

    return result.html;
  }

  async sendEmail(
    to: string,
    subject: string,
    text: string,
    html?: string,
  ): Promise<void> {
    // Validate email
    emailSchema.parse(to);

    try {
      const result = await this.transporter.sendMail({
        from: this.emailConfig.from,
        to,
        subject,
        text,
        html,
      });

      this.logger.log(
        `Email sent successfully to ${maskEmail(to)} with messageId: ${result.messageId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to send email to ${maskEmail(to)}: ${redactEmails(error)}`,
      );
      throw new Error('Email sending failed');
    }
  }

  async sendTemplatedEmail(
    to: string,
    templateName: string,
    context: Record<string, any>,
  ): Promise<void> {
    // Validate email
    emailSchema.parse(to);

    try {
      const template = this.getCompiledTemplate(templateName);
      const contactEmail = await this.resolveContactEmail();
      const orderTrackingUrl =
        templateName === 'order-confirmation' &&
        context.hasCustomerAccount &&
        context.orderCode
          ? new URL(
              `/profile/orders/${encodeURIComponent(context.orderCode)}`,
              this.emailConfig.storefrontUrl,
            ).toString()
          : null;
      const renderContext = {
        year: new Date().getFullYear(),
        to,
        ...context,
        contactEmail,
        logoUrl: this.emailConfig.logoUrl,
        storefrontUrl: this.emailConfig.storefrontUrl,
        orderTrackingUrl,
        ...(templateName === 'admin-stock-alert' ||
        templateName === 'admin-wholesale-application' ||
        templateName === 'admin-new-order'
          ? {
              adminLogoUrl: new URL(
                '/logo_black.png',
                this.emailConfig.storefrontUrl,
              ).toString(),
              adminDarkLogoUrl: new URL(
                '/logo_white_email.png',
                this.emailConfig.storefrontUrl,
              ).toString(),
            }
          : {}),
        ...(templateName === 'admin-stock-alert' ||
        templateName === 'admin-new-order'
          ? {
              adminOrderUrl: new URL(
                context.orderCode
                  ? `/orders/${encodeURIComponent(context.orderCode)}`
                  : '/orders',
                this.emailConfig.adminUrl,
              ).toString(),
              itemsShort: context.items?.length ?? 0,
              items: (context.items ?? []).map((item) => ({
                ...item,
                shortQty: Math.max(0, item.requestedQty - item.availableQty),
              })),
            }
          : {}),
      };
      const html = await this.renderTemplate(template, renderContext);

      // Generate subject from template or use default
      const baseSubject =
        context.subject || `Message from ${this.emailConfig.from}`;
      const shouldTimestampSubject =
        templateName === 'verification' || templateName === 'forgot-password';
      const subject = shouldTimestampSubject
        ? `${baseSubject} · ${new Date().toISOString().slice(0, 19).replace('T', ' ')} UTC`
        : baseSubject;

      await this.sendEmail(to, subject, '', html);
    } catch (error) {
      this.logger.error(
        `Failed to send templated email to ${maskEmail(to)}: ${redactEmails(error)}`,
      );
      throw error;
    }
  }

  private async resolveContactEmail(): Promise<string> {
    try {
      const setting = await this.prisma.storefrontSetting.findUnique({
        where: { id: 'default' },
        select: { footer_config: true },
      });
      const footerConfig = setting?.footer_config;

      if (
        footerConfig &&
        typeof footerConfig === 'object' &&
        !Array.isArray(footerConfig) &&
        'email' in footerConfig
      ) {
        const parsedEmail = emailSchema.safeParse(footerConfig.email);
        if (parsedEmail.success) {
          return parsedEmail.data;
        }
      }
    } catch (error) {
      this.logger.warn(
        `Cannot resolve storefront contact email: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    return DEFAULT_STOREFRONT_FOOTER_CONFIG.email;
  }

  async sendVerificationEmail(
    to: string,
    code: string,
    ttl: Date,
  ): Promise<void> {
    await this.sendTemplatedEmail(to, 'verification', {
      code,
      ttl: ttl.toISOString(),
      subject: 'Verify your email',
    });
  }

  async sendForgotPasswordEmail(
    to: string,
    code: string,
    ttl: Date,
  ): Promise<void> {
    await this.sendTemplatedEmail(to, 'forgot-password', {
      code,
      ttl: ttl.toISOString(),
      subject: 'Reset your password',
    });
  }
}
