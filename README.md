# ZARA CRM

**One Platform. Every Business. Infinite Possibilities.**

ZARA CRM is an enterprise-grade, multi-tenant Universal Customer Relationship Management & Business Intelligence SaaS Platform built with Next.js (App Router), NestJS, TypeScript, Prisma, PostgreSQL (with Row-Level Security), Redis/BullMQ, and Socket.IO.

---

## Core Architecture & Capabilities

- **Multi-Tenant Isolation:** Every organization receives an isolated workspace enforced across NestJS RBAC guards, transaction-scoped PostgreSQL Row-Level Security (`app.current_organization_id`), HMAC-signed file downloads, and tenant-authenticated Socket.IO rooms.
- **18 Integrated Core Modules:** Executive Dashboard, Leads, Customers 360°, Sales Pipelines & Quotations, Marketing & Public Forms, Support Helpdesk & Knowledge Base, Tasks & Projects, Finance & Tax/GST Billing, Reports & BI, Calendar & Appointments, Documents & Contracts, Unified Communication Hub, Customer & Partner Portals, Organization & RBAC Settings, Inventory & Orders, Integrations & Developer Platform, SaaS Subscriptions, and Platform Super Admin Console.
- **13 Zara Signature Differentiating Modules:** Business Twin, Promise Tracker, Customer Memory Graph, Business Friction Radar, What-If Lab, Customer Effort Meter, Knowledge Continuity, Workflow Time Machine, Customer Trust Passport, Industry DNA (12 industry packs), Revenue Leakage Detector, Relationship Health Index, and Decision Journal.
- **Zara AI Intelligence:** Provider-independent AI orchestrator supporting OpenAI, Gemini, Anthropic, and deterministic local RAG vector search with prompt-injection protection, permission-aware retrieval, record citations, and token metering.

---

## Documentation Index

- [Setup & Quick Start Guide](SETUP.md)
- [Architecture Overview](docs/architecture/ARCHITECTURE.md)
- [Database Schema & ERD](docs/database/DATABASE_SCHEMA.md)
- [REST API & WebSocket Documentation](docs/api/API_DOCUMENTATION.md)
- [Security & Multi-Tenant Isolation](docs/security/SECURITY.md)
- [Deployment & AWS Infrastructure](docs/deployment/DEPLOYMENT.md)
- [Environment Variables Reference](docs/deployment/ENVIRONMENT_VARIABLES.md)
- [Testing & Quality Assurance](TESTING.md)
- [Development Roadmap](DEVELOPMENT_ROADMAP.md)

