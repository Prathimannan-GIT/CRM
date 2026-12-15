# ZARA CRM — Complete Team Demo & User Documentation

> **Product Vision:** *One Platform. Every Business. Infinite Possibilities.*  
> **Live Website:** `https://zara-crm-ten.vercel.app`  
> **Live Backend API & Swagger Docs:** `https://crm-ypf4.onrender.com/api/v1` · `https://crm-ypf4.onrender.com/api/docs`  
> **Local Development URL (when running on laptop):** `http://localhost:3000`

---

## 1. Quick Start for Demo & Evaluation

### A. Before Starting Your Live Team Demo
- **First Load Tip (Free Cloud Hosting):** On the live Render free plan, if nobody opens the app for ~15 minutes, the backend pauses to save energy. **Open `https://zara-crm-ten.vercel.app` 1 minute before your meeting** and sign in once—after that initial ~30–45 second wake-up, every module responds quickly.
- **Seeded Evaluation Logins — Each Login's Purpose & When to Use It:**

> Quick-fill buttons for accounts **1, 2, 4, 5, and 6** appear right on the `/login` screen (click any card to auto-fill credentials); account **3** (`owner@horizonbuilders.in`) can be typed manually.

| Account & Name | Email & Password | System Role & Scope | Company Workspace(s) | Exact Purpose & What You Should Show With This Login |
|---|---|---|---|---|
| **1. Apex Owner**<br>*(Elena Vance)* | `owner@apexcloud.io`<br>`ZaraDemo!2026` | **Organization Owner**<br>(`ALL` records + Billing) | **Apex Cloud Systems**<br>(`IT_SOFTWARE` · USD · New York HQ & London Hub) | **Purpose:** Full boss/administrator view of an IT SaaS company.<br>**Can do:** Access every module, approve quotes/discounts, configure Industry DNA, invite employees, create custom roles, view SaaS subscription billing, enable 2FA, and run all 13 Zara Intelligence features.<br>**Demo use:** Main full-feature walkthrough. |
| **2. Multi-Org Manager**<br>*(Alex Mercer)* | `alex@apexcloud.io`<br>`ZaraDemo!2026` | **Sales Manager**<br>(`DEPARTMENT` scope; no SaaS Billing or Super Admin) | **Apex Cloud Systems** (USA · USD)<br>**AND**<br>**Horizon Builders Ltd** (India · INR) | **Purpose:** Demonstrates **Multi-Company Switching & Strict Tenant Isolation** under one login.<br>**Can do:** Manage pipelines, leads, customers, discount approvals, tasks, calendar, comms, Zara AI, and Signature Intelligence—strictly isolated per selected company.<br>**Demo use:** Click the **top-bar Organization Switcher** to switch between US IT (`$`) and India Construction (`₹` + GST) live! |
| **3. Horizon Owner**<br>*(Rohan Sharma)* | `owner@horizonbuilders.in`<br>`ZaraDemo!2026` | **Organization Owner**<br>(`ALL` records + Billing) | **Horizon Builders Ltd**<br>(`CONSTRUCTION` · `₹` INR · Mumbai Western HQ) | **Purpose:** Shows how the exact same platform adapts to a completely different industry & country.<br>**Can do:** Full owner control over Construction tender pipelines (*Site Survey → BOQ → Tender → Mobilization*), INR inventory, and **India GST 18% (`CGST + SGST`)** invoices (`HB-INV-2026-01`). Cannot see Apex Cloud data.<br>**Demo use:** Showcase Construction Industry DNA & India GST billing. |
| **4. External Customer**<br>*(Marcus Sterling)* | `client@northstar.io`<br>`ZaraDemo!2026` | **External Customer**<br>(`OWN` scope · `portal:customer` only) | **Northstar Health Systems**<br>(Client of Apex Cloud Systems) | **Purpose:** Secure **Customer Self-Service Portal** (`/portal`).<br>**Can do:** Automatically opens `/portal` only. Can view & approve quotes, check invoices, track promises committed to them, and open support tickets.<br>**Blocked from:** All internal CRM tabs, leads, other customers, finance ledger, and company settings. |
| **5. Partner / Vendor**<br>*(Priya Nair)* | `vendor@cloudops.io`<br>`ZaraDemo!2026` | **Partner / Vendor**<br>(`OWN` scope · `portal:partner` only) | **CloudOps Supply Partner**<br>(Vendor of Apex Cloud Systems) | **Purpose:** Restricted **Partner & Fulfillment Portal** (`/partner-portal`).<br>**Can do:** Automatically opens `/partner-portal` only. Views only fulfillment/supply orders assigned to them and updates order status to **`SHIPPED`** or **`DELIVERED`**.<br>**Blocked from:** Internal customer CRM, sales deals, and unrelated orders. |
| **6. Platform Super Admin**<br>*(Zara Platform Admin)* | `superadmin@zaracrm.io`<br>`ZaraAdmin!2026` | **Platform Super Admin**<br>(`platform:admin` only) | **Global SaaS Platform Console** (`/admin`) | **Purpose:** SaaS operator governance panel for the software provider.<br>**Can do:** View registered companies, active/suspended org controls, Sandbox MRR, global AI token metering, and global Feature Flags.<br>**Privacy rule:** Does **not** get implicit access to read any tenant company's private leads, deals, or customer data. |

