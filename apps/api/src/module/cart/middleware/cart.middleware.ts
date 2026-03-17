import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { nanoid } from 'nanoid';

@Injectable()
export class CartMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    let guestId = req.cookies['guestId'];

    if (!guestId) {
      guestId = nanoid();
      res.cookie('guestId', guestId, {
        httpOnly: true,
        maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
        path: '/',
      });
    }

    req.guestId = guestId;
    next();
  }
}
