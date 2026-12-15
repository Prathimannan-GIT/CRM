export interface ProductModuleSpec {
  slug: string;
  title: string;
  badge: string;
  headline: string;
  subtitle: string;
  capabilities: Array<{ title: string; detail: string }>;
  connections: Array<{ label: string; href: string }>;
  previewTitle: string;
  previewColumns: string[];
  previewRows: string[][];
  sampleNote: string;
}

export const PRODUCT_MODULE_SPECS: Record<string, ProductModuleSpec> = {
  contacts: {
    slug: 'contacts',
    title: 'Contact Management',
    badge: 'Product · Contacts',
    headline: 'Keep Every Stakeholder, Conversation & Tag Organized in One Place',
    subtitle:
      'Maintain clean individual and multi-contact company directories with ownership assignment, interaction notes, tag filters, and CSV import/export.',
    capabilities: [
      { title: 'Unified Contact Profiles', detail: 'Store email, phone, designation, primary-contact flags, and preferences linked cleanly to accounts.' },
      { title: 'Communication History', detail: 'Track emails, call logs, meeting summaries, and internal agent notes chronologically on every profile.' },
      { title: 'Tags & Segmentation', detail: 'Group stakeholders by decision authority, billing role, or marketing segment for targeted outreach.' },
      { title: 'Owner & Department Scoping', detail: 'Enforce OWN, DEPARTMENT, BRANCH, or ALL visibility rules in PostgreSQL for each team role.' },
      { title: 'Instant Search & Filters', detail: 'Find people across contacts, customers, or Ctrl+K global search without loading huge spreadsheets.' },
      { title: 'CSV Import & Export', detail: 'Bulk upload contacts and export permission-checked lists to CSV or Excel cleanly.' },
    ],
    connections: [
      { label: 'Companies & Accounts', href: '/product/accounts' },
      { label: 'Deals & Pipeline', href: '/product/deals' },
      { label: 'Support Tickets', href: '/product/support' },
      { label: 'Marketing Lists', href: '/product/marketing' },
    ],
    previewTitle: 'Sample Contact Directory (Interactive Filter Preview)',
    previewColumns: ['Contact', 'Account', 'Role / Tag', 'Owner', 'Health / Last Activity'],
    previewRows: [
      ['Marcus Sterling', 'Northstar Health Systems', 'Primary · VP Engineering', 'Alex Mercer', 'Healthy · Call 2d ago'],
      ['Vikram Desai', 'Western Ports Authority', 'Procurement Lead', 'Rohan Sharma', 'Proposal · 1d ago'],
      ['Sophia Laurent', 'Lumina Robotics', 'Head of Revenue Ops', 'Elena Vance', 'Follow-up Due'],
    ],
    sampleNote: 'Sample illustrative records. Real workspace records are stored securely per tenant.',
  },
  leads: {
    slug: 'leads',
    title: 'Lead Management',
    badge: 'Product · Leads',
    headline: 'Capture, Score, Qualify & Convert Enquiries Before They Go Cold',
    subtitle:
      'Track prospects from website forms, CSV uploads, and referrals through structured qualification stages with automatic duplicate checks and 1-click conversion.',
    capabilities: [
      { title: 'Multi-Channel Lead Capture', detail: 'Create leads manually, upload CSV batches, or capture directly from public Marketing lead forms.' },
      { title: 'Source & Attribution Tracking', detail: 'Record exact source channels (Website Inbound, Referral, Campaign) to evaluate marketing ROI.' },
      { title: 'Lead Scoring & Qualification', detail: 'Score inbound interest and spot uncontacted leads before follow-up SLAs slip.' },
      { title: 'Table, Kanban & List Views', detail: 'Move leads across New, Contacted, Qualified, Proposal, Negotiation, Converted, and Lost.' },
      { title: 'Duplicate Detection', detail: 'Identify matching email records within your workspace so teams do not double-pitch prospects.' },
      { title: '1-Click Lead Conversion', detail: 'Convert qualified leads into a Customer Account, primary Contact, and active Opportunity atomically.' },
    ],
    connections: [
      { label: 'Contact Profiles', href: '/product/contacts' },
      { label: 'Sales Opportunities', href: '/product/deals' },
      { label: 'Marketing Forms', href: '/product/marketing' },
      { label: 'Workflow Rules', href: '/automation' },
    ],
    previewTitle: 'Sample Inbound Leads Queue',
    previewColumns: ['Prospect', 'Company', 'Source', 'Status', 'Est. Value / Owner'],
    previewRows: [
      ['Sophia Laurent', 'Lumina Robotics', 'Website Inbound', 'NEW', '$32,000 · Alex Mercer'],
      ['Vikram Desai', 'Western Ports Authority', 'Tender Portal', 'PROPOSAL', 'INR 1.25 Cr · Rohan Sharma'],
      ['David Chen', 'Meridian Logistics', 'Partner Referral', 'QUALIFIED', '$18,500 · Elena Vance'],
    ],
    sampleNote: 'Real leads respect team ownership rules and trigger workflow follow-up reminders.',
  },
  accounts: {
    slug: 'accounts',
    title: 'Companies & Accounts',
    badge: 'Product · Accounts',
    headline: 'A Complete 360° Workspace for Every Client Company',
    subtitle:
      'Connect business profiles, multiple stakeholders, internal account owners, notes, contracts, invoices, tickets, and relationship health in one view.',
    capabilities: [
      { title: 'Individual & B2B Records', detail: 'Model both B2B corporate accounts with hierarchies and individual B2C clients cleanly.' },
      { title: 'Multiple Contacts per Company', detail: 'Attach technical buyers, billing coordinators, and executives under one shared company profile.' },
      { title: 'Account Owner & Branches', detail: 'Assign primary account owners, branches, and departments for clean regional accountability.' },
      { title: 'Customer Memory Graph', detail: 'Visualize connected deals, invoices, promises, documents, and tickets from Customer 360°.' },
      { title: 'Relationship Health & Effort', detail: 'Compute auditable 0–100 health scores and customer effort metrics from live behavior.' },
      { title: 'Complete Activity Timeline', detail: 'Review purchase history, communication notes, promises, and AI briefs before renewal calls.' },
    ],
    connections: [
      { label: 'Contacts', href: '/product/contacts' },
      { label: 'Deals & Quotations', href: '/product/deals' },
      { label: 'Invoices & Payments', href: '/product/commerce' },
      { label: 'Support Tickets', href: '/product/support' },
    ],
    previewTitle: 'Sample Account 360° Directory',
    previewColumns: ['Company', 'Industry / Segment', 'Account Owner', 'Health Index', 'Lifetime Value'],
    previewRows: [
      ['Northstar Health Systems', 'Healthcare · Enterprise', 'Alex Mercer', 'Healthy (88/100)', '$48,500'],
      ['Vanguard FinTech Corp', 'Finance · Mid-Market', 'Elena Vance', 'At Risk (46/100)', '$18,400'],
      ['Skyline Metro Infra', 'Construction · Infra', 'Rohan Sharma', 'Healthy (82/100)', 'INR 45,00,000'],
    ],
    sampleNote: 'Customer 360° also connects directly to the external Customer Portal for approved accounts.',
  },
  deals: {
    slug: 'deals',
    title: 'Deals & Sales Pipeline',
    badge: 'Product · Sales',
    headline: 'Visual Sales Pipelines From First Qualification to Signed Quote',
    subtitle:
      'Track deal values, expected close dates, win probabilities, configurable industry stages, discount approvals, and weighted revenue forecasts.',
    capabilities: [
      { title: 'Configurable Industry Stages', detail: 'IT uses Technical Demo → Security; Construction uses Site Survey → BOQ → Tender; customize freely.' },
      { title: 'Deal Value & Close Date', detail: 'Track multi-currency opportunity amounts, expected closing timelines, and stage aging.' },
      { title: 'Probability & Forecasting', detail: 'Calculate weighted pipeline forecast automatically based on stage win probabilities.' },
      { title: 'Ownership & Team Targets', detail: 'Track representative pipeline ownership, monthly quota progress, and win/loss ratios.' },
      { title: 'Quotations & Discount Approval', detail: 'Generate quotes from deals; require manager approval automatically when discounts exceed thresholds.' },
      { title: 'Email Quote & Convert to Invoice', detail: 'Send formal quotes directly via connected mail relay and convert approved quotes to invoices.' },
    ],
    connections: [
      { label: 'Converted Leads', href: '/product/leads' },
      { label: 'Quotations & Invoices', href: '/product/commerce' },
      { label: 'Customer Portal Approval', href: '/demo' },
      { label: 'Sales Reports', href: '/analytics' },
    ],
    previewTitle: 'Sample Pipeline Opportunities',
    previewColumns: ['Opportunity', 'Account', 'Stage', 'Probability', 'Value & Close Date'],
    previewRows: [
      ['Northstar Expansion (40 Seats)', 'Northstar Health', 'Contract Negotiation', '85%', '$48,000 · +18 days'],
      ['Vanguard Compliance Upgrade', 'Vanguard FinTech', 'Technical Demo', '35%', '$28,000 · +30 days'],
      ['Skyline Station Civil Pkg II', 'Skyline Metro Infra', 'Tender Submitted', '60%', 'INR 85,00,000 · +28 days'],
    ],
    sampleNote: 'Opportunities automatically feed Executive Dashboard, Business Twin, and Friction Radar.',
  },
  'tasks-calendar': {
    slug: 'tasks-calendar',
    title: 'Tasks, Calendar & Activities',
    badge: 'Product · Execution',
    headline: 'Coordinate Follow-Ups, Calls, Meetings & Team Workload Without Bottlenecks',
    subtitle:
      'Keep sales reps, delivery engineers, and support teams aligned with shared task boards, recurring reminders, calendar views, and workload reports.',
    capabilities: [
      { title: 'List, Kanban, Timeline & Workload', detail: 'Switch views cleanly depending on whether you are prioritizing today or balancing team capacity.' },
      { title: 'Calls, Meetings & Appointments', detail: 'Schedule client QBRs, consultations, and internal syncs across Day, Week, and Month calendars.' },
      { title: 'Priorities, Due Dates & Reminders', detail: 'Track Urgent, High, Medium, and Low priorities with overdue visibility on Executive Dashboard.' },
      { title: 'Subtasks, Dependencies & Comments', detail: 'Break projects into subtasks, prevent circular blockers, and collaborate with team comments.' },
      { title: 'Customer & Project Linking', detail: 'Attach tasks directly to customers or delivery projects and flag unbilled completed hours.' },
      { title: 'Workflow Auto-Created Tasks', detail: 'Generate follow-up tasks automatically when high-value leads arrive or deals stall.' },
    ],
    connections: [
      { label: 'Customer Timeline', href: '/product/accounts' },
      { label: 'Workflow Triggers', href: '/automation' },
      { label: 'Team Productivity Reports', href: '/analytics' },
    ],
    previewTitle: 'Sample Team Tasks & Scheduled Meetings',
    previewColumns: ['Activity / Task', 'Linked Customer', 'Assignee', 'Priority', 'Due / Status'],
    previewRows: [
      ['Prepare SOC2 Type II Evidence Package', 'Northstar Health', 'Alex Mercer', 'HIGH', 'In Progress · +2d'],
      ['Northstar QBR & Expansion Sign-Off', 'Northstar Health', 'Alex Mercer', 'MEETING', 'Calendar · Google Meet'],
      ['Submit Structural BOQ Test Certs', 'Skyline Metro Infra', 'Alex Mercer', 'HIGH', 'In Progress · +4d'],
    ],
    sampleNote: 'Completed tasks marked unbilled feed the Revenue Leakage Detector automatically.',
  },
  support: {
    slug: 'support',
    title: 'Support & Service',
    badge: 'Product · Helpdesk',
    headline: 'Deliver Fast SLA-Tracked Support Across Internal Teams & Client Portals',
    subtitle:
      'Manage support tickets from intake to resolution with priority SLAs, manager escalations, internal notes vs. customer replies, and Knowledge Base articles.',
    capabilities: [
      { title: 'Portal & Agent Ticket Creation', detail: 'Internal teams and external portal clients can open and track support requests transparently.' },
      { title: 'Priority & SLA Due Tracking', detail: 'Assign Critical, High, Medium, or Low urgency with automatic SLA target timestamps.' },
      { title: 'Clear Status Lifecycle', detail: 'Track tickets across Open, Assigned, In Progress, Waiting for Customer, Escalated, and Resolved.' },
      { title: 'Public Replies vs. Internal Notes', detail: 'Keep internal troubleshooting private while publishing clear updates to the Customer Portal.' },
      { title: 'Escalation Rules & History', detail: 'Escalate stuck or overdue tickets to managers and track department handoff counts.' },
      { title: 'Self-Service Knowledge Base', detail: 'Publish searchable troubleshooting articles for support teams and clients.' },
    ],
    connections: [
      { label: 'Customer 360°', href: '/product/accounts' },
      { label: 'Customer Effort Meter', href: '/ai-intelligence' },
      { label: 'Customer Portal Demo', href: '/demo' },
    ],
    previewTitle: 'Sample Helpdesk Ticket Queue',
    previewColumns: ['Ticket', 'Customer', 'Priority', 'Status', 'SLA Target'],
    previewRows: [
      ['TKT-1042 · SAML SSO Assertion Timeout', 'Vanguard FinTech', 'HIGH', 'ESCALATED', '6h Remaining'],
      ['HB-TKT-201 · Night Shift Crane Clearance', 'Skyline Metro Infra', 'HIGH', 'OPEN', '18h Remaining'],
      ['TKT-1039 · Invoice PDF Tax Breakdown Question', 'Northstar Health', 'MEDIUM', 'RESOLVED', 'Closed within SLA'],
    ],
    sampleNote: 'Reopened tickets and department hops directly inform Customer Effort and Friction Radar.',
  },
  marketing: {
    slug: 'marketing',
    title: 'Marketing & Campaigns',
    badge: 'Product · Marketing',
    headline: 'Launch Consent-Aware Campaigns & Capture Web Leads Directly Into Sales',
    subtitle:
      'Build email and omnichannel campaigns, embed public lead capture forms, publish landing pages, and respect customer consent automatically.',
    capabilities: [
      { title: 'Multi-Channel Campaigns', detail: 'Manage Email, SMS, Referral, and Customer Loyalty initiatives with budget and spend tracking.' },
      { title: 'Live Email Campaign Dispatch', detail: 'Launch active email campaigns directly via your connected Brevo API, Resend API, or SMTP relay.' },
      { title: 'Trust Passport Consent Filtering', detail: 'Automatically excludes leads or customers who revoked marketing or email consent.' },
      { title: 'Public Lead Capture Forms', detail: 'Generate live public forms whose submissions enter your Lead Pipeline immediately.' },
      { title: 'Landing Pages & Referrals', detail: 'Organize campaign landing pages and track referral program codes cleanly.' },
      { title: 'Campaign ROI Analytics', detail: 'Measure budget vs. actual spend and attributed pipeline revenue in Reports & BI.' },
    ],
    connections: [
      { label: 'Lead Capture Queue', href: '/product/leads' },
      { label: 'Trust Passport Consent', href: '/security' },
      { label: 'Marketing ROI Reports', href: '/analytics' },
    ],
    previewTitle: 'Sample Campaigns & Capture Assets',
    previewColumns: ['Campaign / Form', 'Channel', 'Status', 'Spend', 'Attributed Impact'],
    previewRows: [
      ['Q2 SaaS Security Benchmark Brief', 'EMAIL', 'ACTIVE', '$2,400', '$38,000 Pipeline'],
      ['Enterprise Demo Request Form', 'WEB_FORM', 'LIVE', '$0', 'Direct to Lead Pipeline'],
      ['Infra EPC Contractor Briefing', 'EMAIL', 'ACTIVE', 'INR 62,000', 'INR 24,00,000 Attr.'],
    ],
    sampleNote: 'Marketing consent checks run against real PostgreSQL CustomerConsent records.',
  },
  commerce: {
    slug: 'commerce',
    title: 'Products, Inventory & Invoices',
    badge: 'Product · Commerce & Finance',
    headline: 'Connect Product Catalogs, Warehouse Stock, Quotations & GST Invoices',
    subtitle:
      'Manage software licenses or physical SKUs, track warehouse stock movements, issue formal quotations, calculate global taxes or India GST, and record immutable payments.',
    capabilities: [
      { title: 'Products, Services & SKUs', detail: 'Maintain unified pricing for both recurring software services and inventoried warehouse goods.' },
      { title: 'Stock Movements & Reorder Alerts', detail: 'Record atomic Inbound, Outbound, and Adjustment movements with low-stock threshold alerts.' },
      { title: 'Suppliers & Partner Orders', detail: 'Assign sales orders to approved vendors and let them update shipping status in Partner Portal.' },
      { title: 'Quotations Linked to Deals', detail: 'Create discounted quotes from opportunities, approve discounts, and convert to invoices in 1 click.' },
      { title: 'Multi-Currency & India GST', detail: 'Supports configurable global tax rules plus intra-state CGST+SGST and inter-state IGST splits.' },
      { title: 'Immutable Payments & Emailing', detail: 'Record full or partial payments without mutating ledger history and email HTML invoices live.' },
    ],
    connections: [
      { label: 'Sales Opportunities', href: '/product/deals' },
      { label: 'Partner Vendor Portal', href: '/demo' },
      { label: 'Finance & Overdue Reports', href: '/analytics' },
    ],
    previewTitle: 'Sample Invoices, Stock & Orders',
    previewColumns: ['Record', 'Customer / Warehouse', 'Tax / Qty', 'Status', 'Amount'],
    previewRows: [
      ['INV-2026-1001', 'Northstar Health Systems', 'USD · Standard', 'PAID', '$24,000.00'],
      ['HB-INV-2026-01', 'Skyline Metro Infra', 'INR · 18% GST (CGST+SGST)', 'SENT', 'INR 11,80,000'],
      ['SKU HW-SEC-KEY', 'US East Fulfillment', '120 in stock (Min 25)', 'IN STOCK', '$45.00 / unit'],
    ],
    sampleNote: 'Financial invoices never mutate silently—corrections and partial payments append clean records.',
  },
};

