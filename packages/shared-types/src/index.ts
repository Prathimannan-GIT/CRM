export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T = unknown> {
  success: true;
  message: string;
  data: T;
  meta?: PaginationMeta | Record<string, unknown>;
}

export interface ApiErrorItem {
  field?: string;
  message: string;
  code?: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors: ApiErrorItem[];
}

export enum SystemRoleCode {
  PLATFORM_SUPER_ADMIN = 'PLATFORM_SUPER_ADMIN',
  ORGANIZATION_OWNER = 'ORGANIZATION_OWNER',
  ORGANIZATION_ADMIN = 'ORGANIZATION_ADMIN',
  DEPARTMENT_MANAGER = 'DEPARTMENT_MANAGER',
  SALES_MANAGER = 'SALES_MANAGER',
  SALES_EXECUTIVE = 'SALES_EXECUTIVE',
  MARKETING_MANAGER = 'MARKETING_MANAGER',
  SUPPORT_EXECUTIVE = 'SUPPORT_EXECUTIVE',
  FINANCE_MANAGER = 'FINANCE_MANAGER',
  HR_TEAM_MANAGER = 'HR_TEAM_MANAGER',
  EMPLOYEE = 'EMPLOYEE',
  READ_ONLY_VIEWER = 'READ_ONLY_VIEWER',
  EXTERNAL_CUSTOMER = 'EXTERNAL_CUSTOMER',
  PARTNER_VENDOR = 'PARTNER_VENDOR',
}

export type RecordScope = 'ALL' | 'DEPARTMENT' | 'BRANCH' | 'OWN';

