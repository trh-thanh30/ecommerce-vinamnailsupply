import { Global, Module } from '@nestjs/common';
import { CommonModule } from '../common/common.module';
import { AddressService } from './address.service';
import { AddressController } from './address.controller';
import { PrismaService } from 'app/database/prisma/prisma.service';

@Global()
@Module({
  imports: [CommonModule],
  controllers: [AddressController],
  providers: [AddressService, PrismaService],
  exports: [AddressService],
})
export class AddressModule {}
