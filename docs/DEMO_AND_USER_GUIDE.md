# ZYRA CRM — Complete Team Demo & User Documentation

> **Brand Identity:** Obsidian Charcoal, Champagne Gold & Emerald Enterprise Theme  
> **Product Vision:** *One Platform. Every Business. Infinite Possibilities.*  
> **Live Website:** `https://zyra-crm-ten.vercel.app`  
> **Live Backend API & Swagger Docs:** `https://crm-ypf4.onrender.com/api/v1` · `https://crm-ypf4.onrender.com/api/docs`  
> **Local Development URL (when running on laptop):** `http://localhost:3000`

---

## 1. Quick Start for Demo & Evaluation

### A. Before Starting Your Live Team Demo
- **First Load Tip (Free Cloud Hosting):** On the live Render free plan, if nobody opens the app for ~15 minutes, the backend pauses to save energy. **Open `https://zyra-crm-ten.vercel.app` 1 minute before your meeting** and sign in once—after that initial ~30–45 second wake-up, every module responds quickly.
- **One-Time Mail Setup (For Sending Real Live Emails on Render Free Hosting):** Out of the box, ZYRA logs outgoing emails in the **Mail Delivery Outbox** (`/integrations` and `/admin`). Because Render Free web services block outbound TCP SMTP ports `465`/`587`, ZYRA supports **HTTPS Port 443 Cloud Email APIs (Brevo API & Resend API)** in addition to custom SMTP:
  - **All-Companies Global Mail (Recommended — 2 Minutes):** Sign in as `superadmin@zyracrm.io` → **Super Admin Console** (`/admin` → **Platform Mail** tab) → select **Brevo API (Free Cloud)**, enter your verified Gmail address & free Brevo v3 API key (`xkeysib-...`), and click **Save Platform Mail Settings** & **Test**. Every company (`Apex Cloud`, `Horizon Builders`), signup verification, password reset, report email, invoice, quote, and campaign will immediately send live emails!
  - **Per-Company Mail Override:** Sign in as an Organization Owner → **Integrations** (`/integrations` → **Configure Live Mail**) → connect **Brevo API**, **Resend API**, or custom **SMTP** (for local PC or paid hosting).
- **Seeded Evaluation Logins — Each Login's Purpose & When to Use It:**

> Quick-fill buttons for all **6 accounts** appear right on the `/login` screen (click any card to auto-fill credentials):

