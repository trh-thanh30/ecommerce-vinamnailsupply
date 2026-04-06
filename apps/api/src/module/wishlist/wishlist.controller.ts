import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Post,
  Res,
} from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { type User as CurrentUser } from '@prisma/client';
import { ApiSuccess } from 'app/common/decorators';
import { GuestId } from 'app/common/decorators/guest.decorator';
import { OptionalAuth } from 'app/common/decorators/option-auth.decorator';
import { User } from 'app/common/decorators/user.decorator';
import { cookieConfig } from 'app/config';
import { AddWishListDto } from 'app/module/wishlist/dto/add-wishlist.dto';
import { type Response } from 'express';
import { WishlistService } from './wishlist.service';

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
    @User() user: CurrentUser | null,
    @Res({ passthrough: true }) res: Response,
  ) {
    const {
      guestId: newGuestId,
      wishItem,
      action,
    } = await this.wishlistService.addItem(
      createWishlistDto,
      user?.id ?? null,
      guestId,
    );

    if (newGuestId) {
      res.cookie('guest_id', newGuestId, {
        httpOnly: this.configCookie.httpOnly,
        secure: this.configCookie.secure,
        sameSite: this.configCookie.sameSite,
        maxAge: this.configCookie.maxAge,
        path: this.configCookie.path,
        domain: this.configCookie.domain,
        partitioned: this.configCookie.partitioned,
      });
    }

    return { action, wishItem };
  }

  @Get()
  @OptionalAuth()
  @ApiSuccess('Get wishlist successfully')
  async findAll(
    @GuestId() guestId: string | null,
    @User() user: CurrentUser | null,
  ) {
    return this.wishlistService.findAll(user?.id ?? null, guestId);
  }

  @Delete()
  @OptionalAuth()
  @ApiSuccess('Remove all wishlist successfully')
  async removeAll(
    @GuestId() guestId: string | null,
    @User() user: CurrentUser | null,
  ) {
    return this.wishlistService.removeAll(user?.id ?? null, guestId);
  }

  @Post('merge')
  // ✅ Fix: merge yêu cầu phải login — không dùng @OptionalAuth()
  @ApiSuccess('Merge guest wishlist successfully')
  async mergeGuestWishList(
    @GuestId() guestId: string | null,
    @User() user: CurrentUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (!guestId) return true; // Không có guest cookie → không cần merge

    await this.wishlistService.mergeGuestWishList(user.id, guestId);

    // ✅ Clear guest cookie sau khi merge
    res.clearCookie('guest_id', {
      httpOnly: this.configCookie.httpOnly,
      secure: this.configCookie.secure,
      sameSite: this.configCookie.sameSite,
      path: this.configCookie.path,
      domain: this.configCookie.domain,
      partitioned: this.configCookie.partitioned,
    });

    return true;
  }
}
