# CRM Pro — Full-Stack CRM System

A production-grade Customer Relationship Management system built with **NestJS** (backend) and **Next.js** (frontend). Covers lead tracking, customer management, invoicing, Stripe payments, PDF generation, and a real-time analytics dashboard.

---

## 📁 Project Structure

```
D:\Alita\CRM\
├── backend/          # NestJS REST API
├── frontend/         # Next.js App Router UI
├── docker-compose.yml
└── README.md
```

---

## 🧰 Prerequisites

| Tool | Minimum Version | Download |
|------|----------------|----------|
| Node.js | 22.x | https://nodejs.org |
| npm | 10.x | Bundled with Node.js |
| Docker Desktop | 4.x | https://www.docker.com/products/docker-desktop |
| Git | any | https://git-scm.com |

> **PostgreSQL** is run via Docker — no local installation required.

---

## 📦 Backend Dependencies (`backend/package.json`)

### Runtime Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `@nestjs/common` | ^11.0.1 | NestJS core framework |
| `@nestjs/core` | ^11.0.1 | NestJS core |
| `@nestjs/config` | ^4.0.4 | Environment config (`ConfigModule`) |
| `@nestjs/jwt` | ^11.0.2 | JWT token generation & verification |
| `@nestjs/passport` | ^11.0.5 | Passport.js integration for NestJS |
| `@nestjs/platform-express` | ^11.0.1 | Express HTTP adapter |
| `@nestjs/platform-socket.io` | ^11.1.19 | WebSocket support |
| `@nestjs/throttler` | ^6.5.0 | Rate limiting guard |
| `@nestjs/mapped-types` | ^2.1.1 | `PartialType` / `PickType` helpers |
| `@prisma/client` | ^7.8.0 | Prisma ORM runtime client |
| `@prisma/adapter-pg` | ^7.8.0 | Prisma 7 PostgreSQL driver adapter |
| `prisma` | ^7.8.0 | Prisma CLI (migrations, generate) |
| `pg` | ^8.20.0 | PostgreSQL client for adapter |
| `passport` | ^0.7.0 | Authentication middleware |
| `passport-jwt` | ^4.0.1 | JWT Passport strategy |
| `bcryptjs` | ^3.0.3 | Password hashing |
| `class-validator` | ^0.15.1 | DTO validation decorators |
| `class-transformer` | ^0.5.1 | Transform/serialize DTOs |
| `stripe` | ^22.1.0 | Stripe payments SDK |
| `pdfkit` | ^0.18.0 | PDF invoice generation |
| `uuid` | ^14.0.0 | UUID generation for receipts |
| `dotenv` | ^17.4.2 | Load `.env` into `process.env` |
| `rxjs` | ^7.8.1 | Reactive extensions (NestJS internals) |
| `reflect-metadata` | ^0.2.2 | Decorator metadata (required by NestJS) |

### Dev Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `@nestjs/cli` | ^11.0.0 | NestJS CLI tooling |
| `typescript` | ^5.7.3 | TypeScript compiler |
| `ts-node` | ^10.9.2 | Run `.ts` files directly (seed script) |
| `@types/node` | ^24.0.0 | Node.js type definitions |
| `@types/bcryptjs` | ^2.4.6 | bcryptjs types |
| `@types/passport-jwt` | ^4.0.1 | passport-jwt types |
| `@types/pdfkit` | ^0.17.6 | pdfkit types |
| `@types/pg` | ^8.20.0 | pg types |
| `@types/uuid` | ^10.0.0 | uuid types |
| `jest` | ^30.0.0 | Unit testing framework |

---

## 📦 Frontend Dependencies (`frontend/package.json`)

