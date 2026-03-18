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
import { User } from 'app/common/decorators/user.decorator';
import { CartService } from './cart.service';
import { AddCartItemDto, UpdateCartItemDto } from './dto/cart.dto';

@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  async getCart(@User() user: UserEntity) {
    return this.cartService.getCart(user?.id);
  }

  @Post('add')
  async addItem(@Body() dto: AddCartItemDto, @User() user: UserEntity) {
    return this.cartService.addItem(dto, user?.id);
  }

  @Patch('item/:id')
  async updateItem(
    @Param('id') itemId: string,
    @Body() dto: UpdateCartItemDto,
    @User() user: UserEntity,
  ) {
    return this.cartService.updateItem(itemId, dto, user?.id);
  }

  @Delete('item/:id')
  async removeItem(@Param('id') itemId: string, @User() user: UserEntity) {
    return this.cartService.removeItem(itemId, user?.id);
  }

  // @Public()
  // @Post('merge')
  // async mergeCart(@User() user: UserEntity, @GuestId() guestId: string) {
  //   return this.cartService.mergeCart(user.id, guestId);
  // }
}
