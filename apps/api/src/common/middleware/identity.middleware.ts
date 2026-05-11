import { Inject, Injectable, NestMiddleware } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import * as Sentry from '@sentry/nestjs';
import { cookieConfig } from 'app/config';
import { NextFunction, Request, Response } from 'express';
import { AuthTokenService } from 'module/auth/service/auth-token.service';
import { CustomerService } from 'module/customer/customer.service';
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
    let guestId = req.cookies['guest_id'];
    let user = (req as any).user;

    // 1. Manually resolve user from JWT if not already set (since middleware runs before guards)
    if (!user) {
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        try {
          const decoded = this.tokenService.verifyAccessToken(token);
          user = decoded.payload;
          (req as any).user = user; // Set it for later use in guards/controllers
          this.setSentryUser(user);
        } catch {
          // Invalid or expired token, treat as guest
          Sentry.setUser(null);
        }
      } else {
        Sentry.setUser(null);
      }
    } else {
      this.setSentryUser(user);
    }

    // 2. Resolve or Create Guest ID if not present or invalid
    const isGuestIdValid = guestId && isUuid(guestId);
    if (!isGuestIdValid) {
      guestId = uuidv4();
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
    // 3. Resolve Customer record
    try {
      const customer = await this.customerService.resolveOrCreateCustomer({
        userId: user?.id,
        guestId: guestId,
        email: user?.email,
        phone: user?.phone,
        username: user?.username,
      });

      // 4. Attach identity to request
      req.guestId = guestId;
      req.customerId = customer.id;
      req.customer = customer;
    } catch {
      // Fallback or ignore if it's a non-critical route
    }

    next();
  }

  private setSentryUser(user: any) {
    if (!user?.id) {
      Sentry.setUser(null);
      return;
    }

    Sentry.setUser({
      id: String(user.id),
      email: user.email,
      username: user.username,
    });
  }
}
