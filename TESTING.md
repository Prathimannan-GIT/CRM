# ZARA CRM — Testing & Quality Assurance Guide

## Test Suites

### 1. Backend Integration, Workflow & Security Suite (Jest + Supertest)
Located in `apps/api/test/crm.e2e.spec.ts`. Executes against live PostgreSQL with RLS enabled:
- Auth registration, verification, Argon2id login, refresh token rotation & reuse revocation
- Cross-tenant API rejection (`403`), role escalation blocking (`403`), Platform Super Admin isolation (`403`)
- Direct PostgreSQL Row-Level Security verification under non-superuser `zara_app`
- Signed file URL tamper rejection & Customer Portal record isolation
- Full CRM business flow: Lead -> Customer -> Opportunity -> Quotation -> Discount Approval -> Invoice (GST breakdown) -> Payment -> Executive Dashboard metrics
- Support tickets, Tasks, Workflow test mode, Zara AI citations & prompt-injection rejection, Promise Tracker, Friction Radar, Trust Passport DSR export

Run:
```bash
npm run test:api
```

### 2. Frontend Component & Form Tests (Vitest + React Testing Library)
Located in `apps/web/tests/components.test.tsx`:
```bash
npm run test:web
```

### 3. End-to-End & Responsive Breakpoint Verification (Playwright)
Located in `apps/web/tests/e2e/responsive-and-flows.spec.ts`. Verifies login, dark mode toggle, `Ctrl+K` Command Center, and zero horizontal overflow across:
- `360 x 800` (Mobile)
- `768 x 1024` (Tablet)
- `1024 x 1366` (Laptop)
- `1440 x 900` (Desktop)

Run:
```bash
npm run test:e2e
```

