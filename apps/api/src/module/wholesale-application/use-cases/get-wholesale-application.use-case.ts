import { Injectable } from '@nestjs/common';
import { NotFoundError } from 'common/response';
import { WholesaleApplicationRepository } from '../repositories/wholesale-application.repository';

@Injectable()
export class GetWholesaleApplicationUseCase {
  constructor(
    private readonly wholesaleApplicationRepository: WholesaleApplicationRepository,
  ) {}

  async execute(id: string) {
    const application = await this.wholesaleApplicationRepository.findById(id);
    if (!application) {
      throw new NotFoundError('Wholesale application not found');
    }

    return application;
  }
}