| Account & Name | Email & Password | System Role & Scope | Company Workspace(s) | Exact Purpose & What You Should Show With This Login |
|---|---|---|---|---|
| **1. Apex Owner**<br>*(Elena Vance)* | `owner@apexcloud.io`<br>`ZyraDemo!2026` | **Organization Owner**<br>(`ALL` records + Billing) | **Apex Cloud Systems**<br>(`IT_SOFTWARE` · USD · New York HQ & London Hub) | **Purpose:** Full boss/administrator view of an IT SaaS company.<br>**Can do:** Access every module, approve quotes/discounts, configure Industry DNA, invite employees, create custom roles, view SaaS subscription billing, enable 2FA, and run all 13 Zyra Intelligence features.<br>**Demo use:** Main full-feature walkthrough. |
| **2. Multi-Org Manager**<br>*(Alex Mercer)* | `alex@apexcloud.io`<br>`ZyraDemo!2026` | **Sales Manager**<br>(`DEPARTMENT` scope; no SaaS Billing or Super Admin) | **Apex Cloud Systems** (USA · USD)<br>**AND**<br>**Horizon Builders Ltd** (India · INR) | **Purpose:** Demonstrates **Multi-Company Switching & Strict Tenant Isolation** under one login.<br>**Can do:** Manage pipelines, leads, customers, discount approvals, tasks, calendar, comms, Zyra AI, and Signature Intelligence—strictly isolated per selected company.<br>**Demo use:** Click the **top-bar Organization Switcher** to switch between US IT (`$`) and India Construction (`₹` + GST) live! |
| **3. Horizon Owner**<br>*(Rohan Sharma)* | `owner@horizonbuilders.in`<br>`ZyraDemo!2026` | **Organization Owner**<br>(`ALL` records + Billing) | **Horizon Builders Ltd**<br>(`CONSTRUCTION` · `₹` INR · Mumbai Western HQ) | **Purpose:** Shows how the exact same platform adapts to a completely different industry & country.<br>**Can do:** Full owner control over Construction tender pipelines (*Site Survey → BOQ → Tender → Mobilization*), open Opportunities, Tasks, Tickets, Campaigns, Promise Tracker commitments, Email Comms, and **India GST 18% (`CGST + SGST`)** invoices (`HB-INV-2026-01`). Cannot see Apex Cloud data.<br>**Demo use:** Showcase Construction Industry DNA & India GST billing. |
| **4. External Customer**<br>*(Marcus Sterling)* | `client@northstar.io`<br>`ZyraDemo!2026` | **External Customer**<br>(`OWN` scope · `portal:customer` only) | **Northstar Health Systems**<br>(Client of Apex Cloud Systems) | **Purpose:** Secure **Customer Self-Service Portal** (`/portal`).<br>**Can do:** Automatically opens `/portal` only. Can view & approve quotes, check invoices, track promises committed to them, and open support tickets.<br>**Blocked from:** All internal CRM tabs, leads, other customers, finance ledger, and company settings. |
| **5. Partner / Vendor**<br>*(Priya Nair)* | `vendor@cloudops.io`<br>`ZyraDemo!2026` | **Partner / Vendor**<br>(`OWN` scope · `portal:partner` only) | **CloudOps Supply Partner**<br>(Vendor of Apex Cloud Systems) | **Purpose:** Restricted **Partner & Fulfillment Portal** (`/partner-portal`).<br>**Can do:** Automatically opens `/partner-portal` only. Views only fulfillment/supply orders assigned to them and updates order status to **`SHIPPED`** or **`DELIVERED`**.<br>**Blocked from:** Internal customer CRM, sales deals, and unrelated orders. |
| **6. Platform Super Admin**<br>*(Zyra Platform Admin)* | `superadmin@zyracrm.io`<br>`ZyraAdmin!2026` | **Platform Super Admin**<br>(`platform:admin` only) | **Global SaaS Platform Console** (`/admin`) | **Purpose:** SaaS operator governance panel for the software provider.<br>**Can do:** View registered companies, active/suspended org controls, Sandbox MRR, global AI token metering, and global Feature Flags.<br>**Privacy rule:** Does **not** get implicit access to read any tenant company's private leads, deals, or customer data. |

### B. All 14 Built-In Team Roles (For Real Company Operations)

When your company invites real employees via **Org, Roles & Security (`/settings/organization` → Employees & Invitations)**, you can assign any of these **14 built-in roles**—or create **custom roles** with any combination of permissions:

| Role Name | Record Access Scope | Purpose in Daily Operations |
|---|---|---|
| **Platform Super Admin** | Platform-level | Manages platform health, tenant lifecycle (activate/suspend), plans & feature flags (isolated from tenant CRM content). |
| **Organization Owner** | All Org Records | Full control over every CRM module, organization structure, roles, Industry DNA, and SaaS Subscription billing. |
| **Organization Admin** | All Org Records | Full operational management across modules and employees (everything except SaaS billing management). |
| **Department Manager** | Assigned Department | Oversees team leads, customers, deals, tasks, calendar, comms, reports, and Zyra AI within their department. |
| **Sales Manager** | Assigned Department | Manages sales pipelines, leads, customers, quotations, **discount approvals**, documents, and sales reports. |
| **Sales Executive** | Own Assigned Records | Handles their own leads, customers, deals, quotations, tasks, calendar, customer communications, and BI reports. |
| **Marketing Manager** | All Org Records | Runs campaigns, public lead-capture forms, leads, attribution analytics, privacy consents, and customer outreach. |
| **Support Executive** | All Org Records | Manages helpdesk tickets, SLA escalations, Knowledge Base articles, tasks, customer replies, and BI reports. |
| **Finance Manager** | All Org Records | Manages invoices, payments, taxes/India GST, discount approvals, financial documents, and revenue exports. |
| **HR / Team Manager** | All Org Records | Handles employee invitations, directory, role assignments, team workload/tasks, audit logs, and continuity/reports. |
| **Employee** | Own Assigned Records | Everyday team member with access to assigned tasks, calendar, BI reports, customer communications, and AI assistant. |
| **Read-Only Viewer** | All Org Records (View Only) | Auditors, advisors, or executives who need visibility across dashboards & reports without edit/delete rights. |
| **External Customer** | Own Portal Records | Logs directly into **Customer Portal (`/portal`)** to view/approve quotes, view invoices, track promises & open tickets. |
| **Partner / Vendor** | Own Assigned Orders | Logs directly into **Partner Portal (`/partner-portal`)** to view assigned orders and update shipping/delivery progress. |

