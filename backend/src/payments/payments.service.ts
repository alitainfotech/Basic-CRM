import {
  BadRequestException,
  Injectable,
  NotFoundException,
  RawBodyRequest,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InvoiceStatus, PaymentStatus } from '@prisma/client';
import type { Request } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../prisma/prisma.service';

// Use require for Stripe v22 compatibility
// eslint-disable-next-line @typescript-eslint/no-require-imports
const StripeLib = require('stripe');

type StripeInstance = {
  customers: { create: (data: object) => Promise<{ id: string }> };
  checkout: {
    sessions: {
      create: (data: object) => Promise<{ url: string | null; id: string; payment_intent: unknown }>;
    };
  };
  webhooks: {
    constructEvent: (payload: Buffer, sig: string, secret: string) => StripeEvent;
  };
};

type StripeEvent = {
  type: string;
  data: { object: Record<string, unknown> };
};

type StripeCheckoutSession = {
  metadata?: { invoiceId?: string };
  amount_total?: number;
  currency?: string;
  payment_intent?: unknown;
};

type StripePaymentIntent = {
  id: string;
  amount: number;
  currency: string;
  last_payment_error?: { message?: string };
};

type StripeLineItem = {
  price_data: {
    currency: string;
    product_data: { name: string };
    unit_amount: number;
  };
  quantity: number;
};

@Injectable()
export class PaymentsService {
  private stripe: StripeInstance;

  constructor(private prisma: PrismaService, private config: ConfigService) {
    this.stripe = new StripeLib(config.get<string>('STRIPE_SECRET_KEY') as string) as StripeInstance;
  }

  async createCheckoutSession(invoiceId: string) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: { customer: true, items: true },
    });
    if (!invoice) throw new NotFoundException('Invoice not found');
    if (invoice.status === InvoiceStatus.PAID) {
      throw new BadRequestException('Invoice is already paid');
    }

    let stripeCustomerId = invoice.customer.stripeId;
    if (!stripeCustomerId) {
      const sc = await this.stripe.customers.create({
        email: invoice.customer.email,
        name: `${invoice.customer.firstName} ${invoice.customer.lastName}`,
      });
      stripeCustomerId = sc.id;
      await this.prisma.customer.update({
        where: { id: invoice.customer.id },
        data: { stripeId: stripeCustomerId },
      });
    }

    const lineItems: StripeLineItem[] = invoice.items.map((item) => ({
      price_data: {
        currency: 'usd',
        product_data: { name: item.description },
        unit_amount: Math.round(item.total * 100),
      },
      quantity: 1,
    }));

    const session = await this.stripe.checkout.sessions.create({
      customer: stripeCustomerId,
      payment_method_types: ['card'],
      line_items: lineItems,
      mode: 'payment',
      success_url: `${this.config.get('FRONTEND_URL')}/billing/success?session_id={CHECKOUT_SESSION_ID}&invoice_id=${invoiceId}`,
      cancel_url: `${this.config.get('FRONTEND_URL')}/billing/${invoiceId}`,
      metadata: { invoiceId },
    });

    await this.prisma.invoice.update({
      where: { id: invoiceId },
      data: { stripePaymentIntentId: session.payment_intent as string },
    });

    return { url: session.url, sessionId: session.id };
  }

  async handleWebhook(req: RawBodyRequest<Request>) {
    const sig = req.headers['stripe-signature'] as string;
    const webhookSecret = this.config.get<string>('STRIPE_WEBHOOK_SECRET') as string;

    let event: StripeEvent;
    try {
      event = this.stripe.webhooks.constructEvent(req.rawBody as Buffer, sig, webhookSecret);
    } catch {
      throw new BadRequestException('Invalid Stripe webhook signature');
    }

    switch (event.type) {
      case 'checkout.session.completed':
        await this.handleCheckoutComplete(event.data.object as StripeCheckoutSession);
        break;
      case 'payment_intent.payment_failed':
        await this.handlePaymentFailed(event.data.object as StripePaymentIntent);
        break;
    }

    return { received: true };
  }

  private async handleCheckoutComplete(session: StripeCheckoutSession) {
    const invoiceId = session.metadata?.invoiceId;
    if (!invoiceId) return;

    const invoice = await this.prisma.invoice.findUnique({ where: { id: invoiceId } });
    if (!invoice) return;

    const payment = await this.prisma.payment.create({
      data: {
        invoiceId,
        amount: (session.amount_total ?? 0) / 100,
        currency: session.currency ?? 'usd',
        status: PaymentStatus.SUCCEEDED,
        stripePaymentIntentId: session.payment_intent as string,
      },
    });

    await this.prisma.invoice.update({
      where: { id: invoiceId },
      data: { status: InvoiceStatus.PAID, paidAt: new Date() },
    });

    await this.prisma.receipt.create({
      data: {
        paymentId: payment.id,
        receiptNumber: `REC-${uuidv4().slice(0, 8).toUpperCase()}`,
        amount: payment.amount,
        currency: payment.currency,
      },
    });
  }

  private async handlePaymentFailed(paymentIntent: StripePaymentIntent) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { stripePaymentIntentId: paymentIntent.id },
    });
    if (!invoice) return;

    await this.prisma.invoice.update({
      where: { id: invoice.id },
      data: { status: InvoiceStatus.FAILED },
    });

    await this.prisma.payment.create({
      data: {
        invoiceId: invoice.id,
        amount: paymentIntent.amount / 100,
        currency: paymentIntent.currency,
        status: PaymentStatus.FAILED,
        stripePaymentIntentId: paymentIntent.id,
        failureReason: paymentIntent.last_payment_error?.message ?? 'Payment failed',
      },
    });
  }

  async getPaymentsForInvoice(invoiceId: string) {
    return this.prisma.payment.findMany({
      where: { invoiceId },
      include: { receipt: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getReceipt(paymentId: string) {
    const receipt = await this.prisma.receipt.findFirst({ where: { paymentId } });
    if (!receipt) throw new NotFoundException('Receipt not found');
    return receipt;
  }
}
