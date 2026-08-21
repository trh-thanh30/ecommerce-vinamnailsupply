import { Injectable, Logger, Optional } from '@nestjs/common';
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
import { InvoiceNumberAllocatorService } from '../services/invoice-number-allocator.service';
import { AdminOrderCalculationService } from '../services/admin-order-calculation.service';
import { OrderNotificationService } from '../services/order-notification.service';
import { isInvoiceNumberUniqueViolation } from '../utils/invoice-number.utils';
import { OrderAdminRepository } from '../repository/order-admin.repository';
import { CreateAdminOrderPaymentLinkUseCase } from './create-admin-order-payment-link.use-case';
import { GenerateOrderCodeUseCase } from './gen-code.usecase';
import { arePaymentsFullyPaid } from './invoice-issuance.policy';
import {
  hasMatchingOrderCodePrefix,
  resolveAdminOrderCodePrefix,
  resolveOrderCodePrefix,
} from '../utils/order-code-prefix';

@Injectable()
export class CreateAdminOrderUseCase {
  private readonly logger = new Logger(CreateAdminOrderUseCase.name);
  private readonly adminOrderCalculationService: AdminOrderCalculationService;

  constructor(
    private readonly orderAdminRepository: OrderAdminRepository,
    private readonly generateOrderCodeUseCase: GenerateOrderCodeUseCase,
    private readonly orderNotificationService: OrderNotificationService,
    private readonly createAdminOrderPaymentLinkUseCase: CreateAdminOrderPaymentLinkUseCase,
    private readonly invoiceNumberAllocator: InvoiceNumberAllocatorService,
    @Optional()
    adminOrderCalculationService?: AdminOrderCalculationService,
  ) {
    this.adminOrderCalculationService =
      adminOrderCalculationService ??
      new AdminOrderCalculationService(orderAdminRepository);
  }

  async execute(dto: CreateAdminOrderDto, actor: User) {
    dto.fulfillment_method ??= fulfillment_method.SHIPPING;

    const invoiceNumber = dto.invoice_number?.trim().toUpperCase() || null;

    let createdOrder: { id: string; orderCode: string };

    try {
      createdOrder = await this.orderAdminRepository.transaction(async (tx) => {
        const existingInvoice = invoiceNumber
          ? await this.orderAdminRepository.findByInvoiceNumber(
              invoiceNumber,
              tx,
            )
          : null;

        if (existingInvoice) {
          throw new ConflictError('Invoice number already exists');
        }

        const calculation = await this.adminOrderCalculationService.calculate(
          dto,
          tx,
        );
        const addressId = await this.resolveAddressId(dto, tx);
        const paymentRecords = this.buildPaymentRecords(
          dto,
          calculation.totalAmount,
        );

        const orderCodePrefix = resolveAdminOrderCodePrefix({
          fulfillmentMethod: dto.fulfillment_method,
          paymentType: dto.payment?.type ?? dto.payment_method,
        });
        const orderCode = await this.generateOrderCodeUseCase.generateOrderCode(
          orderCodePrefix,
          tx,
        );

        if (invoiceNumber) {
          if (!hasMatchingOrderCodePrefix(invoiceNumber, orderCode)) {
            throw new BadRequestError(
              `Invoice number must start with ${resolveOrderCodePrefix(orderCode)} to match order ${orderCode}`,
            );
          }

          await this.invoiceNumberAllocator.syncSequenceWithInvoiceNumberWithTransaction(
            invoiceNumber,
            orderCode,
            tx,
          );
        }

        const order = await this.orderAdminRepository.createOrder(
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
            subtotal: new Prisma.Decimal(calculation.subtotal),
            discount_amount: new Prisma.Decimal(calculation.discountAmount),
            shipping_fee: new Prisma.Decimal(calculation.shippingFee),
            vat_enabled: calculation.vatEnabled,
            vat_rate: new Prisma.Decimal(calculation.vatRate),
            vat_label: 'VAT',
            vat_amount: new Prisma.Decimal(calculation.vatAmount),
            tax_mode: tax_mode.INCLUDED,
            total_amount: new Prisma.Decimal(calculation.totalAmount),
            note: dto.note?.trim() || null,
            out_of_stock_action: out_of_stock_action.CONTACT_CUSTOMER,
            payments: {
              create: paymentRecords,
            },
            items: {
              create: calculation.items.map((item, position) => ({
                product_id: item.productId,
                variant_id: item.variantId,
                combo_id: null,
                name: item.name,
                sku: item.sku,
                attributes: item.attributes,
                image_url: item.imageUrl,
                unit_price: new Prisma.Decimal(item.unitPrice),
                quantity: item.quantity,
                total_price: new Prisma.Decimal(item.totalPrice),
                line_note: item.lineNote,
                position,
                tax_category_id: item.taxCategoryId,
                tax_category_code: item.taxCategoryCode,
                tax_category_name: item.taxCategoryName,
                tax_rate: new Prisma.Decimal(item.taxRate),
                tax_amount: new Prisma.Decimal(item.taxAmount),
                tax_label: item.taxLabel,
              })),
            },
          },
          tx,
        );

        if (invoiceNumber) {
          await this.orderAdminRepository.createInvoiceNumberChange(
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

        return { id: order.id, orderCode };
      });
    } catch (error) {
      if (isInvoiceNumberUniqueViolation(error)) {
        throw new ConflictError('Invoice number already exists');
      }

      throw error;
    }

    const { id: createdOrderId, orderCode } = createdOrder;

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

    return this.orderAdminRepository.findDetailsByCode(orderCode);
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
      const address = await this.orderAdminRepository.findCustomerAddress(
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

    const address = await this.orderAdminRepository.createAddress(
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
}