### B. All 14 Built-In Team Roles (For Real Company Operations)

When your company invites real employees via **Org, Roles & Security (`/settings/organization` → Employees & Invitations)**, you can assign any of these **14 built-in roles**—or create **custom roles** with any combination of permissions:

| Role Name | Record Access Scope | Purpose in Daily Operations |
|---|---|---|
| **Platform Super Admin** | Platform-level | Manages platform health, tenant lifecycle (activate/suspend), plans & feature flags (isolated from tenant CRM content). |
| **Organization Owner** | All Org Records | Full control over every CRM module, organization structure, roles, Industry DNA, and SaaS Subscription billing. |
| **Organization Admin** | All Org Records | Full operational management across modules and employees (everything except SaaS billing management). |
| **Department Manager** | Assigned Department | Oversees team leads, customers, deals, tasks, calendar, comms, reports, and Zara AI within their department. |
| **Sales Manager** | Assigned Department | Manages sales pipelines, leads, customers, quotations, **discount approvals**, documents, and sales reports. |
| **Sales Executive** | Own Assigned Records | Handles their own leads, customers, deals, quotations, tasks, calendar, and customer communications. |
| **Marketing Manager** | All Org Records | Runs campaigns, public lead-capture forms, leads, attribution analytics, privacy consents, and customer outreach. |
| **Support Executive** | All Org Records | Manages helpdesk tickets, SLA escalations, Knowledge Base articles, tasks, and customer replies. |
| **Finance Manager** | All Org Records | Manages invoices, payments, taxes/India GST, discount approvals, financial documents, and revenue exports. |
| **HR / Team Manager** | All Org Records | Handles employee invitations, directory, role assignments, team workload/tasks, audit logs, and continuity/reports. |
| **Employee** | Own Assigned Records | Everyday team member with access to assigned tasks, calendar, AI assistant, and read access to core operational context. |
| **Read-Only Viewer** | All Org Records (View Only) | Auditors, advisors, or executives who need visibility across dashboards & reports without edit/delete rights. |
| **External Customer** | Own Portal Records | Logs directly into **Customer Portal (`/portal`)** to view/approve quotes, view invoices, track promises & open tickets. |
| **Partner / Vendor** | Own Assigned Orders | Logs directly into **Partner Portal (`/partner-portal`)** to view assigned orders and update shipping/delivery progress. |

> **Registering a Brand-New Company:** Anyone without a demo account can also click **Register Organization** (`/register`) to create a fresh login, verify email, complete `/onboarding` (choose Industry DNA, currency, branches), and become **Organization Owner** of their own brand-new isolated workspace.

---

## 2. Workspace Navigation & Built-In Productivity Bar

