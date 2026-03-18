import { Controller, Get, Query } from '@nestjs/common';
import { CommonService } from './common.service';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Common')
@Controller('common')
export class CommonController {
  constructor(private readonly commonService: CommonService) {}

  @Get('uk-areas')
  @ApiOperation({ summary: 'Search UK areas/postcodes for suggestions' })
  async getUkAreas(@Query('query') query: string) {
    return this.commonService.getUkAreas(query);
  }
}
