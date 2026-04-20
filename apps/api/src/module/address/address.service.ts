import { Injectable, NotFoundException } from '@nestjs/common';
import { Address, Prisma } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { CommonService } from '../common/common.service';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';

@Injectable()
export class AddressService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly commonService: CommonService,
  ) {}

  /**
   * Create a new address for a customer.
   * If is_default is true, all other addresses for this customer will be set to is_default = false.
   */
  async create(
    customerId: string,
    dto: CreateAddressDto,
    tx?: Prisma.TransactionClient,
  ) {
    const db = tx ?? this.prisma;

    if (dto.is_default) {
      await this.unsetOtherDefaultAddresses(customerId, db);
    }

    return db.address.create({
      data: {
        ...dto,
        customer_id: customerId,
      },
    });
  }

  /**
   * Update an address.
   * If is_default is set to true, other addresses for this customer will be unset as default.
   */
  async update(
    addressId: string,
    dto: UpdateAddressDto,
    tx?: Prisma.TransactionClient,
  ) {
    const db = tx ?? this.prisma;

    const address = await this.findById(addressId, db);

    if (dto.is_default && !address.is_default) {
      await this.unsetOtherDefaultAddresses(address.customer_id, db);
    }

    return db.address.update({
      where: { id: addressId },
      data: dto,
    });
  }

  /**
   * Hard delete an address.
   */
  async delete(addressId: string, tx?: Prisma.TransactionClient) {
    const db = tx ?? this.prisma;
    await this.findById(addressId, db);

    return db.address.delete({
      where: { id: addressId },
    });
  }

  /**
   * Find an address by its ID.
   */
  async findById(addressId: string, tx?: Prisma.TransactionClient) {
    const db = tx ?? this.prisma;
    const address = await db.address.findUnique({
      where: { id: addressId },
    });

    if (!address) {
      throw new NotFoundException(`Address with ID ${addressId} not found`);
    }

    return address;
  }

  /**
   * Get the default address for a customer.
   */
  async getDefaultAddress(customerId: string, tx?: Prisma.TransactionClient) {
    const db = tx ?? this.prisma;
    return db.address.findFirst({
      where: {
        customer_id: customerId,
        is_default: true,
      },
    });
  }

  /**
   * List all addresses for a specific customer.
   */
  async listCustomerAddresses(
    customerId: string,
    tx?: Prisma.TransactionClient,
  ): Promise<Address[]>;
  async listCustomerAddresses(
    customerId: string,
    query: {
      where?: Prisma.AddressWhereInput;
      skip?: number;
      take?: number;
      orderBy?:
        | Prisma.AddressOrderByWithRelationInput
        | Prisma.AddressOrderByWithRelationInput[];
    },
    tx?: Prisma.TransactionClient,
  ): Promise<{ data: Address[]; pagination: { total: number } }>;
  async listCustomerAddresses(
    customerId: string,
    queryOrTx?:
      | {
          where?: Prisma.AddressWhereInput;
          skip?: number;
          take?: number;
          orderBy?:
            | Prisma.AddressOrderByWithRelationInput
            | Prisma.AddressOrderByWithRelationInput[];
        }
      | Prisma.TransactionClient,
    tx?: Prisma.TransactionClient,
  ): Promise<Address[] | { data: Address[]; pagination: { total: number } }> {
    const isQuery =
      queryOrTx &&
      ('where' in queryOrTx ||
        'skip' in queryOrTx ||
        'take' in queryOrTx ||
        'orderBy' in queryOrTx);
    const query = isQuery ? queryOrTx : undefined;
    const db = (tx ?? (isQuery ? undefined : queryOrTx) ?? this.prisma) as
      | Prisma.TransactionClient
      | PrismaService;
    const where: Prisma.AddressWhereInput = {
      ...(query?.where ?? {}),
      customer_id: customerId,
    };
    const hasOrderBy = Array.isArray(query?.orderBy)
      ? query.orderBy.length > 0
      : Boolean(query?.orderBy);
    const requestedOrderBy = Array.isArray(query?.orderBy)
      ? query.orderBy
      : query?.orderBy
        ? [query.orderBy]
        : [];
    const orderBy = hasOrderBy
      ? [{ is_default: 'desc' as const }, ...requestedOrderBy]
      : [{ is_default: 'desc' as const }, { created_at: 'desc' as const }];

    if (!query) {
      return db.address.findMany({
        where,
        orderBy,
      });
    }

    const [data, total] = await Promise.all([
      db.address.findMany({
        where,
        skip: query?.skip,
        take: query?.take,
        orderBy,
      }),
      db.address.count({ where }),
    ]);

    return {
      data,
      pagination: { total },
    };
  }

  /**
   * Search for addresses using common geocoding service.
   */
  async searchAddress(query: string) {
    return this.commonService.searchAddress(query);
  }

  /**
   * Helper to unset is_default for all addresses of a customer.
   */
  private async unsetOtherDefaultAddresses(
    customerId: string,
    db: Prisma.TransactionClient | PrismaService,
  ) {
    await db.address.updateMany({
      where: {
        customer_id: customerId,
        is_default: true,
      },
      data: { is_default: false },
    });
  }
}
