import { Inject, Injectable, NestMiddleware } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { cookieConfig } from 'app/config';
import { NextFunction, Request, Response } from 'express';
import { nanoid } from 'nanoid';

@Injectable()
export class CartMiddleware implements NestMiddleware {
  constructor(
    @Inject(cookieConfig.KEY)
    private readonly configCookie: ConfigType<typeof cookieConfig>,
  ) {}

  use(req: Request, res: Response, next: NextFunction) {
    let guestId = req.cookies['guest_id'];

    if (!guestId) {
      guestId = nanoid();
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

    req.guestId = guestId;
    next();
  }
}
