import {
  Controller,
  Inject,
  Logger,
  Post,
  type RawBodyRequest,
  Req,
} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { Public } from 'app/common/decorators/public.decorator';
import { BadRequestError } from 'app/common/response';
import { stripeConfig } from 'app/config';
import { Request } from 'express';
import Stripe from 'stripe';
import { WebhookService } from './webhook.service';

@Controller(['webhook', 'webhooks'])
export class WebhookController {
  private readonly logger = new Logger(WebhookController.name);

  constructor(
    private readonly webhookService: WebhookService,
    private readonly stripe: Stripe,
    @Inject(stripeConfig.KEY)
    private readonly configStripe: ConfigType<typeof stripeConfig>,
  ) {}

  @Public()
  @Post(['payment', 'stripe'])
  async handleWebhook(@Req() req: RawBodyRequest<Request>) {
    const sigHeader = req.headers['stripe-signature'];
    const signature = Array.isArray(sigHeader) ? sigHeader[0] : sigHeader;
    if (!signature) {
      throw new BadRequestError('Missing stripe-signature header');
    }

    // rawBody phải được enable trong main.ts
    const rawBody = req.rawBody;
    if (!rawBody) {
      throw new BadRequestError('Missing raw body');
    }

    let event: Stripe.Event;

    try {
      event = this.stripe.webhooks.constructEvent(
        rawBody,
        signature,
        this.configStripe.webhookSecret,
      );
      this.logger.log(`Received Stripe webhook event: ${event.type}`);
    } catch (err: any) {
      throw new BadRequestError(`Webhook signature invalid: ${err.message}`);
    }

    // Tách try riêng — lỗi signature vs lỗi business logic khác nhau
    try {
      switch (event.type) {
        case 'checkout.session.completed':
          await this.webhookService.handleCheckoutSessionCompleted(
            event.data.object,
          );
          break;

        case 'payment_intent.succeeded':
          await this.webhookService.handlePaymentSucceeded(event.data.object);
          break;

        case 'payment_intent.payment_failed':
          await this.webhookService.handlePaymentFailed(event.data.object);
          break;

        case 'charge.refunded':
          await this.webhookService.handleRefundSucceeded(event.data.object);
          break;

        default:
          this.logger.debug(`Unhandled Stripe webhook event: ${event.type}`);
          // Không throw — Stripe sẽ retry nếu trả về non-2xx
          break;
      }
    } catch (err) {
      this.logger.error(
        `Stripe webhook handler failed for event ${event.type}`,
        err instanceof Error ? err.stack : String(err),
      );
      throw new BadRequestError(`Webhook handler error: ${err.message}`);
    }

    return { received: true };
  }
}
