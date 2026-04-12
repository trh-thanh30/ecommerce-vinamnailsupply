import { Body, Controller, Delete, Get, Post } from '@nestjs/common';
import { ApiSuccess } from 'app/common/decorators';
import { CurrentCustomerId } from 'app/common/decorators/customer.decorator';
import { Public } from 'app/common/decorators/public.decorator';
import { GuestId } from 'app/common/decorators/guest.decorator';
import { AddWishListDto } from 'app/module/wishlist/dto/add-wishlist.dto';
import { WishlistService } from './wishlist.service';

@Controller('wishlist')
export class WishlistController {
  constructor(private readonly wishlistService: WishlistService) {}

  @Public()
  @Post()
  @ApiSuccess('Add product to wishlist successfully')
  async addItem(
    @Body() dto: AddWishListDto,
    @CurrentCustomerId() customerId: string,
  ) {
    const { wishItem, action } = await this.wishlistService.addItem(
      dto,
      customerId,
    );

    return { action, wishItem };
  }

  @Public()
  @Get()
  @ApiSuccess('Get wishlist successfully')
  async findAll(@CurrentCustomerId() customerId: string) {
    return this.wishlistService.findAll(customerId);
  }

  @Public()
  @Delete()
  @ApiSuccess('Remove all wishlist successfully')
  async removeAll(@CurrentCustomerId() customerId: string) {
    return this.wishlistService.removeAll(customerId);
  }

  @Post('merge')
  @ApiSuccess('Merge wishlist successfully')
  async merge(
    @GuestId() guestId: string,
    @CurrentCustomerId() userCustomerId: string,
  ) {
    await this.wishlistService.mergeWishlist(guestId, userCustomerId);
    return { success: true };
  }
}