> **Registering a Brand-New Company:** Anyone without a demo account can also click **Register Organization** (`/register`) to create a fresh login, verify email, complete `/onboarding` (choose Industry DNA, currency, branches), and become **Organization Owner** of their own brand-new isolated workspace.

---

## 2. Workspace Navigation & Built-In Productivity Bar

Across every authenticated screen (`AppShell`), your team has:
1. **Collapsible Left Sidebar:** Organized into **Overview**, **Core CRM**, **Operations**, **Zyra Signature Suite**, and **Platform & Settings**. Dynamically adapts labels based on your company's selected **Industry DNA** (e.g., *Account / Lead* vs. *Buyer / Property Enquiry*) and hides modules disabled for that role or industry.
2. **Universal Search & Command Center (`Ctrl + K` / `Cmd + K`):** Search across **Leads, Customers, Opportunities, Tasks, Support Tickets, and Invoices** from anywhere in one shortcut, or jump straight to key creation workflows.
3. **Top-Bar Organization Switcher:** Switch between completely isolated companies (if invited to multiple organizations) or click **`+ Create New Organization`** (`/onboarding`).
4. **Real-Time Notifications (Bell Icon):** Powered by Socket.IO tenant-isolated rooms (`lead.created`, `deal.stage_changed`, `task.assigned`, `ticket.created`, `ticket.escalated`, `invoice.paid`, `workflow.completed`, `commitment.overdue`, etc.) with unread counter and **Mark all read**.
5. **Light / Dark Theme Switcher:** Toggles crisp enterprise Light and Dark modes.

---

## 3. Complete End-to-End Business Workflow

This is how every module connects as one unified business operating system:

```text
[1. Register & Industry DNA Onboarding] (/register -> /onboarding)
        │  Select 1 of 12 industries -> auto-loads terminology, stages, fields & workflows
        ▼
[2. Lead Capture & Qualification] (/marketing -> /leads)
        │  Capture via public forms / CSV / manual -> score & track -> 1-Click Convert
        ▼
[3. Customer 360° Workspace] (/customers -> /customers/[id])
        │  Contacts, interactions, LTV, AI Brief, Memory Graph, Health & Effort Scores
        ▼
[4. Sales Pipeline & Quotations] (/sales)
        │  Move deals across Kanban stages -> Create Quotation -> Approve / Decline
        ▼
[5. Invoicing, Taxes / India GST & Payments] (/finance)
        │  Generate invoice (Standard or CGST/SGST/IGST) -> Record full/partial payments
        ▼
[6. Delivery, Support, Docs, Comms & Inventory]
        │  Tasks (/tasks), Calendar (/calendar), Support & KB (/support),
        │  Documents (/documents), Inbox (/communications), Stock Orders (/inventory)
        ▼
[7. Automation & Zyra Intelligence Suite]
        │  No-Code Workflows + Time Machine (/workflows), Zyra AI (/ai),
        │  Business Twin, Promise Tracker, Friction Radar, What-If Lab,
        │  Revenue Leakage, Knowledge Continuity, Trust Passport, Decision Journal
        ▼
[8. External Portals, Reports & Governance]
           Customer Portal (/portal), Partner Portal (/partner-portal),
           Reports (/reports), Org & 2FA Security (/settings/organization), Super Admin (/admin)
```

---

## 4. Complete Module-by-Module Guide (Features & How to Use)