Across every authenticated screen (`AppShell`), your team has:
1. **Collapsible Left Sidebar:** Organized into **Overview**, **Core CRM**, **Operations**, **Zara Signature Suite**, and **Platform & Settings**. Dynamically adapts labels based on your company's selected **Industry DNA** (e.g., *Account / Lead* vs. *Buyer / Property Enquiry*) and hides modules disabled for that role or industry.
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
[7. Automation & Zara Intelligence Suite]
        │  No-Code Workflows + Time Machine (/workflows), Zara AI (/ai),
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
  3. ZARA automatically provisions branches, departments, pipeline stages, custom fields, and default automation rules.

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
    - Top actions: **Zara AI Brief** (on-demand factual summary + churn/growth outlook) and **Recalculate Health**.
    - **4 Tabs:** **360° Overview** (linked Deals, Invoices, Support Tickets, Commitments), **Memory Graph** (Signature Feature), **Contacts** (multiple stakeholders per company), and **Interactions & Notes** (log Email/Call/Meeting notes with sentiment tracking).
- **How to Use:** Open any customer (e.g., *Northstar Health Systems*), click **Memory Graph** to inspect connected entities, or click **Zara AI Brief** before a client call.

---

### Module 04 — Sales & Opportunity Management (`/sales`)
- **Features:**
  - **3 Tabs:** **Kanban Pipeline**, **Quotations & Approvals**, and **Forecast & Win/Loss**.
  - Weighted sales forecast calculation, win rate tracking, deal probability stages, discount approval workflow, and quotation-to-deal linking.
- **How to Use:**
  1. Create an opportunity in **Kanban Pipeline** and advance deals across stages.
  2. Open **Create Quotation**, pick a customer, add items/discounts, and generate a formal quote.
  3. In **Quotations & Approvals**, authorized managers click **Approve** or reject, or customers approve directly inside `/portal`.

---

### Module 05 — Marketing & Lead Generation (`/marketing`)
- **Features:**
  - Multi-channel campaign tracking (Email/SMS/Referral/Loyalty) with budget tracking and **Launch Campaign**.
  - **Public Lead Capture Forms:** Create embeddable/shareable public enquiry forms that feed leads directly into `/leads`.
- **How to Use:** Click **Create Campaign** to launch marketing initiatives, or **Create Public Lead Capture Form** to capture inbound web enquiries directly into your CRM pipeline.

---

### Module 06 — Customer Support & Helpdesk (`/support`)
- **Features:**
  - **2 Tabs:** **Tickets** and **Knowledge Base (KB)**.
  - Ticket statuses (`OPEN`, `ASSIGNED`, `IN_PROGRESS`, `WAITING_FOR_CUSTOMER`, `ESCALATED`, `RESOLVED`, `CLOSED`), SLA policies, priority levels, **Escalate** and **Resolve** quick actions.
  - Self-service **Knowledge Base Article** publishing.
- **How to Use:** Create a ticket (or have a client submit one from `/portal`), track SLA state, click **Escalate** if urgent, or **Resolve** once closed. Publish repeatable fixes in **KB**.

---

### Module 07 — Workflow Automation & Time Machine (`/workflows`)
- **Features:**
  - Visual no-code **Trigger + Action** rule builder (triggers such as `RECORD_CREATED`, status changes, overdue invoices, ticket escalations; actions such as `CREATE_TASK`, `SEND_NOTIFICATION`, webhook trigger).
  - Toggle workflows Active/Inactive, run **Test Mode**, inspect execution logs, and prevent infinite loops.
  - Includes **Signature Feature #08: Workflow Time Machine** (detailed in Section 5).
- **How to Use:** Click **Create No-Code Automation Workflow**, choose trigger + entity + action title, save, run **Test**, or click **Time Machine** to replay historical events safely in sandbox mode.

---

### Module 08 — Zara AI Intelligence (`/ai`)
- **Features:**
  - **Natural-Language CRM Q&A:** Ask business questions in plain English (e.g., *"Which customers are at risk?"*, *"Summarize overdue follow-ups"*).
  - **RAG Vector Search & Re-indexing:** Click **Re-index Workspace** to refresh embeddings across tenant records.
  - **Strict Permission & Fact Rules:** Only retrieves records the logged-in user is authorized to see, provides record citations, separates **Facts** from **Predictions**, and applies prompt-injection protection.
  - **Email & Proposal Drafter** + **AI Request Metering** (tracks token & provider usage). Works with OpenAI/Gemini/Anthropic when keys are configured, or runs deterministically out-of-the-box without requiring paid LLM keys.

