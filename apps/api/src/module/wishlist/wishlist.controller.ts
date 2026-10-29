import { Body, Controller, Delete, Get, Post } from '@nestjs/common';
import { ApiSuccess } from 'app/common/decorators';
import { CurrentCustomerId } from 'app/common/decorators/customer.decorator';
import { ForbiddenError } from 'app/common/response';
import { CustomerService } from 'app/module/customer/services/customer.service';
import { Public } from 'app/common/decorators/public.decorator';
import { GuestId } from 'app/common/decorators/guest.decorator';
import { AddWishListDto } from 'app/module/wishlist/dto/add-wishlist.dto';
import { WishlistService } from './wishlist.service';

@Controller('wishlist')
export class WishlistController {
  constructor(
    private readonly wishlistService: WishlistService,
    private readonly customerService: CustomerService,
  ) {}

  @Public()
  @Post()
  @ApiSuccess('Add product to wishlist successfully')
  async addItem(
    @Body() dto: AddWishListDto,
    @CurrentCustomerId() customerId: string,
    @GuestId() guestId: string,
  ) {
    const resolvedCustomerId = await this.resolveWritableCustomerId(
      customerId,
      guestId,
    );
    const { wishItem, action } = await this.wishlistService.addItem(
      dto,
      resolvedCustomerId,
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
