# ZARA CRM — REST API & Real-Time Documentation

- **Base URL:** `/api/v1`
- **Interactive Swagger / OpenAPI:** `/api/docs`
- **Required Headers (Tenant-Scoped Routes):**
  - `Authorization: Bearer <accessToken>`
  - `X-Organization-Id: <organizationUuid>`

## Standard Response Envelopes

### Success
```json
{
  "success": true,
  "message": "Record retrieved successfully",
  "data": {},
  "meta": {}
}
```

### Error
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "email", "message": "Valid email required" }]
}
```

---

## Endpoint Groups

- **Auth (`/auth/*`):** `POST /register`, `POST /verify-email`, `POST /login`, `POST /refresh`, `POST /logout`, `POST /logout-all`, `POST /forgot-password`, `POST /reset-password`, `POST /mfa/setup`, `POST /mfa/verify`, `POST /mfa/disable`, `GET /sessions`, `DELETE /sessions/:id`, `GET /me`
- **Organizations (`/organizations/*`):** `GET /`, `POST /`, `POST /invitations/accept`, `GET /:id`, `PATCH /:id`, `GET /:id/members`, `POST /:id/invitations`, `POST /:id/branches`, `POST /:id/departments`, `GET /:id/roles`, `POST /:id/roles`, `PATCH /:id/members/:membershipId/role`, `POST /:id/support-access`, `GET /:id/audit-logs`
- **Dashboard (`/dashboard/*`):** `GET /overview`, `GET /layout`, `PATCH /layout`
- **Leads (`/leads/*`):** `GET /`, `POST /`, `POST /import`, `POST /bulk`, `GET /:id`, `PATCH /:id`, `POST /:id/activities`, `POST /:id/convert`, `DELETE /:id`
- **Customers (`/customers/*`):** `GET /`, `POST /`, `POST /contacts`, `GET /:id`, `PATCH /:id`, `GET /:id/timeline`, `GET /:id/relationships`, `POST /:id/relationships`, `GET /:id/health`, `POST /:id/notes`, `POST /:id/interactions`, `DELETE /:id`
- **Sales (`/pipelines`, `/opportunities`, `/quotations`, `/products`, `/services`, `/sales/forecast`):** Full pipeline, stage transition, quotation, discount approval, and forecast endpoints
- **Marketing (`/marketing/*`, `/public/forms/:slug/submit`):** Campaigns, lead capture forms, landing pages, referrals, loyalty
- **Support (`/tickets/*`, `/knowledge-base`, `/sla-policies`):** Ticket creation, assignment, escalation, resolution, comments, KB
- **Tasks & Calendar (`/tasks/*`, `/projects`, `/calendar/appointments`, `/calendar/meetings`):** Tasks, subtasks, dependencies, workload, appointments, meeting notes
- **Finance (`/invoices`, `/invoices/:id/payments`, `/invoices/:id/credit-notes`, `/payments`, `/finance/taxes`, `/finance/reports`):** Multi-currency invoicing, configurable tax/GST, atomic payments, credit notes
- **Documents & Storage (`/documents/*`, `/contracts/*`, `/storage/upload`, `/storage/signed-url/:fileId`):** Versioned uploads and HMAC expiring signed URLs
- **Communications (`/communications/*`):** Multi-channel inbox, templates, call logs
- **Inventory (`/inventory/*`):** Warehouses, products, atomic stock movements, suppliers, orders
- **Reports (`/reports/overview`, `/reports/custom`):** Standard BI reports and custom query builder
- **Workflows & Time Machine (`/workflows/*`):** Rules CRUD, activate/deactivate, test mode, execute, replay, rollback
- **Zara AI (`/ai/*`):** `POST /chat`, `POST /customer-summary`, `POST /lead-insights`, `POST /business-insights`, `POST /report-generation`, `POST /draft`, `POST /reindex`, `GET /usage`, `POST /providers`
- **Signature Intelligence:** `/business-twin/*`, `/simulations/*`, `/commitments/*`, `/friction/*`, `/privacy/*`, `/decisions/*`, `/intelligence/memory-graph/:customerId`, `/intelligence/effort-and-health`, `/intelligence/handovers`, `/intelligence/revenue-leakage/scan`
- **Industry DNA & Integrations:** `/industry/*`, `/integrations/*`
- **Portals, Subscriptions & Platform Admin:** `/portal/customer/*`, `/portal/partner/*`, `/subscriptions/*`, `/admin/*`

## Socket.IO Events

Authenticated via JWT + verified membership room `org:<organizationId>`:
`lead.created`, `lead.assigned`, `customer.updated`, `deal.stage_changed`, `task.assigned`, `task.completed`, `ticket.created`, `ticket.escalated`, `invoice.paid`, `commitment.overdue`, `workflow.completed`, `notification.created`.