---

### Module 09 — Tasks & Team Productivity (`/tasks`)
- **Features:**
  - **4 Views:** **List**, **Kanban**, **Timeline / Calendar**, and **Team Workload**.
  - Task assignment, due dates, priority levels, project/customer linking, one-click completion (`DONE`), and chronological schedules.
- **How to Use:** Create tasks manually or via Automation Workflows, switch to **Team Workload** to spot overloaded employees, and mark tasks done.

---

### Module 10 — Finance, Billing & Taxes (`/finance`)
- **Features:**
  - KPI strip: **Total Billed**, **Total Collected**, **Outstanding Balance**, and **Overdue Exposure** (with Collection Rate %).
  - **Configurable Global Tax & India GST Engine:** Supports **Standard Tax**, **India GST (CGST + SGST)** (splits intra-state tax cleanly), **India GST (IGST)** (inter-state), or **None**, across 8 seeded currencies.
  - **Immutable Financial Payment Ledger:** Record full or partial payments via **Record Payment** without overwriting historical transaction records.
- **How to Use:** Create a customer invoice, select customer & tax mode (`GST_INTRA`, `GST_INTER`, `STANDARD`, or `NONE`), then click **Record Payment** to watch collected balances and Dashboard revenue update immediately.

---

### Module 11 — Reports & Business Intelligence (`/reports`)
- **Features:**
  - Pre-built KPI cards: **Lead Conversion Rate**, **Revenue Collected**, **Support Resolution**, **Workflow Success**, and **Employee Task Productivity Report**.
  - **Custom Report Builder:** Pick any CRM entity (`Leads`, `Customers`, `Deals`, `Invoices`, `Tickets`, `Tasks`), run live queries, export **CSV** (`zara-*-report.csv`), or click **Print / Save PDF**.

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
  - Displays **authentic provider delivery statuses** rather than faking delivery when external provider API keys are unconfigured.

---

### Module 15 — Customer & Partner Portals (`/portal` & `/partner-portal`)
- **Customer Portal (`/portal`):** Dedicated restricted view where external clients log in to review & approve quotations, track invoices, monitor active promises/commitments made to them, and open support tickets.
- **Partner / Vendor Portal (`/partner-portal`):** Restricted vendor interface showing only orders assigned to that partner, with **SHIPPED** and **DELIVERED** status updates.

---

### Module 16 — Organization, Industry DNA, Billing & Super Admin
- **Org, Roles & Security (`/settings/organization`):**
  - **4 Tabs:** **Branches & Departments** (add offices & depts), **Employees & Invitations** (send invites & inspect directory), **Roles & Permissions** (14 built-in system roles + custom role creation with 50+ granular permissions), and **2FA & Sessions** (setup Authenticator QR TOTP & click **Logout All Devices**).
- **Industry DNA (`/settings/industry`):** Re-configure industry template, customize terminology labels, toggle modules, and add custom fields dynamically.
- **SaaS Subscription (`/settings/billing`):** Live usage metering (active users, lead capacity, AI tokens) across `Starter`, `Growth`, `Professional`, and `Enterprise` tiers (sandbox billing mode).
- **Platform Super Admin (`/admin`):** Available to `superadmin@zaracrm.io` — monitors registered orgs, active/suspended tenants, SaaS MRR, global feature flags, and platform AI usage while keeping tenant business records strictly private.

---

### Module 17 — Inventory & Order Management (`/inventory`)
- **Features:** Product & service catalog, SKU codes, unit/cost prices, warehouse stock quantities, atomic **INBOUND / OUTBOUND** stock adjustments, automatic **Reorder Alerts**, and **Sales Orders**. Can be turned off via Industry DNA for service-only companies.

---