### Authentication & Multi-Tenant Onboarding
- **Routes:** `/login`, `/register`, `/forgot-password`, `/reset-password`, `/onboarding`
- **Features:** Argon2id password hashing, email verification, password recovery, optional TOTP Two-Factor Authentication (2FA), JWT refresh-token rotation with reuse detection, multi-device session revocation.
- **How to Use:**
  1. Click **Register Organization** on the landing page (`/`) or **Sign In** (`/login`).
  2. During `/onboarding`, enter company details, choose **Industry DNA** (12 packs), company size, country, timezone, and currency (`USD`, `EUR`, `GBP`, `INR`, `AED`, `SGD`, `CAD`, `AUD`).
  3. ZYRA automatically provisions branches, departments, pipeline stages, custom fields, and default automation rules.

---

### Module 01 — Executive Command Dashboard (`/dashboard`)
- **Features:**
  - Real PostgreSQL KPIs: **Total Collected Revenue**, **Sales Pipeline Value**, **Customers & Retention**, **Leads & Conversion**, **Outstanding Invoices**, **Tasks & Overdue**, **Employee Productivity**, **Monthly Revenue**.
  - Interactive Recharts charts: **Billed vs. Collected Revenue** and **Open Pipeline by Stage**.
  - **Recent CRM Activity Stream**.
  - **Customizable Widget Layout:** Reorder/toggle widgets and save per user (`Customize Executive Dashboard`), plus **Export Report**.
- **How to Use:** Filter or review KPIs immediately after recording a payment or closing a deal—the numbers update directly from live database tables.

---

### Module 02 — Lead Management (`/leads`)
- **Features:**
  - **3 Views:** Switch seamlessly between **Table**, **Kanban** (statuses: `New`, `Contacted`, `Qualified`, `Proposal`, `Negotiation`, `Converted`, `Lost`), and **List**.
  - **CSV Lead Import** (`Import Leads from CSV`), duplicate checking, source tracking, lead scoring, follow-up activity logging, bulk delete, and **1-Click Convert Lead to Customer**.
- **How to Use:**
  1. Click **Create New Lead** (or import CSV).
  2. Click a lead to view details, add follow-up call outcomes/notes, or click **Convert to Customer**—which turns the prospect into a full Customer 360 record.

---

### Module 03 — Customer & Contact Management (`/customers` & `/customers/[id]`)
- **Features:**
  - Individual & business customer directory with search, health status badges (`HEALTHY`, `Needs Attention`, `AT_RISK`), and Lifetime Value (LTV).
  - **Customer 360° Page (`/customers/[id]`):**
    - Top actions: **Zyra AI Brief** (on-demand factual summary + churn/growth outlook) and **Recalculate Health**.
    - **4 Tabs:** **360° Overview** (linked Deals, Invoices, Support Tickets, Commitments), **Memory Graph** (Signature Feature), **Contacts** (multiple stakeholders per company), and **Interactions & Notes** (log Email/Call/Meeting notes with sentiment tracking).
- **How to Use:** Open any customer (e.g., *Northstar Health Systems*), click **Memory Graph** to inspect connected entities, or click **Zyra AI Brief** before a client call.

---

### Module 04 — Sales & Opportunity Management (`/sales`)
- **Features:**
  - **3 Tabs:** **Kanban Pipeline**, **Quotations & Approvals**, and **Forecast & Win/Loss**.
  - Weighted sales forecast calculation, win rate tracking, deal probability stages, discount approval workflow, **Send Email** on any Quotation directly to the customer, and **1-Click Convert Quotation to Invoice**.
- **How to Use:**
  1. Create an opportunity in **Kanban Pipeline** and advance deals across stages.
  2. Open **Create Quotation**, pick a customer, add items/discounts, and generate a formal quote.
  3. In **Quotations & Approvals**, authorized managers click **Approve**, click **Email Quote** to send directly to the client, or click **Convert to Invoice** to hand off straight to `/finance`.

---

### Module 05 — Marketing & Lead Generation (`/marketing`)
- **Features:**
  - **Campaigns:** Multi-channel campaign tracking (Email/SMS/Referral/Loyalty) with budget/ROI tracking. Launching an Email campaign dispatches real emails to opted-in Leads & Customers while respecting **Customer Trust Passport** consent opt-outs.
  - **Public Lead Capture Forms + Live Form Tester:** Create embeddable public enquiry forms and test live submissions directly from the UI to create CRM Leads immediately.
  - **Landing Pages & Referral Programs:** Publish branded campaign landing pages and manage referral reward codes.

