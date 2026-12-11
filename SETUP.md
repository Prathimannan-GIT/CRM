# ZARA CRM — Setup & Local Development Guide

## Prerequisites

- **Node.js** `>= 20.0.0` and **npm** `>= 10.0.0`
- **Option A (Recommended for Production Parity):** Docker & Docker Compose
- **Option B (Zero-Docker Local Windows/Linux/macOS):** Included `embedded-postgres` + PostgreSQL durable job fallback (`REDIS_ENABLED=false`)

---

## Quick Start (Docker Compose)

1. Copy environment template:
   ```bash
   cp .env.example .env
   ```
2. Start PostgreSQL (`pgvector`), Redis, API, Worker, and Web containers:
   ```bash
   docker compose up --build
   ```
3. Run database seed inside API container:
   ```bash
   docker compose exec api npx tsx prisma/seed/index.ts
   ```

---

## Quick Start (Local Without Docker)

1. Install monorepo workspace dependencies:
   ```bash
   npm install
   ```
2. Bootstrap local PostgreSQL, generate Prisma Client, push schema, apply Row-Level Security policies, and seed initial workspaces:
   ```bash
   node scripts/setup-db.js
   ```
3. Build shared packages:
   ```bash
   npm run build:packages
   ```
4. Start services in separate terminals:
   - **Terminal 1 (Local PostgreSQL):** `npm run db:local`
   - **Terminal 2 (NestJS API):** `npm run dev:api`
   - **Terminal 3 (Background Worker):** `npm run dev:worker`
   - **Terminal 4 (Next.js Web):** `npm run dev:web`
5. Open:
   - Web App: `http://localhost:3000`
   - API Base: `http://localhost:4000/api/v1`
   - Swagger Docs: `http://localhost:4000/api/docs`

---

## Seeded Evaluation Accounts

- **Apex Cloud Systems (IT & Software, USD):** `owner@apexcloud.io` / `ZaraDemo!2026`
- **Horizon Builders Ltd (Construction, INR + GST):** `owner@horizonbuilders.in` / `ZaraDemo!2026`
- **Multi-Organization Switcher User:** `alex@apexcloud.io` / `ZaraDemo!2026`
- **External Customer Portal:** `client@northstar.io` / `ZaraDemo!2026`
- **Partner Vendor Portal:** `vendor@cloudops.io` / `ZaraDemo!2026`
- **Platform Super Admin:** `superadmin@zaracrm.io` / `ZaraAdmin!2026`

