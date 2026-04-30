import { Controller, Get, Query } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';

@Controller('analytics')
export class AnalyticsController {
  constructor(private analyticsService: AnalyticsService) {}

  @Get('kpis')
  getKpis() {
    return this.analyticsService.getDashboardKpis();
  }

  @Get('revenue')
  getRevenue(@Query('period') period: 'daily' | 'weekly' | 'monthly' | 'yearly' = 'monthly') {
    return this.analyticsService.getRevenueChart(period);
  }

  @Get('leads-pipeline')
  getLeadsPipeline() {
    return this.analyticsService.getLeadsPipeline();
  }

  @Get('top-customers')
  getTopCustomers(@Query('limit') limit = '10') {
    return this.analyticsService.getTopCustomers(Number(limit));
  }

  @Get('activity')
  getRecentActivity(@Query('limit') limit = '20') {
    return this.analyticsService.getRecentActivity(Number(limit));
  }
}