### Runtime Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `next` | 16.2.4 | Next.js App Router framework |
| `react` | 19.2.4 | React UI library |
| `react-dom` | 19.2.4 | React DOM renderer |
| `zustand` | ^5.0.12 | Global state management (auth store) |
| `@tanstack/react-query` | ^5.100.6 | Server state, caching, mutations |
| `axios` | ^1.15.2 | HTTP client with interceptors |
| `react-hook-form` | ^7.74.0 | Form state management |
| `@hookform/resolvers` | ^5.2.2 | Zod resolver for react-hook-form |
| `zod` | ^4.4.1 | Schema validation |
| `recharts` | ^3.8.1 | Charts (area, bar, pie) |
| `lucide-react` | ^1.14.0 | Icon library |
| `clsx` | ^2.1.1 | Conditional className utility |
| `tailwind-merge` | ^3.5.0 | Merge Tailwind classes safely |
| `class-variance-authority` | ^0.7.1 | Component variant builder |
| `date-fns` | ^4.1.0 | Date formatting |
| `@radix-ui/react-dialog` | ^1.1.15 | Accessible modal dialogs |
| `@radix-ui/react-select` | ^2.2.6 | Accessible select dropdowns |
| `@radix-ui/react-slot` | ^1.2.4 | Polymorphic component slot |
| `@radix-ui/react-label` | ^2.1.8 | Accessible form labels |
| `@radix-ui/react-avatar` | ^1.1.11 | Avatar component |
| `@radix-ui/react-toast` | ^1.2.15 | Toast notifications |

### Dev Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `typescript` | ^5 | TypeScript compiler |
| `tailwindcss` | ^4 | Utility-first CSS framework |
| `@tailwindcss/postcss` | ^4 | Tailwind PostCSS plugin |
| `eslint` | ^9 | Linting |
| `eslint-config-next` | 16.2.4 | Next.js ESLint config |

---

## ⚙️ Environment Configuration

### Backend — `backend/.env`

```env
# Database — Docker PostgreSQL (port 5433 avoids conflict with local pg)
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/crm_db?schema=public"

# App
PORT=3001
NODE_ENV=development

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-in-production
JWT_REFRESH_EXPIRES_IN=7d

# Stripe (get keys from https://dashboard.stripe.com/apikeys)
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_stripe_webhook_secret
STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key

# Frontend URL (for Stripe redirect after payment)
FRONTEND_URL=http://localhost:3000
```

### Frontend — `frontend/.env.local`

```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key
```

---

## 🚀 Running the Project

### Step 1 — Clone & Install Dependencies

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### Step 2 — Start PostgreSQL (Docker)

> ⚠️ Docker Desktop must be running before this step.

```bash
# From the project root (D:\Alita\CRM)
docker-compose up postgres -d
```

This starts **PostgreSQL 17** on port **5433** with:
- User: `postgres`
- Password: `postgres`
- Database: `crm_db`

Verify it started:
```bash
docker logs crm_postgres
# Should end with: "database system is ready to accept connections"
```

### Step 3 — Run Database Migrations

```bash
cd backend
npx prisma migrate dev --name init
```

Expected output:
```
✔ Applying migration `..._init`
Your database is now in sync with your schema.
```

### Step 4 — Seed Demo Data

```bash
# Still inside backend/
npx ts-node prisma/seed.ts
```

Expected output:
```
🌱 Seeding database...
✅ Users created
✅ Customers created
✅ Products created
✅ Leads created
✅ Invoices created
✅ Payments & receipts created
🎉 Seed complete!
```

### Step 5 — Start the Backend

```bash
# Inside backend/
npm run start:dev
```

API will be available at: **http://localhost:3001/api**

### Step 6 — Start the Frontend

Open a **new terminal**:

```bash
cd frontend
npm run dev
```

App will be available at: **http://localhost:3000**

---

## 🔐 Login Credentials

| Role | Email | Password |
|------|-------|----------|
| **Admin** | admin@crm.com | `Admin1234!` |
| **Sales** | sales@crm.com | `Sales1234!` |

---

## 🐳 Running with Docker (Full Stack)

To run all services (PostgreSQL + Backend + Frontend) via Docker:

