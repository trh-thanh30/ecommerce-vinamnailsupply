import { Controller, Get, Query } from '@nestjs/common';
import { Permission } from 'app/common/authorization/permission.constants';
import { BadRequestError } from 'app/common/response';
import { RequirePermissions } from 'app/common/decorators/permissions.decorator';
import { DashboardService } from './dashboard.service';

@Controller('dashboard')
@RequirePermissions(Permission.DASHBOARD_READ)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('stats')
  async getStats(@Query('period') period?: string) {
    return this.dashboardService.getStats(period);
  }

  @Get('chart')
  async getChart(
    @Query('from') from: string,
    @Query('to') to: string,
    @Query('precision') precision?: 'hour' | 'day' | 'month',
  ) {
    if (!from || !to) {
      throw new BadRequestError('`from` and `to` are required');
    }

    const fromDate = new Date(from);
    const toDate = new Date(to);
    return this.dashboardService.getChartData(fromDate, toDate, precision);
  }

  @Get('low-stock')
  async getLowStock(@Query('limit') limit?: string) {
    return this.dashboardService.getLowStock(limit);
  }

  @Get('recent-orders')
  async getRecentOrders(@Query('limit') limit?: string) {
    return this.dashboardService.getRecentOrders(limit);
  }

  @Get('top-products')
  async getTopProducts(
    @Query('sortBy') sortBy?: 'revenue' | 'sales',
    @Query('limit') limit?: string,
  ) {
    return this.dashboardService.getTopProducts(sortBy, limit);
  }

  @Get('activity-log')
  async getActivityLog(@Query('limit') limit?: string) {
    return this.dashboardService.getActivityLog(limit);
  }
}
