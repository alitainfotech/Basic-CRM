import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { LeadStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';

@Injectable()
export class LeadsService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreateLeadDto, userId: string) {
    return this.prisma.lead.create({
      data: { ...dto, createdById: userId },
      include: { assignedTo: { select: { id: true, firstName: true, lastName: true } } },
    });
  }

  findAll(status?: LeadStatus, assignedToId?: string) {
    return this.prisma.lead.findMany({
      where: {
        ...(status && { status }),
        ...(assignedToId && { assignedToId }),
      },
      include: {
        assignedTo: { select: { id: true, firstName: true, lastName: true } },
        customer: { select: { id: true, firstName: true, lastName: true } },
        _count: { select: { activities: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const lead = await this.prisma.lead.findUnique({
      where: { id },
      include: {
        assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
        createdBy: { select: { id: true, firstName: true, lastName: true } },
        customer: true,
        activities: { orderBy: { createdAt: 'desc' }, take: 30 },
      },
    });
    if (!lead) throw new NotFoundException('Lead not found');
    return lead;
  }

  async update(id: string, dto: UpdateLeadDto, userId: string) {
    const lead = await this.findOne(id);

    if (dto.status && dto.status !== lead.status) {
      await this.prisma.activity.create({
        data: {
          type: 'status_change',
          description: `Status changed from ${lead.status} to ${dto.status}`,
          leadId: id,
          userId,
          metadata: { from: lead.status, to: dto.status },
        },
      });
    }

    return this.prisma.lead.update({
      where: { id },
      data: dto,
      include: { assignedTo: { select: { id: true, firstName: true, lastName: true } } },
    });
  }

  async convert(id: string, userId: string) {
    const lead = await this.findOne(id);
    if (lead.status === LeadStatus.CONVERTED) {
      throw new BadRequestException('Lead is already converted');
    }

    // Create or link customer
    let customer = await this.prisma.customer.findUnique({ where: { email: lead.email } });
    if (!customer) {
      customer = await this.prisma.customer.create({
        data: {
          firstName: lead.firstName,
          lastName: lead.lastName,
          email: lead.email,
          phone: lead.phone ?? undefined,
          company: lead.company ?? undefined,
        },
      });
    }

    const [updatedLead] = await this.prisma.$transaction([
      this.prisma.lead.update({
        where: { id },
        data: { status: LeadStatus.CONVERTED, customerId: customer.id, convertedAt: new Date() },
      }),
      this.prisma.activity.create({
        data: {
          type: 'conversion',
          description: `Lead converted to customer`,
          leadId: id,
          customerId: customer.id,
          userId,
        },
      }),
    ]);

    return { lead: updatedLead, customer };
  }

  async addActivity(id: string, type: string, description: string, userId: string) {
    await this.findOne(id);
    return this.prisma.activity.create({
      data: { type, description, leadId: id, userId },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.lead.delete({ where: { id } });
  }

  getPipelineSummary() {
    return this.prisma.lead.groupBy({
      by: ['status'],
      _count: { status: true },
      _sum: { value: true },
    });
  }
}
