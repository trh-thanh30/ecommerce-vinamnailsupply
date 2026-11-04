import { Inject, Injectable, NestMiddleware } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { Customer, User } from '@prisma/client';
import { cookieConfig } from 'app/config';
import { NextFunction, Request, Response } from 'express';
import { AuthTokenService } from 'module/auth/services/auth-token.service';
import { CustomerService } from 'module/customer/services/customer.service';
import { validate as isUuid, v4 as uuidv4 } from 'uuid';

@Injectable()
export class IdentityMiddleware implements NestMiddleware {
  constructor(
    @Inject(cookieConfig.KEY)
    private readonly configCookie: ConfigType<typeof cookieConfig>,
    private readonly customerService: CustomerService,
    private readonly tokenService: AuthTokenService,
  ) {}

  async use(req: Request, res: Response, next: NextFunction) {
    let guestId =
      typeof req.cookies?.guest_id === 'string'
        ? req.cookies.guest_id
        : undefined;
    let user = req.user;

    // 1. Manually resolve user from JWT if not already set (since middleware runs before guards)
    if (!user) {
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        try {
          const decoded = this.tokenService.verifyAccessToken(token);
          user = decoded.payload as unknown as User;
          req.user = user; // Set it for later use in guards/controllers
        } catch {
          // Invalid or expired token, treat as guest
        }
      }
    }

    // 2. Resolve or Create Guest ID if not present or invalid
    const isGuestIdValid = guestId && isUuid(guestId);
    if (!isGuestIdValid) {
      guestId = uuidv4();
      this.setGuestCookie(res, guestId);
    }
    req.guestId = guestId!;

    // 3. Resolve existing identity only. Guest customer rows are created lazily
    // by write flows such as cart mutations, wishlist mutations, and checkout.
    try {
      let customer: Customer | null | undefined;

      if (user?.id) {
        customer = await this.customerService.resolveOrCreateCustomer({
          userId: user.id,
          email: user.email,
          phone: user.phone ?? undefined,
          username: user.username,
        });
      } else {
        const guestCustomer = await this.customerService.findById(guestId!);

        // A guest cookie can outlive the moment its customer row is linked to
        // an account. Reusing that identifier without a valid access token
        // would make writes target an account while reads correctly return an
        // empty guest state. Rotate it to a fresh guest identity instead.
        if (guestCustomer?.user_id) {
          guestId = uuidv4();
          this.setGuestCookie(res, guestId);
          req.guestId = guestId;
        } else {
          customer = guestCustomer;
        }
      }

      if (customer) {
        req.customerId = customer.id;
        req.customer = customer;
      }
    } catch {
      // Fallback or ignore if it's a non-critical route
    }

    next();
  }

  private setGuestCookie(res: Response, guestId: string) {
    res.cookie('guest_id', guestId, {
      httpOnly: this.configCookie.httpOnly,
      secure: this.configCookie.secure,
      sameSite: this.configCookie.sameSite,
      maxAge: this.configCookie.maxAge,
      path: this.configCookie.path,
      domain: this.configCookie.domain,
      partitioned: this.configCookie.partitioned,
    });
  }
}