export const FAQ_ITEMS = [
  {
    q: 'How quickly can a new organization set up ZYRA CRM?',
    a: 'Create a user account under Register, verify your email token, and complete the 1-screen Organization Onboarding wizard—selecting your industry, currency, country, branches, and departments generates your workspace immediately.',
  },
  {
    q: 'Can we migrate existing leads and contacts from spreadsheets?',
    a: 'Yes. Leads support direct CSV bulk import inside the Leads workspace, and custom reports plus data exports allow you to export your records to CSV or Excel at any time.',
  },
  {
    q: 'How do user roles and permissions work?',
    a: 'ZYRA CRM ships with 14 system roles (Organization Owner, Admin, Sales Manager, Sales Executive, Marketing Manager, Support Executive, Finance Manager, HR Manager, Employee, Read-Only Viewer, External Customer, Partner/Vendor, Platform Admin) plus a Custom Role builder with granular permissions and OWN/DEPARTMENT/BRANCH/ALL data scopes.',
  },
  {
    q: 'How does ZYRA keep multiple companies separate on one server?',
    a: 'Every tenant table carries an organization_id enforced at both API RBAC guards and PostgreSQL Row-Level Security (app.current_organization_id). Cross-tenant requests are rejected automatically.',
  },
  {
    q: 'Can one employee work across multiple companies or branches?',
    a: 'Yes. An administrator can attach an existing user to additional organizations or branches with separate roles per company, and switch companies via the top-bar Organization Switcher.',
  },
  {
    q: 'How does live email sending work on cloud hosting?',
    a: 'ZYRA CRM supports HTTPS Port 443 email APIs (Brevo v3 API & Resend API—ideal for cloud platforms that block SMTP ports) as well as standard Custom SMTP relays. Configure it once globally in Platform Admin or per organization in Integrations.',
  },
  {
    q: 'What are the billing, trial, and cancellation terms?',
    a: 'Currently, billing tiers operate in transparent Sandbox mode with configurable seat, lead, and AI token limits across Starter, Growth, Professional, and Enterprise plans. Subscriptions can be upgraded, downgraded, or scheduled for cancellation inside Org Subscription settings.',
  },
  {
    q: 'Can we export all of our data if we leave or process GDPR/DPDP requests?',
    a: 'Yes. Teams can export reports in CSV, Excel, or PDF anytime, and Customer Trust Passport tracks consent logs plus formal Data Export, Correction, and Deletion requests.',
  },
];

