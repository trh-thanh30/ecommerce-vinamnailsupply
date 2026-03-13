import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import type { User as UserEntity } from '@prisma/client';
import { Public } from 'app/common/decorators/public.decorator';
import { User } from 'app/common/decorators/user.decorator';
import { CartService } from './cart.service';
import { GuestId } from './decorators/guest-id.decorator';
import { AddCartItemDto, UpdateCartItemDto } from './dto/cart.dto';

@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Public()
  @Get()
  async getCart(@User() user: UserEntity | null, @GuestId() guestId: string) {
    return this.cartService.getCart(user?.id, guestId);
  }

  @Public()
  @Post('add')
  async addItem(
    @Body() dto: AddCartItemDto,
    @User() user: UserEntity | null,
    @GuestId() guestId: string,
  ) {
    return this.cartService.addItem(dto, user?.id, guestId);
  }

  @Public()
  @Patch('item/:id')
  async updateItem(
    @Param('id') itemId: string,
    @Body() dto: UpdateCartItemDto,
    @User() user: UserEntity | null,
    @GuestId() guestId: string,
  ) {
    return this.cartService.updateItem(itemId, dto, user?.id, guestId);
  }

  @Public()
  @Delete('item/:id')
  async removeItem(
    @Param('id') itemId: string,
    @User() user: UserEntity | null,
    @GuestId() guestId: string,
  ) {
    return this.cartService.removeItem(itemId, user?.id, guestId);
  }

  @Public()
  @Post('merge')
  async mergeCart(@User() user: UserEntity, @GuestId() guestId: string) {
    return this.cartService.mergeCart(user.id, guestId);
  }
}
