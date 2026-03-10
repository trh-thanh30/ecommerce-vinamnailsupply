import {
  MiddlewareConsumer,
  Module,
  NestModule,
  RequestMethod,
} from '@nestjs/common';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';
import { CartMiddleware } from './middleware/cart.middleware';

@Module({
  imports: [PrismaModule],
  controllers: [CartController],
  providers: [CartService],
  exports: [CartService],
})
export class CartModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(CartMiddleware)
      .forRoutes({ path: 'cart*', method: RequestMethod.ALL });
  }
}