export const HELP_ARTICLES = [
  {
    category: 'Getting Started',
    title: '1. Create Your Organization & Apply Industry DNA',
    summary: 'Register at /register, verify your email, choose 1 of 12 industry templates at /onboarding, and ZYRA configures pipelines, labels, and modules automatically.',
  },
  {
    category: 'Team Setup',
    title: '2. Add Employees Directly or Send Email Invitations',
    summary: 'Open Org, Roles & Security -> Employees & Invitations -> click Create User Directly to provision verified accounts immediately, or send invite tokens.',
  },
  {
    category: 'Email Setup',
    title: '3. Connect Brevo API, Resend API, or SMTP Mail',
    summary: 'Open Integrations -> Configure Live Mail (or Platform Admin -> Platform Mail for all companies). On Render free cloud, select Brevo API (HTTPS Port 443) so SMTP port blocks never cause timeouts.',
  },
  {
    category: 'Revenue Flow',
    title: '4. Lead -> Account -> Deal -> Quote -> GST Invoice -> Payment',
    summary: 'Convert qualified leads in 1 click, build pipeline deals, email formal quotes, convert quotes into Standard or India GST invoices, and record full/partial payments.',
  },
  {
    category: 'Intelligence & Safety',
    title: '5. Using Friction Radar, Leakage Detector & Time Machine',
    summary: 'Scan bottlenecks on Friction Radar, inspect unbilled revenue risk in Revenue Leakage, and test workflow automation safely in Time Machine sandbox before turning live actions on.',
  },
];

export const RELEASE_NOTES = [
  {
    version: 'v1.4 · Latest',
    date: 'December 2026',
    notes: [
      'Complete Red, White & Black ZYRA CRM redesign with new SVG Z emblem and navbar dropdowns.',
      'Direct Admin User Creation inside Organization Settings and Platform Super Admin.',
      'HTTPS Port 443 Brevo API & Resend API email relay alongside SMTP for cloud reliability.',
      'Public Home, About, Contact (PostgreSQL + Mail), Product showcases, Solutions, Security, Pricing, Demo, Resources & FAQ pages.',
    ],
  },
  {
    version: 'v1.3',
    date: 'December 2026',
    notes: [
      '6-tab Business Intelligence Reports with CSV, Excel, PDF & Email Report across all internal team roles.',
      'Customer Portal quote accept/decline, payments, documents & CSAT feedback; Partner Portal fulfillment orders.',
      'Full interactive Marketing forms tester, Support reply threads, Task comments & Inventory sales orders.',
    ],
  },
];

