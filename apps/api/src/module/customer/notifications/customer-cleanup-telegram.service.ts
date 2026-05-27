import { Inject, Injectable, Logger } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { appConfig, telegramConfig } from 'app/config';

type CleanupNotificationStatus = 'success' | 'failure';

type CleanupNotificationPayload = {
  status: CleanupNotificationStatus;
  deletedCount?: number;
  cutoff?: Date;
  error?: unknown;
};

@Injectable()
export class CustomerCleanupTelegramService {
  private readonly logger = new Logger(CustomerCleanupTelegramService.name);

  constructor(
    @Inject(telegramConfig.KEY)
    private readonly teleCfg: ConfigType<typeof telegramConfig>,
    @Inject(appConfig.KEY)
    private readonly appCfg: ConfigType<typeof appConfig>,
  ) {}

  async sendGuestCleanupResult(payload: CleanupNotificationPayload) {
    const botToken = this.teleCfg.botToken;
    const chatId = this.teleCfg.chatId;

    if (!botToken || !chatId) {
      this.logger.debug(
        'Telegram guest cleanup notification skipped: missing OPS_TELEGRAM_BOT_TOKEN or OPS_TELEGRAM_CHAT_ID',
      );
      return;
    }

    const message = this.buildMessage(payload);
    const response = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          chat_id: chatId,
          text: message,
          parse_mode: 'HTML',
          disable_web_page_preview: 'true',
        }),
      },
    );

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new Error(
        `Telegram notification failed: ${response.status} ${body}`,
      );
    }
  }

  private buildMessage(payload: CleanupNotificationPayload) {
    const statusLabel = payload.status === 'success' ? 'SUCCESS' : 'FAILED';
    const appName = this.appCfg.name ?? 'API';
    const environment = this.appCfg.env ?? 'development';
    const deletedCount = payload.deletedCount ?? 0;
    const cutoff = payload.cutoff?.toISOString() ?? 'N/A';
    const errorMessage = payload.error
      ? this.escapeHtml(this.getErrorMessage(payload.error))
      : 'N/A';

    return [
      `<b>Guest customer cleanup ${statusLabel}</b>`,
      '',
      `<b>App:</b> <code>${this.escapeHtml(appName)}</code>`,
      `<b>Environment:</b> <code>${this.escapeHtml(environment)}</code>`,
      `<b>Status:</b> <code>${statusLabel}</code>`,
      `<b>Deleted:</b> <code>${deletedCount}</code>`,
      `<b>Cutoff:</b> <code>${cutoff}</code>`,
      `<b>Time:</b> <code>${new Date().toISOString()}</code>`,
      `<b>Error:</b> <code>${errorMessage}</code>`,
    ].join('\n');
  }

  private getErrorMessage(error: unknown) {
    if (error instanceof Error) {
      return error.message;
    }

    return String(error);
  }

  private escapeHtml(value: string) {
    return value
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  }
}
