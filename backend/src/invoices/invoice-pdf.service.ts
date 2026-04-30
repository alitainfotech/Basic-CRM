import { Injectable } from '@nestjs/common';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const PDFDocument = require('pdfkit') as typeof import('pdfkit');

export interface InvoicePdfData {
  invoiceNumber: string;
  customer: { firstName: string; lastName: string; email: string; company?: string | null };
  items: { description: string; quantity: number; unitPrice: number; taxRate: number; total: number }[];
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  total: number;
  dueDate?: Date | null;
  notes?: string | null;
  createdAt: Date;
}

@Injectable()
export class InvoicePdfService {
  async generate(data: InvoicePdfData): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const chunks: Buffer[] = [];

      doc.on('data', (c) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Header
      doc.fontSize(24).font('Helvetica-Bold').text('INVOICE', { align: 'right' });
      doc.moveDown(0.5);
      doc.fontSize(10).font('Helvetica').text(`Invoice #: ${data.invoiceNumber}`, { align: 'right' });
      doc.text(`Date: ${data.createdAt.toLocaleDateString()}`, { align: 'right' });
      if (data.dueDate) {
        doc.text(`Due: ${new Date(data.dueDate).toLocaleDateString()}`, { align: 'right' });
      }

      doc.moveDown(2);

      // Bill To
      doc.fontSize(12).font('Helvetica-Bold').text('Bill To:');
      doc.fontSize(10).font('Helvetica');
      doc.text(`${data.customer.firstName} ${data.customer.lastName}`);
      if (data.customer.company) doc.text(data.customer.company);
      doc.text(data.customer.email);

      doc.moveDown(2);

      // Table header
      const tableTop = doc.y;
      const colWidths = [220, 60, 80, 60, 80];
      const headers = ['Description', 'Qty', 'Unit Price', 'Tax %', 'Total'];
      let x = 50;

      doc.fontSize(10).font('Helvetica-Bold');
      doc.rect(50, tableTop - 5, 495, 20).fill('#f3f4f6').stroke('#e5e7eb');
      doc.fillColor('#111827');

      headers.forEach((h, i) => {
        doc.text(h, x + 4, tableTop, { width: colWidths[i], align: i === 0 ? 'left' : 'right' });
        x += colWidths[i];
      });

      // Table rows
      doc.font('Helvetica').fillColor('#374151');
      let rowY = tableTop + 22;

      data.items.forEach((item, idx) => {
        if (idx % 2 === 0) {
          doc.rect(50, rowY - 4, 495, 18).fill('#f9fafb').stroke();
        }
        doc.fillColor('#374151');
        x = 50;
        const rowData = [
          item.description,
          item.quantity.toString(),
          `$${item.unitPrice.toFixed(2)}`,
          `${item.taxRate}%`,
          `$${item.total.toFixed(2)}`,
        ];
        rowData.forEach((cell, i) => {
          doc.text(cell, x + 4, rowY, { width: colWidths[i], align: i === 0 ? 'left' : 'right' });
          x += colWidths[i];
        });
        rowY += 20;
      });

      doc.moveDown(2);

      // Totals
      const totalsX = 350;
      doc.font('Helvetica').fillColor('#374151');
      doc.text('Subtotal:', totalsX, rowY + 10, { width: 100 });
      doc.text(`$${data.subtotal.toFixed(2)}`, totalsX + 100, rowY + 10, { width: 95, align: 'right' });

      if (data.discountAmount > 0) {
        doc.text('Discount:', totalsX, rowY + 28, { width: 100 });
        doc.text(`-$${data.discountAmount.toFixed(2)}`, totalsX + 100, rowY + 28, { width: 95, align: 'right' });
      }

      doc.text('Tax:', totalsX, rowY + 46, { width: 100 });
      doc.text(`$${data.taxAmount.toFixed(2)}`, totalsX + 100, rowY + 46, { width: 95, align: 'right' });

      doc.fontSize(12).font('Helvetica-Bold').fillColor('#111827');
      doc.text('Total:', totalsX, rowY + 68, { width: 100 });
      doc.text(`$${data.total.toFixed(2)}`, totalsX + 100, rowY + 68, { width: 95, align: 'right' });

      if (data.notes) {
        doc.moveDown(4);
        doc.fontSize(10).font('Helvetica-Bold').fillColor('#374151').text('Notes:');
        doc.font('Helvetica').text(data.notes);
      }

      doc.end();
    });
  }
}
