import { Request } from 'express';
import { WebhookService } from './webhook.service';
import { stripeConfig } from 'app/config';
import type { ConfigType } from '@nestjs/config';
import Stripe from 'stripe';
import {
  Controller,
  Inject,
  Post,
  type RawBodyRequest,
  Req,
} from '@nestjs/common';
import { BadRequestError } from 'app/common/response';
import { Public } from 'app/common/decorators/public.decorator';

@Controller('webhook')
export class WebhookController {
  constructor(
    private readonly webhookService: WebhookService,
    private readonly stripe: Stripe,
    @Inject(stripeConfig.KEY)
    private readonly configStripe: ConfigType<typeof stripeConfig>,
  ) {}

  @Public()
  @Post('payment')
  async handleWebhook(@Req() req: RawBodyRequest<Request>) {
    const sigHeader = req.headers['stripe-signature'];

    if (!sigHeader) {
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
        sigHeader,
        this.configStripe.webhookSecret,
      );
      console.log(event);
      console.log(event.type);
    } catch (err: any) {
      throw new BadRequestError(`Webhook signature invalid: ${err.message}`);
    }

    // Tách try riêng — lỗi signature vs lỗi business logic khác nhau
    try {
      switch (event.type) {
        case 'payment_intent.succeeded':
          await this.webhookService.handlePaymentSucceeded(event.data.object);
          console.log('Payment Succeeded');
          break;

        case 'payment_intent.payment_failed':
          await this.webhookService.handlePaymentFailed(event.data.object);
          console.log('Payment Failed');
          break;

        case 'charge.refunded':
          await this.webhookService.handleRefundSucceeded(event.data.object);
          console.log('Charge Refunded');
          break;

        default:
          // Không throw — Stripe sẽ retry nếu trả về non-2xx
          break;
      }
    } catch (err) {
      throw new BadRequestError(`Webhook handler error: ${err.message}`);
    }

    return { received: true };
  }
}
