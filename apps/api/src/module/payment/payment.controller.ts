import { Controller, Post, Body } from '@nestjs/common';
import { PaymentService } from './payment.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { CurrentCustomerId } from 'app/common/decorators/customer.decorator';
import { Public } from 'app/common/decorators/public.decorator';

@Controller('payment')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Public()
  @Post()
  create(
    @Body() createPaymentDto: CreatePaymentDto,
    @CurrentCustomerId() customerId: string,
  ) {
    return this.paymentService.createPaymentIntent(
      createPaymentDto,
      customerId,
    );
  }
}
