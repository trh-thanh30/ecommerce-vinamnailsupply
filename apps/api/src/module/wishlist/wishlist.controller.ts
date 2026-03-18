import { Controller, Post, Body, Res, Inject } from '@nestjs/common';
import { type Response } from 'express';
import { WishlistService } from './wishlist.service';
import { GuestId } from 'app/common/decorators/guest.decorator';
import { User } from 'app/common/decorators/user.decorator';
import { type User as CurrentUser } from '@prisma/client';
import { AddWishListDto } from 'app/module/wishlist/dto/add-wishlist.dto';
import { ApiSuccess } from 'app/common/decorators';
import { cookieConfig } from 'app/config';
import { type ConfigType } from '@nestjs/config';
import { OptionalAuth } from 'app/common/decorators/option-auth.decorator';

@Controller('wishlist')
export class WishlistController {
  constructor(
    private readonly wishlistService: WishlistService,
    @Inject(cookieConfig.KEY)
    private readonly configCookie: ConfigType<typeof cookieConfig>,
  ) {}

  @Post()
  @OptionalAuth()
  @ApiSuccess('Add product to wishlist successfully')
  async create(
    @Body() createWishlistDto: AddWishListDto,
    @GuestId() guestId: string | null,
    @User() user: CurrentUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { guestId: newGuestId, wishItem } =
      await this.wishlistService.addItem(createWishlistDto, user?.id, guestId);
    if (newGuestId) {
      res.cookie('guest_id', newGuestId, {
        httpOnly: this.configCookie.httpOnly,
        sameSite: this.configCookie.sameSite,
        maxAge: this.configCookie.maxAge,
        path: this.configCookie.path,
        domain: this.configCookie.domain,
      });
    }
    return wishItem;
  }
}
