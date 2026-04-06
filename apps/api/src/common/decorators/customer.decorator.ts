import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * Decorator to get the current customer ID from the request.
 * Requires IdentityMiddleware to be active.
 */
export const CurrentCustomer = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.customer;
  },
);

export const CurrentCustomerId = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.customerId;
  },
);
