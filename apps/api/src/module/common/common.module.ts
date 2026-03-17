import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { CommonController } from './common.controller';
import { CommonService } from './common.service';

@Module({
  imports: [HttpModule],
  controllers: [CommonController],
  providers: [CommonService],
  exports: [CommonService],
})
export class CommonModule {}