```bash
# From project root
docker-compose up -d
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:3001/api |
| PostgreSQL | localhost:5433 |

To stop all services:
```bash
docker-compose down
```

To stop and **wipe the database** (fresh start):
```bash
docker-compose down -v
```

---

## 🗺️ Application Pages

| Route | Page | Description |
|-------|------|-------------|
| `/login` | Login | JWT authentication |
| `/register` | Register | Create new account |
| `/dashboard` | Dashboard | KPI cards + revenue & pipeline charts |
| `/customers` | Customers | List, search, create, edit, delete |
| `/leads` | Leads | Pipeline board (List & Kanban views) |
| `/products` | Products | Product catalog with stock tracking |
| `/billing` | Billing | Invoice management + Stripe checkout |
| `/analytics` | Analytics | Revenue charts, conversion stats |

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login, receive JWT tokens |
| POST | `/api/auth/refresh` | Refresh access token |
| POST | `/api/auth/logout` | Invalidate refresh token |
| GET | `/api/users` | List all users (Admin/Manager) |
| GET/POST | `/api/customers` | List / Create customers |
| PATCH/DELETE | `/api/customers/:id` | Update / Delete customer |
| GET/POST | `/api/leads` | List / Create leads |
| PATCH | `/api/leads/:id` | Update lead |
| POST | `/api/leads/:id/convert` | Convert lead to customer |
| GET | `/api/leads/pipeline` | Pipeline summary by status |
| GET/POST | `/api/products` | List / Create products |
| GET/POST | `/api/invoices` | List / Create invoices |
| GET | `/api/invoices/:id/pdf` | Download invoice as PDF |
| POST | `/api/payments/checkout/:invoiceId` | Create Stripe Checkout session |
| POST | `/api/payments/webhook` | Stripe webhook handler |
| GET | `/api/analytics/kpis` | Dashboard KPIs |
| GET | `/api/analytics/revenue` | Revenue chart data |
| GET | `/api/analytics/leads-pipeline` | Pipeline breakdown |

---

## 🏗️ Architecture Overview

```
backend/src/
├── auth/               # JWT auth, refresh tokens, RBAC
├── users/              # User management (Admin only)
├── customers/          # Customer CRUD + activity history
├── leads/              # Lead pipeline + conversion
├── products/           # Product catalog + stock
├── invoices/           # Invoice generation + PDF export
├── payments/           # Stripe checkout + webhook handler
├── analytics/          # KPIs, charts, reporting
├── prisma/             # PrismaService (database connection)
└── common/
    ├── guards/         # JwtAuthGuard, RolesGuard
    ├── decorators/     # @CurrentUser, @Roles, @Public
    ├── filters/        # Global exception filter
    └── interceptors/   # Response transform interceptor

frontend/
├── app/
│   ├── (auth)/         # Login & Register pages
│   └── (dashboard)/    # Protected app pages
├── components/
│   ├── layout/         # Sidebar, Header
│   └── ui/             # Button, Card, Dialog, Input, Select, Badge
├── hooks/              # React Query API hooks
├── lib/                # axios instance, utility functions
├── store/              # Zustand auth store
└── types/              # Shared TypeScript types
```

---

## ⚠️ Known Library Quirks

| Library | Issue | Solution Applied |
|---------|-------|-----------------|
| **Prisma 7** | `url` no longer in `schema.prisma`; runtime needs driver adapter | Uses `@prisma/adapter-pg`; URL in `prisma.config.ts` for CLI only |
| **Prisma 7** | Two PostgreSQL instances on port 5432 (local + Docker) | Docker postgres remapped to port **5433** |
| **Stripe v22** | Namespace types (`Stripe.Checkout.Session`) broken | Manual type definitions used in `payments.service.ts` |
| **pdfkit** | ESM `import` fails | Uses `require()` with type cast |
| **RHF + Zod** | `z.coerce.number()` typed as `unknown` in resolver | `useForm<T, any, T>` with `resolver as any` |

---

## 📜 License

MIT — free to use and extend into a SaaS product.