---

### Module 06 — Customer Support & Helpdesk (`/support`)
- **Features:**
  - **2 Tabs:** **Support Tickets** (with status filter & Customer picker) and searchable **Knowledge Base (KB)**.
  - **Ticket Detail & Replies Drawer:** Click any ticket or **Replies** to post **Customer Replies** or **Internal Notes**, trigger **Escalate** on SLA breaches, or **Resolve**.
  - Self-service **Knowledge Base Article** publishing with category filters.

---

### Module 07 — Workflow Automation & Time Machine (`/workflows`)
- **Features:**
  - Visual no-code **Trigger + Action** rule builder (triggers such as `RECORD_CREATED`, status changes, overdue invoices, ticket escalations; actions such as `CREATE_TASK`, `SEND_EMAIL`, `SEND_NOTIFICATION`, webhook trigger).
  - Toggle workflows Active/Inactive, run **Test Mode**, inspect detailed **Execution Logs** per run, and prevent infinite loops.
  - Includes **Signature Feature #08: Workflow Time Machine** (detailed in Section 5).
- **How to Use:** Click **Create No-Code Automation Workflow**, choose trigger + entity + action title, save, run **Test**, or click **Time Machine** to replay historical events safely in sandbox mode.

---

### Module 08 — Zyra AI Intelligence (`/ai`)
- **Features:**
  - **Natural-Language CRM Q&A:** Ask business questions in plain English (e.g., *"Which customers are at risk?"*, *"Summarize overdue follow-ups"*).
  - **RAG Vector Search & Re-indexing:** Click **Re-index Workspace** to refresh embeddings across tenant records.
  - **Strict Permission & Fact Rules:** Only retrieves records the logged-in user is authorized to see, provides record citations, separates **Facts** from **Predictions**, and applies prompt-injection protection.
  - **Email & Proposal Drafter** + **AI Request Metering** (tracks token & provider usage). Works with OpenAI/Gemini/Anthropic when keys are configured, or runs deterministically out-of-the-box without requiring paid LLM keys.

---

### Module 09 — Tasks & Team Productivity (`/tasks`)
- **Features:**
  - **4 Views:** **List**, **Kanban**, **Timeline / Calendar**, and **Team Workload**.
  - Team member assignment directly inside **New Task** or Task Details, interactive **Task Comments** thread, priority levels, due dates, and one-click completion (`DONE`).

---

### Module 10 — Finance, Billing & Taxes (`/finance`)
- **Features:**
  - KPI strip: **Total Billed**, **Total Collected**, **Outstanding Balance**, and **Overdue Exposure** (with Collection Rate %).
  - **Configurable Global Tax & India GST Engine:** Supports **Standard Tax**, **India GST (CGST + SGST)** (splits intra-state tax cleanly), **India GST (IGST)** (inter-state), or **None**, across 8 seeded currencies.
  - **Email Invoice to Customer:** One-click **Email** button renders an itemized HTML invoice (including CGST/SGST/IGST tax summary) and sends via org/platform SMTP.
  - **Immutable Financial Payment Ledger:** Record full or partial payments via **Record Payment** without overwriting historical transaction records.

---

### Module 11 — Reports & Business Intelligence (`/reports`)
- **Features:**
  - **Available across every internal role** (Owners, Managers, Sales Execs, Support Execs, Finance, HR, Employees, and Read-Only Viewers) respecting record ownership and tenant scope.
  - **Global Report Filters:** Filter all dashboards by **Start Date**, **End Date**, **Department**, and **Branch**.
  - **6 Interactive BI Tabs with Recharts Visuals:** **Executive Overview**, **Sales & Pipeline**, **Marketing ROI**, **Finance & Overdue**, **Support & Workflows**, and **Custom Report Builder**.
  - **Custom Report Builder:** Pick any of 9 CRM modules (`Leads`, `Customers`, `Opportunities`, `Invoices`, `Payments`, `Support Tickets`, `Tasks`, `Campaigns`, `Commitments`), toggle custom columns (clean human-readable fields, no raw UUID noise), export **CSV**, export **Excel (`.xls`)**, **Print / Save PDF**, or click **Email Report** to send formatted analytics straight to stakeholders.

