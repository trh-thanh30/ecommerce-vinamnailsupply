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
            orders: true,
            addresses: true,
            reviews: true,
          },
        },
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
            orders: true,
            addresses: true,
            reviews: true,
          },
        },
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
