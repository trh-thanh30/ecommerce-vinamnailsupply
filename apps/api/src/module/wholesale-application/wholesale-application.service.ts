import { Injectable } from '@nestjs/common';
import { type Customer, type User } from '@prisma/client';
import { CreateWholesaleApplicationDto } from './dto/create-wholesale-application.dto';
import { ListWholesaleApplicationsDto } from './dto/list-wholesale-applications.dto';
import { ReviewWholesaleApplicationDto } from './dto/review-wholesale-application.dto';
import { CreateWholesaleApplicationUseCase } from './use-cases/create-wholesale-application.use-case';
import { GetWholesaleApplicationUseCase } from './use-cases/get-wholesale-application.use-case';
import { ListWholesaleApplicationsUseCase } from './use-cases/list-wholesale-applications.use-case';
import { ReviewWholesaleApplicationUseCase } from './use-cases/review-wholesale-application.use-case';

@Injectable()
export class WholesaleApplicationService {
  constructor(
    private readonly createWholesaleApplicationUseCase: CreateWholesaleApplicationUseCase,
    private readonly listWholesaleApplicationsUseCase: ListWholesaleApplicationsUseCase,
    private readonly getWholesaleApplicationUseCase: GetWholesaleApplicationUseCase,
    private readonly reviewWholesaleApplicationUseCase: ReviewWholesaleApplicationUseCase,
  ) {}

  create(
    dto: CreateWholesaleApplicationDto,
    user?: Pick<User, 'id'> | null,
    customer?: Pick<Customer, 'id'> | null,
  ) {
    return this.createWholesaleApplicationUseCase.execute(dto, user, customer);
  }

  findAllAdmin(query: ListWholesaleApplicationsDto) {
    return this.listWholesaleApplicationsUseCase.execute(query);
  }

  findOneAdmin(id: string) {
    return this.getWholesaleApplicationUseCase.execute(id);
  }

  approve(
    id: string,
    admin: Pick<User, 'id'>,
    dto: ReviewWholesaleApplicationDto,
  ) {
    return this.reviewWholesaleApplicationUseCase.execute(
      id,
      admin,
      'APPROVED',
      dto,
    );
  }

  reject(
    id: string,
    admin: Pick<User, 'id'>,
    dto: ReviewWholesaleApplicationDto,
  ) {
    return this.reviewWholesaleApplicationUseCase.execute(
      id,
      admin,
      'REJECTED',
      dto,
    );
  }
}