---

### Module 12 — Calendar & Appointments (`/calendar`)
- **Features:** **DAY**, **WEEK**, and **MONTH** views for scheduling customer consultations, QBRs, and internal meetings with location or video meeting links.

---

### Module 13 — Documents & Contracts (`/documents`)
- **Features:**
  - **Document Vault** with folder organization (e.g., `Contracts`, `KYC`) and versioned files.
  - **HMAC-Signed Expiring Download URLs** (prevents unauthorized URL sharing or tampering).
  - **Active Contracts** expiry & tracking view.

---

### Module 14 — Unified Communication Hub (`/communications`)
- **Features:**
  - Central inbox across **Email, WhatsApp, SMS, and Call Logs**, plus internal team notes inside conversation threads.
  - Enter a **Recipient Email** directly when creating threads (or auto-link to a customer email), update conversation status (`OPEN` / `ASSIGNED` / `RESOLVED`), and view real SMTP delivery statuses (`SENT` / `QUEUED` / `AWAITING_PROVIDER_CONFIG`) tied to the **Mail Delivery Outbox**.

---

### Module 15 — Customer & Partner Portals (`/portal` & `/partner-portal`)
- **Customer Portal (`/portal`):** Dedicated 4-tab portal (**Quotations**, **Invoices, Payments & Promises**, **Support Tickets**, **Documents & Feedback**) where external clients approve or **Decline** quotations, check invoices & payments, track commitments, submit support tickets, download signed documents, and rate **CSAT Feedback**.
- **Partner / Vendor Portal (`/partner-portal`):** Restricted vendor interface showing assigned **Fulfillment Sales Orders** (`SHIPPED` / `DELIVERED` updates) alongside **Linked Supplier Accounts & Purchase Orders**.

---

### Module 16 — Organization, Industry DNA, Billing & Super Admin
- **Org, Roles & Security (`/settings/organization`):**
  - **5 Tabs:** **Company, Branches & Departments** (update company profile, currency & India GSTIN + add offices/depts + **Configure Department Side Menus** with role-focused presets or per-module checkboxes so each department only sees the sidebar modules they use), **Employees & Invitations** (**Create User Directly** with name/email/initial password/role/branch/dept OR send email invites, copy offline invite tokens, assign member departments & roles), **Roles & Custom Permissions** (14 built-in system roles + custom role builder), **2FA & Sessions** (setup Authenticator QR TOTP & click **Logout All Devices**), and **Audit Logs** (full immutable security audit trail).
- **Industry DNA (`/settings/industry`):** Re-configure industry template, customize terminology labels, toggle modules, and add custom fields dynamically.
- **SaaS Subscription (`/settings/billing`):** Live usage metering (active users, lead capacity, AI tokens) across `Starter`, `Growth`, `Professional`, and `Enterprise` tiers (sandbox billing mode).
- **Platform Super Admin (`/admin`):** Available to `superadmin@zyracrm.io` — monitors registered orgs, active/suspended tenants, SaaS MRR, platform **User Directory** (**Create User** across any tenant/role + suspend/reactivate), **Global Mail Relay & Delivery Logs**, AI usage, and Feature Flags while keeping tenant business records strictly private.

---

### Module 17 — Inventory & Order Management (`/inventory`)
- **Features:** Product & service catalog, SKU codes, unit/cost prices, warehouse stock quantities, atomic **INBOUND / OUTBOUND** stock adjustments, automatic **Reorder Alerts**, **Suppliers & Purchase Orders**, and **Create Sales Order** (with optional assignment to a **Partner Vendor** for Portal fulfillment). Can be turned off via Industry DNA for service-only companies.

---

