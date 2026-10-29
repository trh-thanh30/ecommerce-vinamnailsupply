import { Injectable } from '@nestjs/common';
import { ListWholesaleApplicationsDto } from '../dto/list-wholesale-applications.dto';
import { WholesaleApplicationRepository } from '../repositories/wholesale-application.repository';

@Injectable()
export class ListWholesaleApplicationsUseCase {
  constructor(
    private readonly wholesaleApplicationRepository: WholesaleApplicationRepository,
  ) {}

  async execute(query: ListWholesaleApplicationsDto) {
    const safePage = Math.max(1, query.page);
    const safeLimit = Math.max(1, query.limit);
    const skip = (safePage - 1) * safeLimit;
    const [items, total] = await this.wholesaleApplicationRepository.list({
      skip,
      take: safeLimit,
      filters: {
        q: query.q,
        status: query.status,
        customer_id: query.customer_id,
        sort_by: query.sort_by,
        sort: query.sort,
      },
    });

    return {
      items,
      meta: {
        total,
        page: safePage,
        limit: safeLimit,
        last_page: Math.ceil(total / safeLimit),
      },
    };
  }
}