### Module 18 — Integrations & Developer Platform (`/integrations`)
- **Features:**
  - Configure third-party integration adapters in sandbox or live mode.
  - **API Keys:** Generate and revoke scoped REST API keys (e.g., `ERP Sync`).
  - **Outgoing Webhooks:** Register endpoints and test **HMAC-SHA256 webhook signatures**.
  - Full interactive Swagger / OpenAPI docs at `/api/docs`.

---

## 5. What Makes ZARA CRM Different From Other CRMs?

Most CRM platforms (like basic HubSpot, Salesforce Starter, Pipedrive, or Zoho CRM) act as passive databases: they store names, deals, and tickets, but **they don't warn you when promises are broken, money is quietly leaking, employees are about to leave with client knowledge, or two branches/companies need strict database-level separation.**

Here is what sets **ZARA CRM** apart across **Platform Architecture + 13 Signature Modules**:

| Area | Traditional CRMs | ZARA CRM Difference |
|---|---|---|
| **Industry Fit** | Force every business (Construction, IT, Healthcare) into generic "Leads & Deals" screens, or sell 10 separate apps. | **1. Zara Industry DNA (`/settings/industry`):** One unified engine with **12 pre-built industry packs** that transform labels, pipelines, fields, widgets & workflows automatically. |
| **Operational Visibility** | Static dashboards showing only past charts. | **2. Zara Business Twin (`/intelligence/business-twin`):** Live digital twin linking Customers, Pipeline, Revenue, Employees, Tasks & Tickets with an interactive scenario simulator. |
| **Financial Safety of Testing Ideas** | Spreadsheets offline—or risky edits on live data. | **3. Zara What-If Lab (`/intelligence/what-if`):** Safely simulate pricing changes, ad spend, hiring, retention & opex shifts completely isolated from real accounting records. |
| **Customer Commitments** | Promises buried in emails or sticky notes until a client gets angry. | **4. Zara Promise Tracker (`/intelligence/promises`):** Dedicated tracking for every delivery, callback, proposal & refund promise—measures employee fulfilment % and triggers overdue alerts & escalations. |
| **Relationship Context** | Contacts, invoices, tickets & chats sit in separate disconnected tabs. | **5. Zara Customer Memory Graph (`/customers/[id]` → Memory Graph tab):** Interactive visual graph connecting customers, contacts, deals, projects, invoices, tickets & commitments under strict RBAC permissions. |
| **Bottleneck Detection** | Managers notice bottlenecks only after deals go cold or clients churn. | **6. Zara Business Friction Radar (`/intelligence/friction-radar`):** Click **Scan Workspace** to auto-detect stagnant deals, delayed leads, escalated tickets, overdue invoices & bottlenecks, then convert any alert into an actionable task. |
| **Customer Friction Scoring** | Only track basic ticket count or CSAT after complaints happen. | **7. Zara Customer Effort Meter (`/intelligence/health-effort`):** Transparent, auditable effort formula (`10 + 8*hops + 12*repeats + 14*reopens`) exposing unnecessary handoffs and reopened issues. |
| **Account Health** | Subjective red/yellow/green tags entered manually by reps. | **8. Zara Relationship Health Index (`/intelligence/health-effort` & Customer 360):** Real-time 0–100 score (`HEALTHY`, `Needs Attention`, `AT_RISK`) computed from engagement, payments, support friction & promise fulfilment. |
| **Revenue Recovery** | Unbilled work and abandoned quotes silently fall through the cracks. | **9. Zara Revenue Leakage Detector (`/intelligence/revenue-leakage`):** Read-only scan calculating total dollar/rupee exposure across unpaid invoices, unbilled completed work, expiring contracts & abandoned quotes without touching accounting records. |
| **Employee Turnover Protection** | When a key rep leaves, years of client context vanish with them. | **10. Zara Knowledge Continuity (`/intelligence/continuity`):** Generates structured customer/employee/project handover packages preserving unresolved issues, key decisions & context. |
| **Safe Workflow Debugging** | Testing a new automation rule can spam real clients with accidental emails. | **11. Zara Workflow Time Machine (`/workflows` → Time Machine):** Inspect workflow versions and replay historical events in a safe sandbox showing before-and-after execution outcomes with zero real-customer side effects. |
| **Privacy & Compliance** | Scattered spreadsheets for GDPR/DPDP/CCPA consent & deletion requests. | **12. Zara Customer Trust Passport (`/intelligence/trust-passport`):** Central Consent Audit Ledger (date, source, purpose) + end-to-end Data Subject Access/Export/Erasure request workflow. |
| **Executive Memory** | Companies forget *why* big pricing or onboarding decisions were made 6 months later. | **13. Zara Decision Journal (`/intelligence/decisions`):** Records business context, alternatives considered & expected results, then tracks **Actual Outcome & Lessons Learned** reviews over time. |
| **Multi-Company & Security** | Application-level checks only; weak isolation between branches/companies. | **PostgreSQL Row-Level Security (`app.current_organization_id`):** Enforced at the database engine itself, plus multi-org switching (`Apex Cloud USD` + `Horizon Builders INR/GST` in one login). |

