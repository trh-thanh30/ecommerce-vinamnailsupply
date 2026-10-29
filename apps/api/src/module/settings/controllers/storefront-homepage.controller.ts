import { Controller, Get } from '@nestjs/common';
import {
  customer_tier,
  type Customer,
  type User as UserEntity,
} from '@prisma/client';
import { CurrentCustomer } from 'app/common/decorators/customer.decorator';
import { OptionalAuth } from 'app/common/decorators/option-auth.decorator';
import { User } from 'app/common/decorators/user.decorator';
import type { ProductPricingUser } from 'app/module/product/use-cases/product-business-rules';
import { StorefrontSettingService } from '../services/storefront-setting.service';

@Controller('storefront')
export class StorefrontHomepageController {
  constructor(
    private readonly storefrontSettingService: StorefrontSettingService,
  ) {}

  @Get('homepage')
  @OptionalAuth()
  getHomepage(
    @User() user?: UserEntity,
    @CurrentCustomer() customer?: Pick<Customer, 'customer_tier'>,
  ) {
    const pricingUser: ProductPricingUser | null = user
      ? {
          role: user.role,
          customer_tier:
            customer?.customer_tier ??
            (user as UserEntity & { customer_tier?: customer_tier })
              .customer_tier,
        }
      : null;

    return this.storefrontSettingService.getHomepage(pricingUser);
  }
}
