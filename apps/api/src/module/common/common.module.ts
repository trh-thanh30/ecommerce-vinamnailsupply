import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { CommonUtils } from 'app/module/common/helpers/common.utils';
import { CommonController } from './common.controller';
import { CommonService } from './common.service';

@Module({
  imports: [HttpModule],
  controllers: [CommonController],
  providers: [CommonService, CommonUtils],
  exports: [CommonService],
})
export class CommonModule {}
