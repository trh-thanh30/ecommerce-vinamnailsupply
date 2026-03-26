import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { CommonService } from '../common/common.service';

@Injectable()
export class AddressService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly commonService: CommonService,
  ) {}

  /**
   * Create a new address for a user.
   * If is_default is true, all other addresses for this user will be set to is_default = false.
   */
  async create(
    userId: string,
    dto: CreateAddressDto,
    tx?: Prisma.TransactionClient,
  ) {
    const db = tx ?? this.prisma;

    if (dto.is_default) {
      await this.unsetOtherDefaultAddresses(userId, db);
    }

    return db.address.create({
      data: {
        ...dto,
        user_id: userId,
      },
    });
  }

  /**
   * Update an address.
   * If is_default is set to true, other addresses for this user will be unset as default.
   */
  async update(
    addressId: string,
    dto: UpdateAddressDto,
    tx?: Prisma.TransactionClient,
  ) {
    const db = tx ?? this.prisma;

    const address = await this.findById(addressId, db);

    if (dto.is_default && !address.is_default) {
      await this.unsetOtherDefaultAddresses(address.user_id, db);
    }

    return db.address.update({
      where: { id: addressId },
      data: dto,
    });
  }

  /**
   * Hard delete an address.
   * Hard delete is chosen because addresses are typically personal data that users
   * should be able to fully remove, and if they are linked to orders, the order
   * should already have a snapshot of the address at the time of purchase.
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
   * Get the default address for a user.
   */
  async getDefaultAddress(userId: string, tx?: Prisma.TransactionClient) {
    const db = tx ?? this.prisma;
    return db.address.findFirst({
      where: {
        user_id: userId,
        is_default: true,
      },
    });
  }

  /**
   * List all addresses for a specific user.
   */
  async listUserAddresses(userId: string, tx?: Prisma.TransactionClient) {
    const db = tx ?? this.prisma;
    return db.address.findMany({
      where: { user_id: userId },
      orderBy: { created_at: 'desc' },
    });
  }

  /**
   * Search for addresses using common geocoding service.
   */
  async searchAddress(query: string) {
    return this.commonService.searchAddress(query);
  }

  /**
   * Helper to unset is_default for all addresses of a user.
   */
  private async unsetOtherDefaultAddresses(
    userId: string,
    db: Prisma.TransactionClient | PrismaService,
  ) {
    await db.address.updateMany({
      where: {
        user_id: userId,
        is_default: true,
      },
      data: { is_default: false },
    });
  }
}
