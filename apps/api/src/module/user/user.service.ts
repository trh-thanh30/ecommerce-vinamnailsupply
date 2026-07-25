import { Injectable, NotFoundException } from '@nestjs/common';
import { asset_type, Prisma, User } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { AssetsService } from 'app/module/assets/assets.service';
import { BcryptService } from 'common/helpers/bcrypt.util';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

/**
 * Service for handling user-related operations
 */
@Injectable()
export class UsersService {
  /**
   * Initialize service with PrismaService and BcryptService
   */
  constructor(
    private readonly prismaService: PrismaService,
    private readonly bcryptService: BcryptService,
    private readonly assetsService: AssetsService,
  ) {}

  /**
   * Find user by email
   * @param email - User's email
   * @returns User or null if not found
   */
  async findByEmail(email: string): Promise<User | null> {
    return this.prismaService.user.findUnique({
      where: { email },
    });
  }

  /**
   * Find user by username
   * @param username - User's username
   * @returns User or null if not found
   */
  async findByUsername(username: string): Promise<User | null> {
    return this.prismaService.user.findUnique({
      where: { username },
    });
  }

  async findByPhone(phone: string): Promise<User | null> {
    return this.prismaService.user.findUnique({
      where: { phone },
    });
  }

  /**
   * Find user by email or username
   * @param identifier - Email or username
   * @returns User or null if not found
   */
  async findByEmailOrUsername(identifier: string): Promise<User | null> {
    return this.prismaService.user.findFirst({
      where: {
        OR: [{ email: identifier }, { username: identifier }],
      },
    });
  }

  /**
   * Find user by ID
   * @param id - User's ID
   * @returns User or null if not found
   */
  async findById(id: string): Promise<UserWithCustomerTier | null> {
    return this.prismaService.user.findUnique({
      where: { id },
      include: {
        customer: {
          select: {
            customer_tier: true,
          },
        },
      },
    });
  }

  async findAuthProfileById(id: string) {
    return this.prismaService.user.findUnique({
      where: { id },
      include: {
        customer: {
          select: {
            customer_tier: true,
            loyalty_points_balance: true,
          },
        },
      },
    });
  }

  /**
   * Create a new user
   * @param dto - User creation data
   * @returns Created user
   */
  async create(dto: CreateUserDto): Promise<User> {
    const hashedPassword = await this.bcryptService.hashPassword(dto.password);
    return this.prismaService.user.create({
      data: {
        ...dto,
        password: hashedPassword,
      },
    });
  }

  /**
   * Update user information
   * @param id - User's ID
   * @param dto - Update data
   * @returns Updated user
   */
  async update(id: string, dto: UpdateUserDto): Promise<User> {
    if (dto.password) {
      dto.password = await this.bcryptService.hashPassword(dto.password);
    }
    return this.prismaService.user.update({
      where: { id },
      data: dto,
    });
  }

  /**
   * Get all users
   * @returns List of users
   */
  async findAll(): Promise<User[]> {
    return this.prismaService.user.findMany();
  }

  /**
   * Delete user by ID
   * @param id - User's ID
   * @returns Deleted user
   */
  async delete(id: string): Promise<User> {
    const user = await this.prismaService.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException(`User with ID "${id}" not found`);
    }

    const deletedUser = await this.prismaService.user.delete({
      where: { id },
    });

    if (user.avatar_url) {
      await this.assetsService.deleteAssetByUrl(user.avatar_url, {
        types: [asset_type.IMAGE, asset_type.THUMBNAIL],
      });
    }

    return deletedUser;
  }
}
export type UserWithCustomerTier = Prisma.UserGetPayload<{
  include: {
    customer: {
      select: {
        customer_tier: true;
      };
    };
  };
}>;
