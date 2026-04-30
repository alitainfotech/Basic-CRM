import 'dotenv/config';
import { PrismaClient, Role, LeadStatus, InvoiceStatus } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcryptjs';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Seeding database...');

  // ─── Users ──────────────────────────────────────────────────────────────
  const adminPassword = await bcrypt.hash('Admin1234!', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@crm.com' },
    update: {},
    create: {
      email: 'admin@crm.com',
      password: adminPassword,
      firstName: 'Admin',
      lastName: 'User',
      role: Role.ADMIN,
    },
  });

  const salesPassword = await bcrypt.hash('Sales1234!', 12);
  const salesUser = await prisma.user.upsert({
    where: { email: 'sales@crm.com' },
    update: {},
    create: {
      email: 'sales@crm.com',
      password: salesPassword,
      firstName: 'Sarah',
      lastName: 'Johnson',
      role: Role.SALES,
    },
  });

  console.log('✅ Users created');

  // ─── Customers ──────────────────────────────────────────────────────────
  const customers = await Promise.all([
    prisma.customer.upsert({
      where: { email: 'john.smith@techcorp.com' },
      update: {},
      create: {
        firstName: 'John',
        lastName: 'Smith',
        email: 'john.smith@techcorp.com',
        phone: '+1 555 123 4567',
        company: 'TechCorp Inc.',
        city: 'San Francisco',
        country: 'US',
        tags: ['enterprise', 'saas'],
      },
    }),
    prisma.customer.upsert({
      where: { email: 'emily.chen@startupxyz.io' },
      update: {},
      create: {
        firstName: 'Emily',
        lastName: 'Chen',
        email: 'emily.chen@startupxyz.io',
        phone: '+1 555 987 6543',
        company: 'StartupXYZ',
        city: 'Austin',
        country: 'US',
        tags: ['startup', 'growth'],
      },
    }),
    prisma.customer.upsert({
      where: { email: 'michael.brown@enterprise.co' },
      update: {},
      create: {
        firstName: 'Michael',
        lastName: 'Brown',
        email: 'michael.brown@enterprise.co',
        company: 'Enterprise Solutions',
        city: 'New York',
        country: 'US',
        tags: ['enterprise'],
      },
    }),
  ]);

  console.log('✅ Customers created');

  // ─── Products ───────────────────────────────────────────────────────────
  const products = await Promise.all([
    prisma.product.upsert({
      where: { sku: 'PRD-STARTER' },
      update: {},
      create: {
        name: 'Starter Plan',
        description: 'Perfect for small teams up to 5 users',
        sku: 'PRD-STARTER',
        price: 49,
        taxRate: 10,
        stock: 999,
        unit: 'month',
      },
    }),
    prisma.product.upsert({
      where: { sku: 'PRD-PRO' },
      update: {},
      create: {
        name: 'Pro Plan',
        description: 'For growing teams, up to 20 users with advanced analytics',
        sku: 'PRD-PRO',
        price: 149,
        taxRate: 10,
        stock: 999,
        unit: 'month',
      },
    }),
    prisma.product.upsert({
      where: { sku: 'PRD-ENTERPRISE' },
      update: {},
      create: {
        name: 'Enterprise Plan',
        description: 'Unlimited users with dedicated support and SLA',
        sku: 'PRD-ENTERPRISE',
        price: 499,
        taxRate: 10,
        stock: 999,
        unit: 'month',
      },
    }),
    prisma.product.upsert({
      where: { sku: 'SVC-ONBOARDING' },
      update: {},
      create: {
        name: 'Onboarding Service',
        description: 'Professional onboarding and setup assistance',
        sku: 'SVC-ONBOARDING',
        price: 299,
        taxRate: 0,
        stock: 50,
        unit: 'service',
      },
    }),
  ]);

  console.log('✅ Products created');

  // ─── Leads ──────────────────────────────────────────────────────────────
  await prisma.lead.createMany({
    data: [
      {
        title: 'Enterprise SaaS Expansion',
        firstName: 'Alice',
        lastName: 'Walker',
        email: 'alice@bigcorp.com',
        company: 'BigCorp',
        source: 'Website',
        status: LeadStatus.NEW,
        value: 5000,
        createdById: admin.id,
        assignedToId: salesUser.id,
      },
      {
        title: 'SMB Software Needs',
        firstName: 'Bob',
        lastName: 'Martinez',
        email: 'bob@smbusiness.com',
        company: 'SM Business',
        source: 'Referral',
        status: LeadStatus.CONTACTED,
        value: 1200,
        createdById: salesUser.id,
        assignedToId: salesUser.id,
      },
      {
        title: 'Startup CRM Setup',
        firstName: 'Carol',
        lastName: 'Davis',
        email: 'carol@newstartup.io',
        company: 'New Startup',
        source: 'LinkedIn',
        status: LeadStatus.QUALIFIED,
        value: 800,
        createdById: salesUser.id,
        customerId: customers[1].id,
      },
    ],
    skipDuplicates: true,
  });

  console.log('✅ Leads created');

  // ─── Invoices ───────────────────────────────────────────────────────────
  const invoice1 = await prisma.invoice.upsert({
    where: { invoiceNumber: 'INV-000001' },
    update: {},
    create: {
      invoiceNumber: 'INV-000001',
      customerId: customers[0].id,
      issuedById: admin.id,
      status: InvoiceStatus.PAID,
      subtotal: 149,
      taxAmount: 14.9,
      discountAmount: 0,
      total: 163.9,
      paidAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      items: {
        create: {
          productId: products[1].id,
          description: 'Pro Plan - Monthly',
          quantity: 1,
          unitPrice: 149,
          taxRate: 10,
          total: 163.9,
        },
      },
    },
  });

  await prisma.invoice.upsert({
    where: { invoiceNumber: 'INV-000002' },
    update: {},
    create: {
      invoiceNumber: 'INV-000002',
      customerId: customers[1].id,
      issuedById: admin.id,
      status: InvoiceStatus.PENDING,
      subtotal: 348,
      taxAmount: 29.9,
      discountAmount: 0,
      total: 377.9,
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      items: {
        create: [
          {
            productId: products[0].id,
            description: 'Starter Plan - Monthly',
            quantity: 1,
            unitPrice: 49,
            taxRate: 10,
            total: 53.9,
          },
          {
            productId: products[3].id,
            description: 'Onboarding Service',
            quantity: 1,
            unitPrice: 299,
            taxRate: 0,
            total: 299,
          },
        ],
      },
    },
  });

  console.log('✅ Invoices created');

  // ─── Payment & Receipt for paid invoice ─────────────────────────────────
  const existingPayment = await prisma.payment.findFirst({ where: { invoiceId: invoice1.id } });
  if (!existingPayment) {
    const payment = await prisma.payment.create({
      data: {
        invoiceId: invoice1.id,
        amount: 163.9,
        currency: 'usd',
        status: 'SUCCEEDED',
        stripePaymentIntentId: 'pi_demo_' + Date.now(),
      },
    });

    await prisma.receipt.create({
      data: {
        paymentId: payment.id,
        receiptNumber: 'REC-DEMO0001',
        amount: 163.9,
        currency: 'usd',
      },
    });
  }

  console.log('✅ Payments & receipts created');
  console.log('\n🎉 Seed complete!');
  console.log('\n📧 Login credentials:');
  console.log('   Admin: admin@crm.com / Admin1234!');
  console.log('   Sales: sales@crm.com / Sales1234!');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