### Module 18 — Integrations & Developer Platform (`/integrations`)
- **Features:**
  - **Email SMTP & Live Mail Outbox:** Configure company SMTP (`Host`, `Port`, `TLS`, `User`, `Password`, `From Email`), run **Send Test Email**, and inspect live mail delivery logs (`SENT`, `AWAITING_CONFIG`, `FAILED`).
  - Configure third-party integration adapters in sandbox or live mode.
  - **API Keys:** Generate and revoke scoped REST API keys (e.g., `ERP Sync`).
  - **Outgoing Webhooks:** Register endpoints and test **HMAC-SHA256 webhook signatures**.
  - Full interactive Swagger / OpenAPI docs at `/api/docs`.

---

## 5. What Makes ZYRA CRM Different From Other CRMs?

Most CRM platforms (like basic HubSpot, Salesforce Starter, Pipedrive, or Zoho CRM) act as passive databases: they store names, deals, and tickets, but **they don't warn you when promises are broken, money is quietly leaking, employees are about to leave with client knowledge, or two branches/companies need strict database-level separation.**

Here is what sets **ZYRA CRM** apart across **Platform Architecture + 13 Signature Modules**:

| Area | Traditional CRMs | ZYRA CRM Difference |
|---|---|---|
| **Industry Fit** | Force every business (Construction, IT, Healthcare) into generic "Leads & Deals" screens, or sell 10 separate apps. | **1. Zyra Industry DNA (`/settings/industry`):** One unified engine with **12 pre-built industry packs** that transform labels, pipelines, fields, widgets & workflows automatically. |
| **Operational Visibility** | Static dashboards showing only past charts. | **2. Zyra Business Twin (`/intelligence/business-twin`):** Live digital twin linking Customers, Pipeline, Revenue, Employees, Tasks & Tickets with an interactive scenario simulator. |
| **Financial Safety of Testing Ideas** | Spreadsheets offline—or risky edits on live data. | **3. Zyra What-If Lab (`/intelligence/what-if`):** Safely simulate pricing changes, ad spend, hiring, retention & opex shifts completely isolated from real accounting records. |
| **Customer Commitments** | Promises buried in emails or sticky notes until a client gets angry. | **4. Zyra Promise Tracker (`/intelligence/promises`):** Dedicated tracking for every delivery, callback, proposal & refund promise—measures employee fulfilment % and triggers overdue alerts & escalations. |
| **Relationship Context** | Contacts, invoices, tickets & chats sit in separate disconnected tabs. | **5. Zyra Customer Memory Graph (`/customers/[id]` → Memory Graph tab):** Interactive visual graph connecting customers, contacts, deals, projects, invoices, tickets & commitments under strict RBAC permissions. |
| **Bottleneck Detection** | Managers notice bottlenecks only after deals go cold or clients churn. | **6. Zyra Business Friction Radar (`/intelligence/friction-radar`):** Click **Scan Workspace** to auto-detect stagnant deals, delayed leads, escalated tickets, overdue invoices & bottlenecks, then convert any alert into an actionable task. |
| **Customer Friction Scoring** | Only track basic ticket count or CSAT after complaints happen. | **7. Zyra Customer Effort Meter (`/intelligence/health-effort`):** Transparent, auditable effort formula (`10 + 8*hops + 12*repeats + 14*reopens`) exposing unnecessary handoffs and reopened issues. |
| **Account Health** | Subjective red/yellow/green tags entered manually by reps. | **8. Zyra Relationship Health Index (`/intelligence/health-effort` & Customer 360):** Real-time 0–100 score (`HEALTHY`, `Needs Attention`, `AT_RISK`) computed from engagement, payments, support friction & promise fulfilment. |
| **Revenue Recovery** | Unbilled work and abandoned quotes silently fall through the cracks. | **9. Zyra Revenue Leakage Detector (`/intelligence/revenue-leakage`):** Read-only scan calculating total dollar/rupee exposure across unpaid invoices, unbilled completed work, expiring contracts & abandoned quotes without touching accounting records. |
| **Employee Turnover Protection** | When a key rep leaves, years of client context vanish with them. | **10. Zyra Knowledge Continuity (`/intelligence/continuity`):** Generates structured customer/employee/project handover packages preserving unresolved issues, key decisions & context. |
| **Safe Workflow Debugging** | Testing a new automation rule can spam real clients with accidental emails. | **11. Zyra Workflow Time Machine (`/workflows` → Time Machine):** Inspect workflow versions and replay historical events in a safe sandbox showing before-and-after execution outcomes with zero real-customer side effects. |
| **Privacy & Compliance** | Scattered spreadsheets for GDPR/DPDP/CCPA consent & deletion requests. | **12. Zyra Customer Trust Passport (`/intelligence/trust-passport`):** Central Consent Audit Ledger (date, source, purpose) + end-to-end Data Subject Access/Export/Erasure request workflow. |
| **Executive Memory** | Companies forget *why* big pricing or onboarding decisions were made 6 months later. | **13. Zyra Decision Journal (`/intelligence/decisions`):** Records business context, alternatives considered & expected results, then tracks **Actual Outcome & Lessons Learned** reviews over time. |
| **Multi-Company & Security** | Application-level checks only; weak isolation between branches/companies. | **PostgreSQL Row-Level Security (`app.current_organization_id`):** Enforced at the database engine itself, plus multi-org switching (`Apex Cloud USD` + `Horizon Builders INR/GST` in one login). |

