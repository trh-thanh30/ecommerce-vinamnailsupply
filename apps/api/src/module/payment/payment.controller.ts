import { Body, Controller, Param, Post } from '@nestjs/common';
import { user_role } from '@prisma/client';
import { CurrentCustomerId } from 'app/common/decorators/customer.decorator';
import { Public } from 'app/common/decorators/public.decorator';
import { Roles } from 'app/common/decorators/roles.decorator';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PaymentService } from './payment.service';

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

  @Public()
  @Post('preview')
  preview(
    @Body() createPaymentDto: CreatePaymentDto,
    @CurrentCustomerId() customerId: string,
  ) {
    return this.paymentService.previewCheckout(createPaymentDto, customerId);
  }

  @Post('refund/:id')
  @Roles([user_role.ADMIN])
  refund(@Param('id') id: string) {
    return this.paymentService.refund(id);
  }
}
