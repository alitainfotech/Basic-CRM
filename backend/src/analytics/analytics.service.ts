import { Injectable } from '@nestjs/common';
import { InvoiceStatus, LeadStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

type Period = 'daily' | 'weekly' | 'monthly' | 'yearly';

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getDashboardKpis() {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    const [
      totalRevenue,
      monthRevenue,
      lastMonthRevenue,
      totalCustomers,
      totalLeads,
      convertedLeads,
      pendingInvoices,
      totalProducts,
    ] = await Promise.all([
      this.prisma.invoice.aggregate({
        where: { status: InvoiceStatus.PAID },
        _sum: { total: true },
      }),
      this.prisma.invoice.aggregate({
        where: { status: InvoiceStatus.PAID, paidAt: { gte: startOfMonth } },
        _sum: { total: true },
      }),
      this.prisma.invoice.aggregate({
        where: {
          status: InvoiceStatus.PAID,
          paidAt: { gte: startOfLastMonth, lte: endOfLastMonth },
        },
        _sum: { total: true },
      }),
      this.prisma.customer.count({ where: { isActive: true } }),
      this.prisma.lead.count(),
      this.prisma.lead.count({ where: { status: LeadStatus.CONVERTED } }),
      this.prisma.invoice.count({ where: { status: InvoiceStatus.PENDING } }),
      this.prisma.product.count({ where: { isActive: true } }),
    ]);

    const conversionRate = totalLeads > 0 ? (convertedLeads / totalLeads) * 100 : 0;
    const currentMonth = monthRevenue._sum.total ?? 0;
    const prevMonth = lastMonthRevenue._sum.total ?? 0;
    const revenueGrowth = prevMonth > 0 ? ((currentMonth - prevMonth) / prevMonth) * 100 : 0;

    return {
      totalRevenue: totalRevenue._sum.total ?? 0,
      monthRevenue: currentMonth,
      revenueGrowth: Math.round(revenueGrowth * 10) / 10,
      totalCustomers,
      totalLeads,
      conversionRate: Math.round(conversionRate * 10) / 10,
      pendingInvoices,
      totalProducts,
    };
  }

  async getRevenueChart(period: Period) {
    const now = new Date();
    let groupBy: string;
    let startDate: Date;
    let points: number;

    switch (period) {
      case 'daily':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        groupBy = 'day';
        points = 30;
        break;
      case 'weekly':
        startDate = new Date(now.getTime() - 12 * 7 * 24 * 60 * 60 * 1000);
        groupBy = 'week';
        points = 12;
        break;
      case 'monthly':
        startDate = new Date(now.getFullYear() - 1, now.getMonth(), 1);
        groupBy = 'month';
        points = 12;
        break;
      case 'yearly':
        startDate = new Date(now.getFullYear() - 4, 0, 1);
        groupBy = 'year';
        points = 5;
        break;
    }

    const invoices = await this.prisma.invoice.findMany({
      where: { status: InvoiceStatus.PAID, paidAt: { gte: startDate } },
      select: { paidAt: true, total: true },
    });

    const buckets = new Map<string, number>();

    for (let i = 0; i < points; i++) {
      const d = new Date(now);
      if (groupBy === 'day') d.setDate(d.getDate() - (points - 1 - i));
      else if (groupBy === 'week') d.setDate(d.getDate() - (points - 1 - i) * 7);
      else if (groupBy === 'month') d.setMonth(d.getMonth() - (points - 1 - i));
      else if (groupBy === 'year') d.setFullYear(d.getFullYear() - (points - 1 - i));

      const key = this.getBucketKey(d, groupBy);
      buckets.set(key, 0);
    }

    invoices.forEach((inv) => {
      if (!inv.paidAt) return;
      const key = this.getBucketKey(new Date(inv.paidAt), groupBy);
      if (buckets.has(key)) {
        buckets.set(key, (buckets.get(key) ?? 0) + inv.total);
      }
    });

    return Array.from(buckets.entries()).map(([label, revenue]) => ({ label, revenue }));
  }

  private getBucketKey(date: Date, groupBy: string): string {
    if (groupBy === 'day') return date.toISOString().slice(0, 10);
    if (groupBy === 'week') {
      const d = new Date(date);
      d.setDate(d.getDate() - d.getDay());
      return `W${d.toISOString().slice(0, 10)}`;
    }
    if (groupBy === 'month') return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    return String(date.getFullYear());
  }

  async getLeadsPipeline() {
    return this.prisma.lead.groupBy({
      by: ['status'],
      _count: { status: true },
      _sum: { value: true },
    });
  }

  async getTopCustomers(limit = 10) {
    return this.prisma.customer.findMany({
      take: limit,
      include: {
        invoices: {
          where: { status: InvoiceStatus.PAID },
          select: { total: true },
        },
      },
    }).then((customers) =>
      customers
        .map((c) => ({
          id: c.id,
          name: `${c.firstName} ${c.lastName}`,
          company: c.company,
          totalRevenue: c.invoices.reduce((sum, inv) => sum + inv.total, 0),
        }))
        .sort((a, b) => b.totalRevenue - a.totalRevenue)
        .slice(0, limit),
    );
  }

  async getRecentActivity(limit = 20) {
    return this.prisma.activity.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { firstName: true, lastName: true } },
        lead: { select: { title: true } },
        customer: { select: { firstName: true, lastName: true } },
      },
    });
  }
}
