import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InvoiceStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { InvoicePdfService } from './invoice-pdf.service';

@Injectable()
export class InvoicesService {
  constructor(
    private prisma: PrismaService,
    private pdfService: InvoicePdfService,
  ) {}

  private async generateInvoiceNumber(): Promise<string> {
    const count = await this.prisma.invoice.count();
    return `INV-${String(count + 1).padStart(6, '0')}`;
  }

  async create(dto: CreateInvoiceDto, userId: string) {
    const customer = await this.prisma.customer.findUnique({ where: { id: dto.customerId } });
    if (!customer) throw new NotFoundException('Customer not found');

    let subtotal = 0;
    let taxAmount = 0;
    const itemsData = dto.items.map((item) => {
      const itemTotal = item.quantity * item.unitPrice;
      const itemTax = itemTotal * ((item.taxRate ?? 0) / 100);
      subtotal += itemTotal;
      taxAmount += itemTax;
      return {
        productId: item.productId,
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        taxRate: item.taxRate ?? 0,
        total: itemTotal + itemTax,
      };
    });

    const discount = dto.discountAmount ?? 0;
    const total = subtotal + taxAmount - discount;
    const invoiceNumber = await this.generateInvoiceNumber();

    return this.prisma.invoice.create({
      data: {
        invoiceNumber,
        customerId: dto.customerId,
        issuedById: userId,
        subtotal,
        taxAmount,
        discountAmount: discount,
        total,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        notes: dto.notes,
        items: { create: itemsData },
      },
      include: {
        customer: true,
        items: { include: { product: true } },
        issuedBy: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  findAll(status?: InvoiceStatus, customerId?: string) {
    return this.prisma.invoice.findMany({
      where: {
        ...(status && { status }),
        ...(customerId && { customerId }),
      },
      include: {
        customer: { select: { id: true, firstName: true, lastName: true, email: true } },
        _count: { select: { items: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id },
      include: {
        customer: true,
        items: { include: { product: true } },
        issuedBy: { select: { id: true, firstName: true, lastName: true } },
        payments: true,
      },
    });
    if (!invoice) throw new NotFoundException('Invoice not found');
    return invoice;
  }

  async updateStatus(id: string, status: InvoiceStatus) {
    await this.findOne(id);
    return this.prisma.invoice.update({ where: { id }, data: { status } });
  }

  async generatePdf(id: string): Promise<Buffer> {
    const invoice = await this.findOne(id);
    return this.pdfService.generate({
      invoiceNumber: invoice.invoiceNumber,
      customer: invoice.customer,
      items: invoice.items.map((i) => ({
        description: i.description,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        taxRate: i.taxRate,
        total: i.total,
      })),
      subtotal: invoice.subtotal,
      taxAmount: invoice.taxAmount,
      discountAmount: invoice.discountAmount,
      total: invoice.total,
      dueDate: invoice.dueDate,
      notes: invoice.notes,
      createdAt: invoice.createdAt,
    });
  }

  async remove(id: string) {
    const invoice = await this.findOne(id);
    if (invoice.status === InvoiceStatus.PAID) {
      throw new BadRequestException('Cannot delete a paid invoice');
    }
    return this.prisma.invoice.delete({ where: { id } });
  }
}
