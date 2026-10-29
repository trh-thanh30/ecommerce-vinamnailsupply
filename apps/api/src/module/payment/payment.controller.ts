import { Body, Controller, Param, Post } from '@nestjs/common';
import { user_role } from '@prisma/client';
import { CurrentCustomerId } from 'app/common/decorators/customer.decorator';
import { GuestId } from 'app/common/decorators/guest.decorator';
import { Public } from 'app/common/decorators/public.decorator';
import { Roles } from 'app/common/decorators/roles.decorator';
import { ForbiddenError } from 'app/common/response';
import { CustomerService } from 'app/module/customer/services/customer.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PaymentService } from './payment.service';

@Controller('payment')
export class PaymentController {
  constructor(
    private readonly paymentService: PaymentService,
    private readonly customerService: CustomerService,
  ) {}

  @Public()
  @Post()
  async create(
    @Body() createPaymentDto: CreatePaymentDto,
    @CurrentCustomerId() customerId: string,
    @GuestId() guestId: string,
  ) {
    const resolvedCustomerId = await this.resolveWritableCustomerId(
      customerId,
      guestId,
    );
    return this.paymentService.createPaymentIntent(
      createPaymentDto,
      resolvedCustomerId,
    );
  }

  @Public()
  @Post('preview')
  async preview(
    @Body() createPaymentDto: CreatePaymentDto,
    @CurrentCustomerId() customerId: string,
    @GuestId() guestId: string,
  ) {
    const resolvedCustomerId = await this.resolveWritableCustomerId(
      customerId,
      guestId,
    );
    return this.paymentService.previewCheckout(
      createPaymentDto,
      resolvedCustomerId,
    );
  }

  @Post('refund/:id')
  @Roles([user_role.ADMIN])
  refund(@Param('id') id: string) {
    return this.paymentService.refund(id);
  }

  private async resolveWritableCustomerId(
    customerId?: string,
    guestId?: string,
  ) {
    if (customerId) return customerId;
    if (!guestId) throw new ForbiddenError('Unable to resolve guest identity');

    const customer =
      await this.customerService.resolveOrCreateGuestCustomer(guestId);
    return customer.id;
  }
}
