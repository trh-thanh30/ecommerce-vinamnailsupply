import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentCustomerId } from 'app/common/decorators/customer.decorator';
import { GuestId } from 'app/common/decorators/guest.decorator';
import { Public } from 'app/common/decorators/public.decorator';
import { ForbiddenError } from 'app/common/response';
import { CustomerService } from 'app/module/customer/services/customer.service';
import { CartService } from './cart.service';
import { AddCartItemDto, UpdateCartItemDto } from './dto/cart.dto';

@Controller('cart')
export class CartController {
  constructor(
    private readonly cartService: CartService,
    private readonly customerService: CustomerService,
  ) {}

  @Public()
  @Get()
  async getCart(@CurrentCustomerId() customerId: string) {
    return this.cartService.getCart(customerId);
  }

  @Public()
  @Post('add')
  async addItem(
    @Body() dto: AddCartItemDto,
    @CurrentCustomerId() customerId: string,
    @GuestId() guestId: string,
  ) {
    const resolvedCustomerId = await this.resolveWritableCustomerId(
      customerId,
      guestId,
    );
    return this.cartService.addItem(dto, resolvedCustomerId);
  }

  @Public()
  @Patch('item/:id')
  async updateItem(
    @Param('id') itemId: string,
    @Body() dto: UpdateCartItemDto,
    @CurrentCustomerId() customerId: string,
    @GuestId() guestId: string,
  ) {
    const resolvedCustomerId = await this.resolveWritableCustomerId(
      customerId,
      guestId,
    );
    return this.cartService.updateItem(itemId, dto, resolvedCustomerId);
  }

  @Public()
  @Delete('item/:id')
  async removeItem(
    @Param('id') itemId: string,
    @CurrentCustomerId() customerId: string,
    @GuestId() guestId: string,
  ) {
    const resolvedCustomerId = await this.resolveWritableCustomerId(
      customerId,
      guestId,
    );
    return this.cartService.removeItem(itemId, resolvedCustomerId);
  }

  @Post('merge')
  async merge(
    @GuestId() guestId: string,
    @CurrentCustomerId() userCustomerId: string,
  ) {
    await this.cartService.mergeCart(guestId, userCustomerId);
    return { success: true };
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
