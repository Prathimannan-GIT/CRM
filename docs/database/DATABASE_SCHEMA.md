# ZARA CRM — Database Architecture & Entity Relationship Diagram

## Design Principles

- **Database:** PostgreSQL 16+ managed via Prisma ORM (`prisma/schema.prisma`).
- **Keys:** UUID primary keys across all entities (`@db.Uuid`).
- **Tenant Scoping:** Every tenant-owned table stores `organization_id` indexed for fast tenant queries and guarded by PostgreSQL Row-Level Security (`prisma/migrations/rls-policies.sql`).
- **Financial Integrity:** Invoice payments execute inside interactive transactions creating immutable `payment_transactions` records with SHA-256 chain hashes and `credit_notes` rather than silently altering historical totals.
- **Soft Deletion:** Primary CRM entities (`organizations`, `leads`, `customers`, `opportunities`, `support_tickets`, `tasks`, `documents`) support `deleted_at` timestamps.

---

## Core Entity Relationship Overview

```mermaid
erDiagram
  ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERSHIPS : has
  USERS ||--o{ ORGANIZATION_MEMBERSHIPS : joins
  ORGANIZATION_MEMBERSHIPS ||--o{ USER_ROLE_ASSIGNMENTS : holds
  ROLES ||--o{ ROLE_PERMISSIONS : grants
  PERMISSIONS ||--o{ ROLE_PERMISSIONS : defines

  ORGANIZATIONS ||--o{ LEADS : owns
  LEADS }o--|| CUSTOMERS : converts_to
  ORGANIZATIONS ||--o{ CUSTOMERS : owns
  CUSTOMERS ||--o{ CONTACTS : has
  CUSTOMERS ||--o{ OPPORTUNITIES : drives
  PIPELINES ||--o{ PIPELINE_STAGES : contains
  OPPORTUNITIES }o--|| PIPELINE_STAGES : sits_in

  CUSTOMERS ||--o{ QUOTATIONS : receives
  QUOTATIONS ||--o{ INVOICES : generates
  INVOICES ||--o{ PAYMENT_ALLOCATIONS : settles
  PAYMENTS ||--o{ PAYMENT_ALLOCATIONS : allocates
  PAYMENTS ||--o{ PAYMENT_TRANSACTIONS : logs

  CUSTOMERS ||--o{ SUPPORT_TICKETS : raises
  CUSTOMERS ||--o{ CUSTOMER_COMMITMENTS : tracks
  CUSTOMERS ||--o{ CUSTOMER_CONSENTS : governs
  ORGANIZATIONS ||--o{ WORKFLOWS : automates
  WORKFLOWS ||--o{ WORKFLOW_EXECUTIONS : runs
```

---

## Schema Groups Implemented (`prisma/schema.prisma`)

- **Group A (Organization & Auth):** `organizations`, `organization_settings`, `organization_branches`, `departments`, `users`, `user_profiles`, `organization_memberships`, `roles`, `permissions`, `role_permissions`, `user_role_assignments`, `invitations`, `sessions`, `refresh_tokens`, `login_attempts`, `mfa_settings`, `support_access_grants`
- **Group B (CRM):** `lead_sources`, `lead_statuses`, `leads`, `lead_activities`, `lead_scores`, `customers`, `contacts`, `customer_addresses`, `customer_tags`, `customer_tag_assignments`, `customer_notes`, `customer_preferences`, `customer_relationships`, `customer_segments`, `customer_interactions`
- **Group C (Sales):** `pipelines`, `pipeline_stages`, `products`, `services`, `opportunities`, `opportunity_products`, `opportunity_activities`, `quotations`, `quotation_items`, `discount_approvals`, `sales_targets`, `sales_commissions`
- **Group D (Marketing):** `campaigns`, `campaign_audiences`, `campaign_contacts`, `campaign_events`, `marketing_forms`, `landing_pages`, `referral_programs`, `loyalty_accounts`
- **Group E (Support):** `ticket_categories`, `ticket_priorities`, `sla_policies`, `support_tickets`, `ticket_comments`, `ticket_attachments`, `ticket_assignments`, `ticket_escalations`, `knowledge_articles`, `customer_feedback`
- **Group F (Tasks & Projects):** `projects`, `project_members`, `tasks`, `subtasks`, `task_dependencies`, `task_comments`, `task_attachments`, `task_activities`, `task_reminders`
- **Group G (Finance):** `currencies`, `tax_configurations`, `invoices`, `invoice_items`, `payments`, `payment_allocations`, `credit_notes`, `recurring_invoice_schedules`, `payment_transactions`
- **Group H (Communications):** `communication_channels`, `conversations`, `conversation_participants`, `messages`, `message_attachments`, `email_templates`, `notification_templates`, `call_logs`, `communication_events`
- **Group I (Calendar & Documents):** `appointments`, `meetings`, `meeting_participants`, `meeting_notes`, `documents`, `document_versions`, `document_permissions`, `contracts`, `signature_requests`
- **Group J (Inventory):** `warehouses`, `inventory_products`, `stock_movements`, `suppliers`, `purchase_orders`, `purchase_order_items`, `sales_orders`, `sales_order_items`
- **Group K (Automation):** `workflows`, `workflow_versions`, `workflow_triggers`, `workflow_conditions`, `workflow_actions`, `workflow_executions`, `workflow_execution_logs`, `scheduled_jobs`, `webhook_endpoints`, `webhook_delivery_logs`
- **Group L (Zara Signature Suite):** `business_twin_snapshots`, `simulation_scenarios`, `simulation_assumptions`, `simulation_results`, `customer_commitments`, `commitment_events`, `customer_memory_nodes`, `customer_memory_edges`, `friction_alerts`, `friction_resolutions`, `knowledge_handover_records`, `workflow_replay_sessions`, `workflow_replay_events`, `customer_consents`, `data_subject_requests`, `revenue_leakage_alerts`, `relationship_health_scores`, `decision_journal_entries`, `decision_outcome_reviews`
- **Group M (Industry & Customization):** `industry_categories`, `industry_templates`, `industry_module_configs`, `industry_field_definitions`, `custom_modules`, `custom_fields`, `custom_field_values`, `custom_pipeline_configs`, `dashboard_layouts`, `dashboard_widgets`
- **Group N (Platform & AI):** `subscription_plans`, `subscription_features`, `subscriptions`, `billing_records`, `usage_records`, `integrations`, `integration_credentials`, `api_keys`, `audit_logs`, `system_notifications`, `file_metadata`, `ai_usage_logs`, `ai_provider_configs`, `ai_embeddings`, `platform_feature_flags`

