# ZARA CRM — Development Roadmap & Phase Status

## Implemented Phases (Phases 0–6)

- **Phase 0 – Project Foundation:** Monorepo (`npm` workspaces), TypeScript strict mode, Tailwind + Zara design system tokens, Docker Compose, local `embedded-postgres` bootstrap, Swagger/OpenAPI.
- **Phase 1 – Auth & Multi-Tenancy:** Argon2id hashing, email verification, password reset, TOTP MFA, refresh token rotation & reuse detection, session revocation, 14 system roles + custom roles, granular permissions, PostgreSQL RLS, 14-step Industry DNA company onboarding.
- **Phase 2 – Core CRM:** Executive Dashboard (real metrics + customizable widget layout), Leads (Table/Kanban/List, import/export, duplicate detection, scoring, conversion), Customer 360° & Contacts, Sales Pipelines (drag-and-drop Kanban, quotations, discount approvals, forecasting), Tasks & Projects, Calendar & Appointments.
- **Phase 3 – Business Operations:** Marketing & Public Lead Capture Forms, Support Helpdesk & Knowledge Base, Finance & Multi-Currency/GST Invoicing + Immutable Payment Ledger + Credit Notes, Documents & Contracts (signed URLs), Unified Communication Hub, Inventory & Orders, Reports & Custom Query Builder.
- **Phase 4 – Advanced Platform:** Visual Workflow Builder, Industry DNA (12 industry packs + custom fields), Isolated Customer & Partner Portals, Integration Marketplace, API Keys & HMAC Webhooks, SaaS Subscriptions & Metering, Platform Super Admin Console.
- **Phase 5 – Zara Intelligence:** Zara AI Orchestrator (RAG + citations + prompt-injection protection) and all 13 Signature Modules (Business Twin, Promise Tracker, Customer Memory Graph, Friction Radar, What-If Lab, Customer Effort Meter, Knowledge Continuity, Workflow Time Machine, Customer Trust Passport, Industry DNA, Revenue Leakage Detector, Relationship Health Index, Decision Journal).
- **Phase 6 – Testing & Production Readiness:** Automated Jest/Supertest integration & security tests, Vitest component tests, Playwright multi-breakpoint responsive tests, AWS Terraform blueprint, GitHub Actions CI/CD, and complete documentation.

## Remaining External Provider Dependencies (Awaiting Live Credentials)

The following external integrations include full adapter frameworks, encrypted credential storage, and sandbox modes, and await live API keys before live external dispatch:
- **Email SMTP (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`)**
- **Payment Gateways (`STRIPE_SECRET_KEY`, `RAZORPAY_KEY_ID`)**
- **SMS / WhatsApp (`TWILIO_ACCOUNT_SID`, `WHATSAPP_ACCESS_TOKEN`)**
- **External LLMs (`OPENAI_API_KEY`, `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`)** — deterministic local CRM analyst & RAG runs out of the box when unset
- **S3 Object Storage (`S3_BUCKET`, `S3_ACCESS_KEY_ID`)** — secure HMAC-signed local storage active when `STORAGE_DRIVER=local`

