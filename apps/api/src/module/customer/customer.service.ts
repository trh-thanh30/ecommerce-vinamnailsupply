import { Injectable } from '@nestjs/common';
import { Customer, User, user_role } from '@prisma/client';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from 'app/common/response';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';

@Injectable()
export class CustomerService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Resolve or create a customer based on userId or guestId.
   * If userId is provided, it links the user to a customer.
   * If only guestId is provided, it uses the guestId as the customerId.
   */
  async resolveOrCreateCustomer(options: {
    userId?: string;
    guestId?: string;
    email?: string;
    phone?: string;
    username?: string;
  }): Promise<Customer> {
    const { userId, guestId, email, phone, username } = options;

    if (userId) {
      // 1. Check if user already linked to a customer
      let customer = await this.prisma.customer.findFirst({
        where: { user_id: userId },
      });

      if (customer) return customer;

      // 2. If not linked, check if a guest customer exists that matches this user's email/phone
      if (email || phone) {
        customer = await this.prisma.customer.findFirst({
          where: {
            OR: [...(email ? [{ email }] : []), ...(phone ? [{ phone }] : [])],
            user_id: null,
          },
        });

        if (customer) {
          // Link existing guest customer to user
          return this.prisma.customer.update({
            where: { id: customer.id },
            data: { user_id: userId },
          });
        }
      }

      // 3. Fallback: Create new customer for this user
      return this.prisma.customer.create({
        data: {
          user_id: userId,
          email: email || '',
          phone: phone || '',
          username: username || 'User',
        },
      });
    }

    if (guestId) {
      // Find or create customer by guestId (UUID)
      let customer = await this.prisma.customer.findUnique({
        where: { id: guestId },
      });

      if (!customer) {
        customer = await this.prisma.customer.create({
          data: {
            id: guestId,
            email: '',
            phone: '',
            username: 'Guest',
          },
        });
      }

      return customer;
    }

    throw new ForbiddenError('Unable to resolve identity');
  }

  async create(dto: CreateCustomerDto) {
    return await this.prisma.$transaction(async (tx) => {
      const existUser = await tx.user.findFirst({
        where: {
          email: dto.email,
          username: dto.username,
        },
      });

      if (existUser) {
        throw new ConflictError('Email or username already exists');
      }
      const user = await tx.user.create({
        data: {
          email: dto.email,
          username: dto.username,
          password: dto.password,
          avatar_url: dto.avatar_url,
          phone: dto.phone,
          full_name: dto.full_name,
          role: user_role.USER,
        },
      });
      return await tx.customer.create({
        data: {
          user_id: user.id,
          email: dto.email,
          username: dto.username,
          phone: dto.phone,
        },
      });
    });
  }

  async findAll(currentUser: User) {
    if (currentUser.role === user_role.ADMIN) {
      return this.prisma.customer.findMany({
        include: { user: true },
      });
    }

    return this.prisma.customer.findMany({
      where: { user_id: currentUser.id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            username: true,
            phone: true,
            full_name: true,
            avatar_url: true,
          },
        },
        orders: true,
        addresses: true,
        reviews: true,
      },
    });
  }

  async findOne(id: string, currentUser: User) {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            username: true,
            phone: true,
            full_name: true,
            avatar_url: true,
          },
        },
        orders: true,
        addresses: true,
        reviews: true,
      },
    });

    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    this.checkOwnership(customer, currentUser);

    return customer;
  }

  async update(id: string, dto: UpdateCustomerDto, currentUser: User) {
    const customer = await this.prisma.customer.findUnique({ where: { id } });
    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    this.checkOwnership(customer, currentUser);

    return this.prisma.customer.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string, currentUser: User) {
    const customer = await this.prisma.customer.findUnique({ where: { id } });
    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    this.checkOwnership(customer, currentUser);

    return this.prisma.customer.delete({
      where: { id },
    });
  }

  private checkOwnership(customer: Customer, currentUser: User) {
    if (
      currentUser.role !== user_role.ADMIN &&
      customer.id !== currentUser.id
    ) {
      throw new ForbiddenError(
        'You do not have permission to access this resource.',
      );
    }
  }
}
