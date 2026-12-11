# ZARA CRM — System Architecture

## 1. Monorepo Layout

- `apps/web`: Next.js App Router (Strict TypeScript, Tailwind CSS, TanStack Query, Zustand, React Hook Form + Zod, Recharts, Socket.IO Client).
- `apps/api`: NestJS REST API (`/api/v1`), Swagger (`/api/docs`), Prisma ORM, Socket.IO WebSocket Gateway, RBAC & Tenant Guards, AI Orchestrator.
- `apps/worker`: Standalone BullMQ / PostgreSQL durable background worker handling async email delivery, overdue invoice sweeps, commitment reminders, and scheduled jobs.
- `packages/config`: Canonical ZARA CRM design tokens (`#111827`, `#172554`, `#7C3AED`, `#4F46E5`, `#FFFFFF`, `#F8FAFC`, `#E2E8F0`) and responsive breakpoints.
- `packages/shared-types`: API response envelopes, RBAC permission keys, 14 system role definitions, Socket.IO event constants, 12 Industry DNA packs, and SaaS subscription tiers.
- `packages/validation`: Shared Zod schemas imported by both frontend forms and backend `ZodValidationPipe`.

---

## 2. Multi-Tenant Data Isolation Flow

1. **Authentication (`JwtAuthGuard`):** Validates short-lived Bearer JWT and confirms active non-revoked `Session` in PostgreSQL.
2. **Tenant & RBAC Validation (`TenantRbacGuard`):** Reads `X-Organization-Id`, verifies active `OrganizationMembership`, confirms `Organization.status === 'ACTIVE'`, checks `@RequirePermissions(...)`, and computes effective record scope (`ALL`, `BRANCH`, `DEPARTMENT`, `OWN`).
3. **Database Layer (`PrismaService.withTenantContext`):** Opens an interactive PostgreSQL transaction and binds `SET LOCAL app.current_organization_id = '<uuid>'`, activating PostgreSQL Row-Level Security (`FORCE ROW LEVEL SECURITY`) policies on tenant-owned tables.
4. **Real-Time Socket Isolation (`RealtimeGateway`):** Authenticates JWT during WebSocket handshake and validates `OrganizationMembership` before allowing clients into `org:<organizationId>` rooms.

---

## 3. Queue & Storage Adaptability

- **Queues (`QueueService`):** Uses Redis + BullMQ (`REDIS_ENABLED=true`) in containerized/cloud deployments, with an automatic PostgreSQL `scheduled_jobs` durable poller (`REDIS_ENABLED=false`) when Redis is absent in local development.
- **Storage (`StorageService`):** Uploads to AWS S3 (`STORAGE_DRIVER=s3`) with pre-signed URLs in production, or tenant-partitioned local disk (`./storage/<orgId>/`) with HMAC-SHA256 expiring signed download URLs locally.