---

## 6. Recommended 10-Minute Live Demo Script (For Presenting to Your Team)

Follow this exact flow during your walkthrough so your team sees how everything fits together cleanly:

1. **Minute 0–1.5 — Multi-Tenant Login & Executive Command Center:**
   - Sign in on `/login` as **`alex@apexcloud.io`** (`ZyraDemo!2026`).
   - Show `/dashboard` (live PostgreSQL KPIs & Revenue/Pipeline charts) and press **`Ctrl + K`** to demonstrate instant global search.
   - Click the **Organization Switcher** in the top bar: switch from **Apex Cloud Systems (USD, IT Software)** to **Horizon Builders Ltd (INR, Construction, India GST)**—show how terminology, currency (`$` → `₹`), customers, and invoices completely isolate and switch in real time! Switch back to Apex Cloud Systems.
2. **Minute 1.5–3.5 — Core CRM Revenue Cycle (Lead → Customer → Deal → Invoice):**
   - Open `/leads` → toggle **Table / Kanban / List** → click a lead → show follow-ups and 1-click **Convert to Customer**.
   - Open `/customers` → click **Northstar Health Systems** → point out LTV, Health & Effort scores, click **Zyra AI Brief**, and open the **Memory Graph** tab.
   - Open `/sales` → show Kanban pipeline & **Quotations & Approvals**.
   - Open `/finance` → show **India GST (`CGST/SGST/IGST`) & Standard Tax** options + **Record Payment**.
3. **Minute 3.5–7.0 — The "Wow" Zyra Signature Suite (What Other CRMs Don't Have):**
   - Open `/intelligence/friction-radar` → click **Scan Workspace** → convert an alert into a Task with 1 click.
   - Open `/intelligence/revenue-leakage` → show hidden financial exposure across unpaid invoices & quotes.
   - Open `/intelligence/promises` → show employee promise fulfilment % and customer commitments.
   - Open `/intelligence/business-twin` & `/intelligence/what-if` → run a quick scenario simulation safely isolated from accounting.
   - Open `/intelligence/health-effort`, `/intelligence/continuity`, `/intelligence/trust-passport`, and `/intelligence/decisions` briefly to show governance, privacy & institutional memory.
4. **Minute 7.0–8.5 — Zyra AI & Workflow Time Machine:**
   - Open `/ai` → ask a natural-language question (e.g., *"Which customers are at risk and why?"*) → highlight the **cited facts vs. prediction** split.
   - Open `/workflows` → click **Time Machine** on a workflow to demonstrate safe sandbox replay before enabling live automation.
5. **Minute 8.5–10.0 — External Portals, Settings & Super Admin:**
   - Open **Org, Roles & Security** (`/settings/organization`) → show Branches, 14 RBAC Roles, and TOTP 2FA.
   - Optional: log in with **`client@northstar.io`** (`ZyraDemo!2026`) in an Incognito window to show the restricted **Customer Portal** (`/portal`), and **`superadmin@zyracrm.io`** (`ZyraAdmin!2026`) to show the **Super Admin Console** (`/admin`).

