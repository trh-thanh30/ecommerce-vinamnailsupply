import { Injectable, Logger } from '@nestjs/common';
import {
  fulfillment_method,
  order_source,
  order_status,
  out_of_stock_action,
  payment_method,
  payment_status,
  Prisma,
  tax_mode,
  type User,
} from '@prisma/client';
import { calculateIncludedVat } from '@repo/shared/core';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from 'app/common/response';
import { randomUUID } from 'node:crypto';
import {
  AdminOrderPaymentType,
  CreateAdminOrderDto,
} from '../dto/create-admin-order.dto';
import { isInvoiceNumberUniqueViolation } from '../invoice-number.utils';
import { InvoiceNumberAllocatorService } from '../invoice-number-allocator.service';
import { OrderNotificationService } from '../order-notification.service';
import { OrderRepository } from '../repository/order.repository';
import { CreateAdminOrderPaymentLinkUseCase } from './create-admin-order-payment-link.use-case';
import { GenerateOrderCodeUseCase } from './gen-code.usecase';
import { arePaymentsFullyPaid } from './invoice-issuance.policy';

type AdminOrderProduct = Awaited<
  ReturnType<OrderRepository['findAdminOrderProducts']>
>[number];

@Injectable()
export class CreateAdminOrderUseCase {
  private readonly logger = new Logger(CreateAdminOrderUseCase.name);

  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly generateOrderCodeUseCase: GenerateOrderCodeUseCase,
    private readonly orderNotificationService: OrderNotificationService,
    private readonly createAdminOrderPaymentLinkUseCase: CreateAdminOrderPaymentLinkUseCase,
    private readonly invoiceNumberAllocator: InvoiceNumberAllocatorService,
  ) {}

  async execute(dto: CreateAdminOrderDto, actor: User) {
    dto.fulfillment_method ??= fulfillment_method.SHIPPING;

    if (!dto.items.length) {
      throw new BadRequestError('At least one product is required');
    }

    this.validateFulfillment(dto);

    const orderCode = await this.generateOrderCodeUseCase.generateOrderCode();
    const invoiceNumber = dto.invoice_number?.trim().toUpperCase() || null;

    let createdOrderId: string;

    try {
      createdOrderId = await this.orderRepository.transaction(async (tx) => {
        const existingInvoice = invoiceNumber
          ? await this.orderRepository.findByInvoiceNumber(invoiceNumber, tx)
          : null;

        if (existingInvoice) {
          throw new ConflictError('Invoice number already exists');
        }

        if (dto.customer_id) {
          const customer = await this.orderRepository.findCustomerForAdminOrder(
            dto.customer_id,
            tx,
          );

          if (!customer) {
            throw new NotFoundError('Customer not found');
          }
        }

        const addressId = await this.resolveAddressId(dto, tx);
        const products = await this.orderRepository.findAdminOrderProducts(
          dto.items,
          tx,
        );
        const productById = new Map(
          products.map((product) => [product.id, product]),
        );
        const subtotal = this.roundMoney(
          dto.items.reduce(
            (sum, item) => sum + Number(item.unit_price || 0) * item.quantity,
            0,
          ),
        );
        const discountAmount = this.roundMoney(dto.discount_amount || 0);
        const shippingFee =
          dto.fulfillment_method === fulfillment_method.PICKUP
            ? 0
            : this.roundMoney(dto.shipping_fee || 0);
        const itemSnapshots = dto.items.map((item) => {
          const product = productById.get(item.product_id);

          if (!product) {
            throw new NotFoundError('Product not found');
          }

          const variant = item.variant_id
            ? product.variants.find(
                (candidate) => candidate.id === item.variant_id,
              )
            : null;

          if (item.variant_id && !variant) {
            throw new NotFoundError('Product variant not found');
          }

          return this.buildItemSnapshot(
            item,
            product,
            variant,
            subtotal,
            discountAmount,
          );
        });
        const positiveRates = [
          ...new Set(
            itemSnapshots
              .map((item) => item.taxRate)
              .filter((taxRate) => taxRate > 0),
          ),
        ];
        const itemRates = new Set(itemSnapshots.map((item) => item.taxRate));
        const hasSingleTaxableRate =
          itemRates.size === 1 && positiveRates.length === 1;
        const totalAmount = Math.max(
          0,
          this.roundMoney(subtotal - discountAmount + shippingFee),
        );
        const vatRate = hasSingleTaxableRate ? positiveRates[0] : 0;
        const vatAmount = hasSingleTaxableRate
          ? this.roundMoney(calculateIncludedVat(totalAmount, vatRate))
          : this.roundMoney(
              itemSnapshots.reduce((sum, item) => sum + item.taxAmount, 0),
            );
        const paymentRecords = this.buildPaymentRecords(dto, totalAmount);

        if (invoiceNumber) {
          await this.invoiceNumberAllocator.syncSequenceWithInvoiceNumberWithTransaction(
            invoiceNumber,
            tx,
          );
        }

        const order = await this.orderRepository.create(
          {
            order_code: orderCode,
            invoice_number: invoiceNumber,
            invoice_issued_at: invoiceNumber ? new Date() : null,
            seller_name: dto.seller_name?.trim() || null,
            seller_phone: dto.seller_phone?.trim() || null,
            ...(dto.created_at ? { created_at: dto.created_at } : {}),
            customer_id: dto.customer_id ?? null,
            address_id: addressId,
            coupon_id: null,
            status: order_status.PENDING,
            source: order_source.ADMIN,
            fulfillment_method: dto.fulfillment_method,
            created_by_id: actor.id,
            receiver_name: dto.receiver_name?.trim() || null,
            email: dto.email?.trim() || null,
            receiver_phone: dto.receiver_phone?.trim() || null,
            shipping_address: dto.shipping_address?.trim() || null,
            zip_code: dto.zip_code?.trim() || null,
            subtotal: new Prisma.Decimal(subtotal),
            discount_amount: new Prisma.Decimal(discountAmount),
            shipping_fee: new Prisma.Decimal(shippingFee),
            vat_enabled: vatAmount > 0,
            vat_rate: new Prisma.Decimal(vatRate),
            vat_label: 'VAT',
            vat_amount: new Prisma.Decimal(vatAmount),
            tax_mode: tax_mode.INCLUDED,
            total_amount: new Prisma.Decimal(totalAmount),
            note: dto.note?.trim() || null,
            out_of_stock_action: out_of_stock_action.CONTACT_CUSTOMER,
            payments: {
              create: paymentRecords,
            },
            items: {
              create: itemSnapshots.map((item) => item.data),
            },
          },
          tx,
        );

        if (invoiceNumber) {
          await this.orderRepository.createInvoiceNumberChange(
            {
              order_id: order.id,
              previous_number: null,
              new_number: invoiceNumber,
              reason:
                'Invoice number manually issued during admin order creation',
              changed_by_id: actor.id,
            },
            tx,
          );
        }

        if (arePaymentsFullyPaid(paymentRecords)) {
          await this.invoiceNumberAllocator.issueForOrderWithTransaction(
            order.id,
            tx,
          );
        }

        return order.id;
      });
    } catch (error) {
      if (isInvoiceNumberUniqueViolation(error)) {
        throw new ConflictError('Invoice number already exists');
      }

      throw error;
    }

    if (invoiceNumber) {
      this.logger.log({
        event: 'invoice.issued_manually',
        orderId: createdOrderId,
        orderCode,
        invoiceNumber,
        actorId: actor.id,
        source: 'admin_order_creation',
      });
    }

    let stripePaymentLinkUrl: string | null = null;

    if (dto.payment?.type === AdminOrderPaymentType.STRIPE) {
      try {
        const paymentLink =
          await this.createAdminOrderPaymentLinkUseCase.execute(orderCode);

        stripePaymentLinkUrl = paymentLink.payment_link_url ?? null;
      } catch (error) {
        this.logger.warn(
          `Admin order Stripe payment link failed for ${createdOrderId}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    try {
      await this.orderNotificationService.sendAdminCreatedOrderConfirmation(
        createdOrderId,
        ...(stripePaymentLinkUrl ? [{ stripePaymentLinkUrl }] : []),
      );
    } catch (error) {
      this.logger.warn(
        `Admin order confirmation email failed for ${createdOrderId}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    return this.orderRepository.findAdminByCode(orderCode);
  }

  private buildPaymentRecords(
    dto: CreateAdminOrderDto,
    totalAmount: number,
  ): Prisma.PaymentUncheckedCreateWithoutOrderInput[] {
    if (!dto.payment) {
      return [
        {
          status: payment_status.PENDING,
          payment_method: dto.payment_method ?? payment_method.CASH_ON_DELIVERY,
          amount: new Prisma.Decimal(totalAmount),
        },
      ];
    }

    const groupRef = randomUUID();

    if (dto.payment.type === AdminOrderPaymentType.MIXED) {
      const allocations = (dto.payment.allocations ?? []).filter(
        (allocation) => this.toPence(allocation.amount) > 0,
      );
      const uniqueMethods = new Set(
        allocations.map((allocation) => allocation.method),
      );
      const allocatedPence = allocations.reduce(
        (sum, allocation) => sum + this.toPence(allocation.amount),
        0,
      );

      if (allocations.length < 2) {
        throw new BadRequestError(
          'Mixed payment requires at least two payment methods',
        );
      }

      if (uniqueMethods.size !== allocations.length) {
        throw new BadRequestError(
          'Mixed payment methods must not be duplicated',
        );
      }

      if (allocatedPence !== this.toPence(totalAmount)) {
        throw new BadRequestError(
          'Mixed payment allocations must equal the order total',
        );
      }

      const paidAt = new Date();
      return allocations.map((allocation) => ({
        status: payment_status.PAID,
        payment_method: allocation.method,
        amount: new Prisma.Decimal(
          this.fromPence(this.toPence(allocation.amount)),
        ),
        paid_at: paidAt,
        group_ref: groupRef,
      }));
    }

    if (dto.payment.allocations?.length) {
      throw new BadRequestError(
        'Payment allocations are only supported for mixed payments',
      );
    }

    const method = dto.payment.type as payment_method;
    const isDeferred =
      method === payment_method.CASH_ON_DELIVERY ||
      method === payment_method.STRIPE;

    return [
      {
        status: isDeferred ? payment_status.PENDING : payment_status.PAID,
        payment_method: method,
        amount: new Prisma.Decimal(totalAmount),
        paid_at: isDeferred ? null : new Date(),
        group_ref: groupRef,
      },
    ];
  }

  private toPence(value: number) {
    return Math.round(Number(value || 0) * 100);
  }

  private fromPence(value: number) {
    return value / 100;
  }

  private async resolveAddressId(
    dto: CreateAdminOrderDto,
    tx: Prisma.TransactionClient,
  ) {
    if (!dto.customer_id) {
      if (dto.fulfillment_method === fulfillment_method.PICKUP) {
        return null;
      }
      throw new BadRequestError('Customer is required for shipping orders');
    }

    if (dto.address_id) {
      const address = await this.orderRepository.findCustomerAddress(
        dto.customer_id,
        dto.address_id,
        tx,
      );

      if (!address) {
        throw new NotFoundError('Address not found');
      }

      return address.id;
    }

    if (
      dto.fulfillment_method === fulfillment_method.PICKUP &&
      !dto.shipping_address?.trim() &&
      !dto.address_line1?.trim() &&
      !dto.city?.trim() &&
      !dto.postal_code?.trim()
    ) {
      return null;
    }

    if (!dto.save_address) {
      return null;
    }

    const receiverName = dto.receiver_name?.trim() || '';
    const nameParts = receiverName.split(/\s+/).filter(Boolean);
    const firstName = nameParts[0] || receiverName;
    const lastName = nameParts.slice(1).join(' ') || firstName;

    const address = await this.orderRepository.createAddress(
      {
        customer_id: dto.customer_id,
        email: dto.email?.trim() || null,
        receiver_name: receiverName,
        first_name: firstName,
        last_name: lastName,
        phone: dto.receiver_phone?.trim() || '',
        address_line1: dto.address_line1!.trim(),
        address_line2: dto.address_line2?.trim() || null,
        city: dto.city!.trim(),
        state: dto.state?.trim() || null,
        postal_code: dto.postal_code!.trim(),
        country: dto.country!.trim(),
        note: dto.shipping_address!.trim(),
        is_default: false,
      },
      tx,
    );

    return address.id;
  }

  private validateFulfillment(dto: CreateAdminOrderDto) {
    if (dto.fulfillment_method === fulfillment_method.PICKUP) {
      const paymentType =
        dto.payment?.type ??
        dto.payment_method ??
        payment_method.CASH_ON_DELIVERY;
      if (paymentType === AdminOrderPaymentType.CASH_ON_DELIVERY) {
        throw new BadRequestError(
          'Cash on delivery is not available for in-store pickup orders',
        );
      }

      const hasPickupAddressInput = Boolean(
        dto.shipping_address?.trim() ||
        dto.address_line1?.trim() ||
        dto.city?.trim() ||
        dto.postal_code?.trim(),
      );
      if (dto.save_address && !dto.address_id && hasPickupAddressInput) {
        const requiredAddressFields: Array<[unknown, string]> = [
          [dto.address_line1, 'Address line 1'],
          [dto.city, 'City'],
          [dto.country, 'Country'],
          [dto.postal_code, 'Postal code'],
        ];
        const missing = requiredAddressFields
          .filter(([value]) => !String(value || '').trim())
          .map(([, label]) => label);

        if (missing.length) {
          throw new BadRequestError(
            `Pickup address is optional, but a saved address requires: ${missing.join(', ')}`,
          );
        }
      }
      return;
    }

    const requiredFields: Array<[unknown, string]> = [
      [dto.customer_id, 'Customer'],
      [dto.receiver_name, 'Receiver name'],
      [dto.shipping_address, 'Shipping address'],
      [dto.zip_code, 'Postcode'],
      [dto.address_line1, 'Address line 1'],
      [dto.city, 'City'],
      [dto.country, 'Country'],
      [dto.postal_code, 'Postal code'],
    ];
    const missing = requiredFields
      .filter(([value]) => typeof value !== 'string' || !value.trim())
      .map(([, label]) => label);

    if (missing.length) {
      throw new BadRequestError(
        `Shipping orders require: ${missing.join(', ')}`,
      );
    }
  }

  private buildItemSnapshot(
    item: CreateAdminOrderDto['items'][number],
    product: AdminOrderProduct,
    variant: AdminOrderProduct['variants'][number] | null | undefined,
    subtotal: number,
    discountAmount: number,
  ) {
    const lineTotal = this.roundMoney(item.unit_price * item.quantity);
    const discountShare =
      subtotal > 0 ? (lineTotal / subtotal) * discountAmount : 0;
    const taxableGrossAmount = Math.max(0, lineTotal - discountShare);
    const taxRate = Number(product.tax_category?.rate ?? 0);
    const taxAmount = this.roundMoney(
      calculateIncludedVat(taxableGrossAmount, taxRate),
    );

    return {
      taxRate,
      taxAmount,
      data: {
        product_id: product.id,
        variant_id: variant?.id ?? null,
        combo_id: null,
        name: variant ? `${product.name} - ${variant.name}` : product.name,
        sku: variant?.sku ?? product.sku ?? null,
        attributes: variant?.attributes ?? {},
        image_url: variant?.image_url ?? product.images?.[0] ?? null,
        unit_price: new Prisma.Decimal(item.unit_price),
        quantity: item.quantity,
        total_price: new Prisma.Decimal(lineTotal),
        tax_category_id: product.tax_category_id ?? null,
        tax_category_code: product.tax_category?.code ?? null,
        tax_category_name: product.tax_category?.name ?? null,
        tax_rate: new Prisma.Decimal(taxRate),
        tax_amount: new Prisma.Decimal(taxAmount),
        tax_label: 'VAT',
      },
    };
  }

  private roundMoney(value: number) {
    return Math.round(value * 100) / 100;
  }
}