---

## 6. Recommended 10-Minute Live Demo Script (For Presenting to Your Team)

Follow this exact flow during your walkthrough so your team sees how everything fits together cleanly:

1. **Minute 0–1.5 — Multi-Tenant Login & Executive Command Center:**
   - Sign in on `/login` as **`alex@apexcloud.io`** (`ZaraDemo!2026`).
   - Show `/dashboard` (live PostgreSQL KPIs & Revenue/Pipeline charts) and press **`Ctrl + K`** to demonstrate instant global search.
   - Click the **Organization Switcher** in the top bar: switch from **Apex Cloud Systems (USD, IT Software)** to **Horizon Builders Ltd (INR, Construction, India GST)**—show how terminology, currency (`$` → `₹`), customers, and invoices completely isolate and switch in real time! Switch back to Apex Cloud Systems.
2. **Minute 1.5–3.5 — Core CRM Revenue Cycle (Lead → Customer → Deal → Invoice):**
   - Open `/leads` → toggle **Table / Kanban / List** → click a lead → show follow-ups and 1-click **Convert to Customer**.
   - Open `/customers` → click **Northstar Health Systems** → point out LTV, Health & Effort scores, click **Zara AI Brief**, and open the **Memory Graph** tab.
   - Open `/sales` → show Kanban pipeline & **Quotations & Approvals**.
   - Open `/finance` → show **India GST (`CGST/SGST/IGST`) & Standard Tax** options + **Record Payment**.
3. **Minute 3.5–7.0 — The "Wow" Zara Signature Suite (What Other CRMs Don't Have):**
   - Open `/intelligence/friction-radar` → click **Scan Workspace** → convert an alert into a Task with 1 click.
   - Open `/intelligence/revenue-leakage` → show hidden financial exposure across unpaid invoices & quotes.
   - Open `/intelligence/promises` → show employee promise fulfilment % and customer commitments.
   - Open `/intelligence/business-twin` & `/intelligence/what-if` → run a quick scenario simulation safely isolated from accounting.
   - Open `/intelligence/health-effort`, `/intelligence/continuity`, `/intelligence/trust-passport`, and `/intelligence/decisions` briefly to show governance, privacy & institutional memory.
4. **Minute 7.0–8.5 — Zara AI & Workflow Time Machine:**
   - Open `/ai` → ask a natural-language question (e.g., *"Which customers are at risk and why?"*) → highlight the **cited facts vs. prediction** split.
   - Open `/workflows` → click **Time Machine** on a workflow to demonstrate safe sandbox replay before enabling live automation.
5. **Minute 8.5–10.0 — External Portals, Settings & Super Admin:**
   - Open **Org, Roles & Security** (`/settings/organization`) → show Branches, 14 RBAC Roles, and TOTP 2FA.
   - Optional: log in with **`client@northstar.io`** (`ZaraDemo!2026`) in an Incognito window to show the restricted **Customer Portal** (`/portal`), and **`superadmin@zaracrm.io`** (`ZaraAdmin!2026`) to show the **Super Admin Console** (`/admin`).

