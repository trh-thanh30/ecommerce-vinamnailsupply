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
import { CartService } from './cart.service';
import { AddCartItemDto, UpdateCartItemDto } from './dto/cart.dto';

@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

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
  ) {
    return this.cartService.addItem(dto, customerId);
  }

  @Public()
  @Patch('item/:id')
  async updateItem(
    @Param('id') itemId: string,
    @Body() dto: UpdateCartItemDto,
    @CurrentCustomerId() customerId: string,
  ) {
    return this.cartService.updateItem(itemId, dto, customerId);
  }

  @Public()
  @Delete('item/:id')
  async removeItem(
    @Param('id') itemId: string,
    @CurrentCustomerId() customerId: string,
  ) {
    return this.cartService.removeItem(itemId, customerId);
  }

  @Post('merge')
  async merge(
    @GuestId() guestId: string,
    @CurrentCustomerId() userCustomerId: string,
  ) {
    await this.cartService.mergeCart(guestId, userCustomerId);
    return { success: true };
  }
}