export const PERMISSIONS = {
  DASHBOARD_VIEW: 'dashboard:view',
  LEADS_VIEW: 'leads:view',
  LEADS_CREATE: 'leads:create',
  LEADS_EDIT: 'leads:edit',
  LEADS_DELETE: 'leads:delete',
  LEADS_CONVERT: 'leads:convert',
  LEADS_EXPORT: 'leads:export',
  CUSTOMERS_VIEW: 'customers:view',
  CUSTOMERS_CREATE: 'customers:create',
  CUSTOMERS_EDIT: 'customers:edit',
  CUSTOMERS_DELETE: 'customers:delete',
  CUSTOMERS_EXPORT: 'customers:export',
  SALES_VIEW: 'sales:view',
  SALES_CREATE: 'sales:create',
  SALES_EDIT: 'sales:edit',
  SALES_DELETE: 'sales:delete',
  DISCOUNTS_APPROVE: 'discounts:approve',
  MARKETING_VIEW: 'marketing:view',
  MARKETING_MANAGE: 'marketing:manage',
  SUPPORT_VIEW: 'support:view',
  SUPPORT_MANAGE: 'support:manage',
  TASKS_VIEW: 'tasks:view',
  TASKS_MANAGE: 'tasks:manage',
  CALENDAR_VIEW: 'calendar:view',
  CALENDAR_MANAGE: 'calendar:manage',
  FINANCE_VIEW: 'finance:view',
  FINANCE_MANAGE: 'finance:manage',
  DOCUMENTS_VIEW: 'documents:view',
  DOCUMENTS_MANAGE: 'documents:manage',
  COMMUNICATIONS_VIEW: 'communications:view',
  COMMUNICATIONS_SEND: 'communications:send',
  INVENTORY_VIEW: 'inventory:view',
  INVENTORY_MANAGE: 'inventory:manage',
  REPORTS_VIEW: 'reports:view',
  REPORTS_EXPORT: 'reports:export',
  WORKFLOWS_VIEW: 'workflows:view',
  WORKFLOWS_MANAGE: 'workflows:manage',
  AI_USE: 'ai:use',
  AI_MANAGE: 'ai:manage',
  EMPLOYEES_VIEW: 'employees:view',
  EMPLOYEES_MANAGE: 'employees:manage',
  ROLES_MANAGE: 'roles:manage',
  INTEGRATIONS_MANAGE: 'integrations:manage',
  INDUSTRY_MANAGE: 'industry:manage',
  BILLING_MANAGE: 'billing:manage',
  PRIVACY_MANAGE: 'privacy:manage',
  AUDIT_VIEW: 'audit:view',
  INTELLIGENCE_VIEW: 'intelligence:view',
  INTELLIGENCE_MANAGE: 'intelligence:manage',
  PORTAL_CUSTOMER: 'portal:customer',
  PORTAL_PARTNER: 'portal:partner',
  PLATFORM_ADMIN: 'platform:admin',
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const SOCKET_EVENTS = {
  LEAD_CREATED: 'lead.created',
  LEAD_ASSIGNED: 'lead.assigned',
  CUSTOMER_UPDATED: 'customer.updated',
  DEAL_STAGE_CHANGED: 'deal.stage_changed',
  TASK_ASSIGNED: 'task.assigned',
  TASK_COMPLETED: 'task.completed',
  TICKET_CREATED: 'ticket.created',
  TICKET_ESCALATED: 'ticket.escalated',
  INVOICE_PAID: 'invoice.paid',
  COMMITMENT_OVERDUE: 'commitment.overdue',
  WORKFLOW_COMPLETED: 'workflow.completed',
  NOTIFICATION_CREATED: 'notification.created',
} as const;

export type LeadStatusCode =
  | 'NEW'
  | 'CONTACTED'
  | 'QUALIFIED'
  | 'PROPOSAL'
  | 'NEGOTIATION'
  | 'CONVERTED'
  | 'LOST';

export type TicketStatusCode =
  | 'OPEN'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'WAITING_FOR_CUSTOMER'
  | 'ESCALATED'
  | 'RESOLVED'
  | 'CLOSED';

export type IndustryCode =
  | 'IT_SOFTWARE'
  | 'CONSTRUCTION'
  | 'HEALTHCARE'
  | 'EDUCATION'
  | 'REAL_ESTATE'
  | 'MANUFACTURING'
  | 'RETAIL'
  | 'MARKETING_AGENCY'
  | 'FINANCE_CONSULTING'
  | 'LOGISTICS'
  | 'HOSPITALITY'
  | 'CUSTOM';

export interface IndustryDnaTemplate {
  code: IndustryCode;
  name: string;
  description: string;
  enabledModules: string[];
  terminology: {
    customerLabel: string;
    leadLabel: string;
    dealLabel: string;
    ticketLabel: string;
    projectLabel: string;
  };
  pipelineStages: Array<{ name: string; probability: number; color: string }>;
  customFields: Array<{
    entityType: 'LEAD' | 'CUSTOMER' | 'OPPORTUNITY' | 'TICKET';
    key: string;
    label: string;
    fieldType: 'TEXT' | 'NUMBER' | 'SELECT' | 'DATE' | 'BOOLEAN';
    options?: string[];
  }>;
  dashboardWidgets: string[];
  defaultWorkflowName: string;
}

export const INDUSTRY_DNA_PACKS: IndustryDnaTemplate[] = [
  {
    code: 'IT_SOFTWARE',
    name: 'IT & Software',
    description: 'SaaS subscriptions, software delivery projects, technical support SLAs, and recurring renewals.',
    enabledModules: ['dashboard', 'leads', 'customers', 'sales', 'marketing', 'support', 'tasks', 'finance', 'reports', 'calendar', 'documents', 'communications', 'workflows', 'ai', 'integrations'],
    terminology: { customerLabel: 'Account', leadLabel: 'Inbound Lead', dealLabel: 'Subscription Deal', ticketLabel: 'Support Ticket', projectLabel: 'Implementation' },
    pipelineStages: [
      { name: 'Discovery', probability: 15, color: '#6366F1' },
      { name: 'Technical Demo', probability: 35, color: '#4F46E5' },
      { name: 'Security & Proposal', probability: 60, color: '#7C3AED' },
      { name: 'Contract Negotiation', probability: 85, color: '#0EA5E9' },
      { name: 'Closed Won', probability: 100, color: '#16A34A' },
    ],
    customFields: [
      { entityType: 'CUSTOMER', key: 'deployment_model', label: 'Deployment Model', fieldType: 'SELECT', options: ['Cloud SaaS', 'Dedicated VPC', 'On-Premise'] },
      { entityType: 'OPPORTUNITY', key: 'annual_seats', label: 'Estimated Seats', fieldType: 'NUMBER' },
    ],
    dashboardWidgets: ['revenue_overview', 'pipeline_funnel', 'renewal_leakage', 'sla_health', 'promise_fulfilment'],
    defaultWorkflowName: 'Auto-assign demo follow-up task on Technical Demo stage',
  },
  {
    code: 'CONSTRUCTION',
    name: 'Construction',
    description: 'Construction sites, contractors, tender quotations, equipment tracking, and project milestones.',
    enabledModules: ['dashboard', 'leads', 'customers', 'sales', 'tasks', 'finance', 'reports', 'calendar', 'documents', 'inventory', 'workflows', 'ai'],
    terminology: { customerLabel: 'Client / Developer', leadLabel: 'Tender Enquiry', dealLabel: 'Bid / Contract', ticketLabel: 'Site Issue', projectLabel: 'Construction Site' },
    pipelineStages: [
      { name: 'Site Survey', probability: 20, color: '#6366F1' },
      { name: 'BOQ Estimation', probability: 40, color: '#4F46E5' },
      { name: 'Tender Submitted', probability: 65, color: '#7C3AED' },
      { name: 'Mobilization Approved', probability: 90, color: '#16A34A' },
    ],
    customFields: [
      { entityType: 'OPPORTUNITY', key: 'site_location', label: 'Project Site Location', fieldType: 'TEXT' },
      { entityType: 'OPPORTUNITY', key: 'sq_ft_area', label: 'Built-up Area (sq ft)', fieldType: 'NUMBER' },
    ],
    dashboardWidgets: ['revenue_overview', 'pipeline_funnel', 'overdue_tasks', 'outstanding_invoices', 'promise_fulfilment'],
    defaultWorkflowName: 'Escalate overdue site milestone commitment',
  },
  {
    code: 'HEALTHCARE',
    name: 'Healthcare',
    description: 'Appointment coordination, patient enquiries, administrative workflows, and consent management.',
    enabledModules: ['dashboard', 'leads', 'customers', 'support', 'tasks', 'finance', 'reports', 'calendar', 'documents', 'communications', 'workflows', 'ai'],
    terminology: { customerLabel: 'Patient / Partner', leadLabel: 'Care Enquiry', dealLabel: 'Care Plan', ticketLabel: 'Care Request', projectLabel: 'Care Program' },
    pipelineStages: [
      { name: 'Enquiry Received', probability: 25, color: '#2563EB' },
      { name: 'Consultation Scheduled', probability: 55, color: '#4F46E5' },
      { name: 'Care Plan Proposed', probability: 80, color: '#7C3AED' },
      { name: 'Enrolled', probability: 100, color: '#16A34A' },
    ],
    customFields: [
      { entityType: 'CUSTOMER', key: 'preferred_clinic', label: 'Preferred Clinic Branch', fieldType: 'TEXT' },
      { entityType: 'CUSTOMER', key: 'insurance_provider', label: 'Insurance Provider', fieldType: 'TEXT' },
    ],
    dashboardWidgets: ['upcoming_appointments', 'lead_conversion', 'sla_health', 'trust_consents', 'effort_meter'],
    defaultWorkflowName: 'Send appointment confirmation reminder 24h prior',
  },
  {
    code: 'EDUCATION',
    name: 'Education',
    description: 'Student enquiries, admissions pipelines, courses, counsellor assignments, and fee schedules.',
    enabledModules: ['dashboard', 'leads', 'customers', 'sales', 'marketing', 'support', 'tasks', 'finance', 'reports', 'calendar', 'communications', 'workflows', 'ai'],
    terminology: { customerLabel: 'Student / Guardian', leadLabel: 'Student Enquiry', dealLabel: 'Admission Application', ticketLabel: 'Student Desk', projectLabel: 'Cohort' },
    pipelineStages: [
      { name: 'Enquiry', probability: 20, color: '#2563EB' },
      { name: 'Counselling Done', probability: 45, color: '#4F46E5' },
      { name: 'Application Submitted', probability: 75, color: '#7C3AED' },
      { name: 'Fee Paid & Enrolled', probability: 100, color: '#16A34A' },
    ],
    customFields: [
      { entityType: 'LEAD', key: 'course_interest', label: 'Target Course / Program', fieldType: 'TEXT' },
      { entityType: 'LEAD', key: 'intake_term', label: 'Intake Term', fieldType: 'SELECT', options: ['Spring', 'Summer', 'Fall', 'Winter'] },
    ],
    dashboardWidgets: ['lead_conversion', 'pipeline_funnel', 'counsellor_tasks', 'revenue_overview', 'campaign_roi'],
    defaultWorkflowName: 'Assign admissions counsellor on new student enquiry',
  },
  {
    code: 'REAL_ESTATE',
    name: 'Real Estate',
    description: 'Property enquiries, site visits, unit inventory, bookings, and milestone payment schedules.',
    enabledModules: ['dashboard', 'leads', 'customers', 'sales', 'marketing', 'tasks', 'finance', 'reports', 'calendar', 'documents', 'communications', 'inventory', 'workflows', 'ai'],
    terminology: { customerLabel: 'Buyer / Tenant', leadLabel: 'Property Enquiry', dealLabel: 'Booking / Lease', ticketLabel: 'Handover Request', projectLabel: 'Development' },
    pipelineStages: [
      { name: 'Property Enquiry', probability: 15, color: '#6366F1' },
      { name: 'Site Visit Scheduled', probability: 35, color: '#4F46E5' },
      { name: 'Unit Shortlisted', probability: 65, color: '#7C3AED' },
      { name: 'Token & Agreement', probability: 90, color: '#0EA5E9' },
      { name: 'Booked', probability: 100, color: '#16A34A' },
    ],
    customFields: [
      { entityType: 'LEAD', key: 'budget_range', label: 'Budget Range', fieldType: 'TEXT' },
      { entityType: 'OPPORTUNITY', key: 'unit_code', label: 'Property / Unit Code', fieldType: 'TEXT' },
    ],
    dashboardWidgets: ['pipeline_funnel', 'upcoming_appointments', 'revenue_overview', 'outstanding_invoices', 'promise_fulfilment'],
    defaultWorkflowName: 'Create site visit follow-up reminder task',
  },
  {
    code: 'MANUFACTURING',
    name: 'Manufacturing',
    description: 'B2B distributors, BOM quotations, warehouse stock, purchase orders, and quality SLAs.',
    enabledModules: ['dashboard', 'leads', 'customers', 'sales', 'support', 'tasks', 'finance', 'reports', 'documents', 'inventory', 'workflows', 'ai'],
    terminology: { customerLabel: 'Distributor / OEM', leadLabel: 'RFQ Lead', dealLabel: 'Supply Contract', ticketLabel: 'Quality Claim', projectLabel: 'Production Batch' },
    pipelineStages: [
      { name: 'RFQ Received', probability: 20, color: '#6366F1' },
      { name: 'Sample & Spec Check', probability: 45, color: '#4F46E5' },
      { name: 'Commercial Quote', probability: 70, color: '#7C3AED' },
      { name: 'PO Confirmed', probability: 100, color: '#16A34A' },
    ],
    customFields: [
      { entityType: 'CUSTOMER', key: 'credit_limit', label: 'Approved Credit Limit', fieldType: 'NUMBER' },
      { entityType: 'OPPORTUNITY', key: 'moq_units', label: 'Minimum Order Qty', fieldType: 'NUMBER' },
    ],
    dashboardWidgets: ['revenue_overview', 'inventory_reorder', 'outstanding_invoices', 'pipeline_funnel', 'friction_radar'],
    defaultWorkflowName: 'Alert procurement when stock drops below reorder level',
  },
  {
    code: 'RETAIL',
    name: 'Retail & E-Commerce',
    description: 'Omnichannel buyers, loyalty programs, catalog stock, order fulfilment, and support returns.',
    enabledModules: ['dashboard', 'leads', 'customers', 'sales', 'marketing', 'support', 'finance', 'reports', 'communications', 'inventory', 'workflows', 'ai'],
    terminology: { customerLabel: 'Shopper / VIP', leadLabel: 'Wholesale Lead', dealLabel: 'Bulk Order', ticketLabel: 'Return / Support', projectLabel: 'Merchandising' },
    pipelineStages: [
      { name: 'Cart / Inquiry', probability: 25, color: '#6366F1' },
      { name: 'Quote Shared', probability: 60, color: '#7C3AED' },
      { name: 'Order Placed', probability: 100, color: '#16A34A' },
    ],
    customFields: [
      { entityType: 'CUSTOMER', key: 'loyalty_tier', label: 'Loyalty Tier', fieldType: 'SELECT', options: ['Bronze', 'Silver', 'Gold', 'Platinum'] },
    ],
    dashboardWidgets: ['revenue_overview', 'customer_retention', 'inventory_reorder', 'campaign_roi', 'effort_meter'],
    defaultWorkflowName: 'Trigger loyalty thank-you campaign after paid invoice',
  },
  {
    code: 'MARKETING_AGENCY',
    name: 'Marketing Agencies',
    description: 'Retainer clients, campaign pipelines, creative deliverables, approvals, and monthly invoicing.',
    enabledModules: ['dashboard', 'leads', 'customers', 'sales', 'marketing', 'tasks', 'finance', 'reports', 'calendar', 'documents', 'communications', 'workflows', 'ai'],
    terminology: { customerLabel: 'Brand Client', leadLabel: 'RFP / Pitch', dealLabel: 'Retainer Proposal', ticketLabel: 'Revision Request', projectLabel: 'Campaign Sprint' },
    pipelineStages: [
      { name: 'Brief Received', probability: 20, color: '#6366F1' },
      { name: 'Pitch Deck', probability: 45, color: '#4F46E5' },
      { name: 'Scope & Retainer', probability: 75, color: '#7C3AED' },
      { name: 'Retainer Signed', probability: 100, color: '#16A34A' },
    ],
    customFields: [
      { entityType: 'CUSTOMER', key: 'monthly_retainer', label: 'Monthly Retainer Target', fieldType: 'NUMBER' },
    ],
    dashboardWidgets: ['revenue_overview', 'pipeline_funnel', 'employee_productivity', 'campaign_roi', 'promise_fulfilment'],
    defaultWorkflowName: 'Create monthly retainer billing reminder',
  },
  {
    code: 'FINANCE_CONSULTING',
    name: 'Finance & Consulting',
    description: 'Advisory engagements, compliance documents, trust consent audits, and milestone billing.',
    enabledModules: ['dashboard', 'leads', 'customers', 'sales', 'tasks', 'finance', 'reports', 'calendar', 'documents', 'communications', 'workflows', 'ai'],
    terminology: { customerLabel: 'Advisory Client', leadLabel: 'Consultation Lead', dealLabel: 'Engagement', ticketLabel: 'Compliance Query', projectLabel: 'Mandate' },
    pipelineStages: [
      { name: 'Initial Assessment', probability: 25, color: '#6366F1' },
      { name: 'Engagement Letter', probability: 65, color: '#7C3AED' },
      { name: 'Mandate Active', probability: 100, color: '#16A34A' },
    ],
    customFields: [
      { entityType: 'CUSTOMER', key: 'jurisdiction', label: 'Tax / Regulatory Jurisdiction', fieldType: 'TEXT' },
    ],
    dashboardWidgets: ['revenue_overview', 'outstanding_invoices', 'trust_consents', 'decision_journal', 'revenue_leakage'],
    defaultWorkflowName: 'Alert manager on unbilled completed advisory tasks',
  },
  {
    code: 'LOGISTICS',
    name: 'Logistics & Supply Chain',
    description: 'Shippers, freight quotes, partner carriers, route SLAs, and shipment issue resolution.',
    enabledModules: ['dashboard', 'leads', 'customers', 'sales', 'support', 'tasks', 'finance', 'reports', 'documents', 'communications', 'inventory', 'workflows', 'ai'],
    terminology: { customerLabel: 'Shipper / Account', leadLabel: 'Lane Enquiry', dealLabel: 'Freight Contract', ticketLabel: 'Shipment Exception', projectLabel: 'Route Rollout' },
    pipelineStages: [
      { name: 'Lane Discovery', probability: 20, color: '#6366F1' },
      { name: 'Rate Quote', probability: 55, color: '#4F46E5' },
      { name: 'SLA Contracted', probability: 100, color: '#16A34A' },
    ],
    customFields: [
      { entityType: 'OPPORTUNITY', key: 'primary_corridor', label: 'Primary Freight Corridor', fieldType: 'TEXT' },
    ],
    dashboardWidgets: ['pipeline_funnel', 'sla_health', 'promise_fulfilment', 'friction_radar', 'revenue_overview'],
    defaultWorkflowName: 'Escalate delayed shipment promise immediately',
  },
  {
    code: 'HOSPITALITY',
    name: 'Hospitality & Events',
    description: 'Corporate bookings, event proposals, guest feedback, vendor coordination, and billing.',
    enabledModules: ['dashboard', 'leads', 'customers', 'sales', 'marketing', 'support', 'tasks', 'finance', 'reports', 'calendar', 'communications', 'workflows', 'ai'],
    terminology: { customerLabel: 'Guest / Corporate', leadLabel: 'Event Enquiry', dealLabel: 'Booking Proposal', ticketLabel: 'Guest Request', projectLabel: 'Event Execution' },
    pipelineStages: [
      { name: 'Venue Enquiry', probability: 25, color: '#6366F1' },
      { name: 'Proposal & Menu', probability: 55, color: '#7C3AED' },
      { name: 'Deposit Paid', probability: 100, color: '#16A34A' },
    ],
    customFields: [
      { entityType: 'OPPORTUNITY', key: 'guest_count', label: 'Expected Guest Count', fieldType: 'NUMBER' },
    ],
    dashboardWidgets: ['upcoming_appointments', 'revenue_overview', 'customer_retention', 'promise_fulfilment', 'effort_meter'],
    defaultWorkflowName: 'Send post-event CSAT survey automatically',
  },
  {
    code: 'CUSTOM',
    name: 'Other / Custom Industry',
    description: 'Flexible universal CRM workspace customizable with your own terminology, modules, and fields.',
    enabledModules: ['dashboard', 'leads', 'customers', 'sales', 'marketing', 'support', 'tasks', 'finance', 'reports', 'calendar', 'documents', 'communications', 'inventory', 'workflows', 'ai', 'integrations'],
    terminology: { customerLabel: 'Customer', leadLabel: 'Lead', dealLabel: 'Opportunity', ticketLabel: 'Ticket', projectLabel: 'Project' },
    pipelineStages: [
      { name: 'Qualification', probability: 20, color: '#6366F1' },
      { name: 'Proposal', probability: 50, color: '#4F46E5' },
      { name: 'Negotiation', probability: 80, color: '#7C3AED' },
      { name: 'Closed Won', probability: 100, color: '#16A34A' },
    ],
    customFields: [],
    dashboardWidgets: ['revenue_overview', 'pipeline_funnel', 'lead_conversion', 'overdue_tasks', 'outstanding_invoices'],
    defaultWorkflowName: 'Notify owner when a high-value lead is created',
  },
];

export const SAAS_PLANS = [
  {
    code: 'STARTER',
    name: 'Starter',
    description: 'Basic CRM for startups & freelancers.',
    maxUsers: 5,
    maxLeads: 2500,
    maxAiTokensMonthly: 10000,
    features: ['leads', 'customers', 'basic_dashboard', 'tasks', 'calendar'],
  },
  {
    code: 'GROWTH',
    name: 'Growth',
    description: 'Sales, marketing, automation, reports, and integrations.',
    maxUsers: 25,
    maxLeads: 25000,
    maxAiTokensMonthly: 100000,
    features: ['leads', 'customers', 'sales', 'marketing', 'support', 'finance', 'workflows', 'reports', 'integrations'],
  },
  {
    code: 'PROFESSIONAL',
    name: 'Professional',
    description: 'Advanced analytics, Zara AI, signature intelligence, and custom modules.',
    maxUsers: 100,
    maxLeads: 100000,
    maxAiTokensMonthly: 500000,
    features: ['all_core', 'ai', 'workflows_advanced', 'custom_modules', 'signature_intelligence', 'portals'],
  },
  {
    code: 'ENTERPRISE',
    name: 'Enterprise',
    description: 'Unlimited branches, granular security, custom integrations, and priority support.',
    maxUsers: 10000,
    maxLeads: 10000000,
    maxAiTokensMonthly: 5000000,
    features: ['all_core', 'ai', 'workflows_advanced', 'custom_modules', 'signature_intelligence', 'portals', 'multi_branch', 'enterprise_security'],
  },
] as const;

export const CRM_SIDEBAR_MODULES = [
  { key: 'dashboard', label: 'Executive Dashboard', group: 'Overview' },
  { key: 'ai', label: 'ZARA AI Intelligence', group: 'Overview' },
  { key: 'leads', label: 'Leads', group: 'Core CRM' },
  { key: 'customers', label: 'Customers & Accounts', group: 'Core CRM' },
  { key: 'sales', label: 'Sales Pipeline & Deals', group: 'Core CRM' },
  { key: 'tasks', label: 'Tasks & Projects', group: 'Core CRM' },
  { key: 'calendar', label: 'Calendar & Appointments', group: 'Core CRM' },
  { key: 'marketing', label: 'Marketing Campaigns', group: 'Operations' },
  { key: 'support', label: 'Support & Knowledge Base', group: 'Operations' },
  { key: 'finance', label: 'Finance & Billing', group: 'Operations' },
  { key: 'documents', label: 'Documents & Contracts', group: 'Operations' },
  { key: 'communications', label: 'Communication Hub', group: 'Operations' },
  { key: 'inventory', label: 'Inventory & Orders', group: 'Operations' },
  { key: 'reports', label: 'Reports & BI', group: 'Operations' },
  { key: 'workflows', label: 'Workflows & Automation', group: 'Operations' },
  { key: 'intelligence', label: 'ZARA Signature Intelligence Suite', group: 'Intelligence' },
  { key: 'integrations', label: 'Integrations & API', group: 'Platform' },
] as const;

export type CrmSidebarModuleKey = (typeof CRM_SIDEBAR_MODULES)[number]['key'];

export const DEPARTMENT_MODULE_PRESETS: Array<{
  id: string;
  label: string;
  description: string;
  modules: CrmSidebarModuleKey[] | null;
}> = [
  {
    id: 'ALL',
    label: 'All Org Menus (Default)',
    description: 'Inherit every module enabled for the organization.',
    modules: null,
  },
  {
    id: 'SALES',
    label: 'Sales Team',
    description: 'Focused on leads, accounts, deal pipeline, tasks, calendar, and reports.',
    modules: ['dashboard', 'ai', 'leads', 'customers', 'sales', 'tasks', 'calendar', 'documents', 'communications', 'reports'],
  },
  {
    id: 'SUPPORT',
    label: 'Support & Service',
    description: 'Focused on support tickets, customer profiles, tasks, calendar, and comms.',
    modules: ['dashboard', 'ai', 'customers', 'support', 'tasks', 'calendar', 'communications', 'documents', 'reports'],
  },
  {
    id: 'MARKETING',
    label: 'Marketing & Growth',
    description: 'Focused on campaigns, leads, customers, communications, and analytics.',
    modules: ['dashboard', 'ai', 'leads', 'customers', 'marketing', 'communications', 'calendar', 'reports'],
  },
  {
    id: 'FINANCE',
    label: 'Finance & Accounts',
    description: 'Focused on billing, invoices, customers, inventory orders, and revenue reports.',
    modules: ['dashboard', 'customers', 'sales', 'finance', 'documents', 'inventory', 'reports', 'intelligence'],
  },
  {
    id: 'OPERATIONS',
    label: 'Operations & Delivery',
    description: 'Focused on project tasks, calendar, inventory, documents, support, and workflows.',
    modules: ['dashboard', 'customers', 'tasks', 'calendar', 'documents', 'inventory', 'support', 'workflows'],
  },
];

