import { z } from 'zod';

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  email: z.string().trim().email('Valid email address required').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[A-Z]/, 'Password must contain an uppercase letter')
    .regex(/[a-z]/, 'Password must contain a lowercase letter')
    .regex(/[0-9]/, 'Password must contain a number'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
  mfaCode: z.string().trim().optional(),
});

export const verifyEmailSchema = z.object({
  token: z.string().min(10, 'Verification token is required'),
});

export const resendVerificationSchema = z.object({
  email: z.string().trim().email('Valid email address required').toLowerCase(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Valid email required').toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, 'Reset token is required'),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[A-Z]/, 'Password must contain an uppercase letter')
    .regex(/[0-9]/, 'Password must contain a number'),
});

export const onboardingOrganizationSchema = z.object({
  name: z.string().trim().min(2, 'Company name is required').max(150),
  industryCode: z.string().min(2, 'Industry selection is required'),
  companySize: z.enum(['1-10', '11-50', '51-200', '201-1000', '1000+']),
  country: z.string().trim().min(2).max(80),
  timezone: z.string().trim().min(2).max(80),
  currencyCode: z.string().trim().length(3, '3-letter currency code required').toUpperCase(),
  departments: z.array(z.string().trim().min(2).max(80)).min(1).default(['Sales', 'Support', 'Operations']),
  inviteEmails: z
    .array(
      z.object({
        email: z.string().trim().email().toLowerCase(),
        roleCode: z.string().default('EMPLOYEE'),
      }),
    )
    .optional()
    .default([]),
});

export const createLeadSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(80),
  lastName: z.string().trim().max(80).optional().default(''),
  email: z.string().trim().email('Valid email required').optional().or(z.literal('')),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  companyName: z.string().trim().max(150).optional().or(z.literal('')),
  jobTitle: z.string().trim().max(100).optional().or(z.literal('')),
  sourceName: z.string().trim().max(80).optional().default('Website'),
  statusCode: z.enum(['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'CONVERTED', 'LOST']).default('NEW'),
  estimatedValue: z.coerce.number().min(0).default(0),
  notes: z.string().max(4000).optional().default(''),
  assignedToUserId: z.string().uuid().optional().nullable(),
  departmentId: z.string().uuid().optional().nullable(),
  branchId: z.string().uuid().optional().nullable(),
  followUpAt: z.string().datetime().optional().nullable(),
});

export const createCustomerSchema = z.object({
  type: z.enum(['INDIVIDUAL', 'BUSINESS']).default('BUSINESS'),
  name: z.string().trim().min(2, 'Customer name is required').max(180),
  email: z.string().trim().email().optional().or(z.literal('')),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  industry: z.string().trim().max(100).optional().default(''),
  category: z.string().trim().max(80).optional().default('Standard'),
  website: z.string().trim().max(200).optional().or(z.literal('')),
  taxNumber: z.string().trim().max(60).optional().or(z.literal('')),
  segment: z.string().trim().max(80).optional().default('Growth'),
  ownerUserId: z.string().uuid().optional().nullable(),
  departmentId: z.string().uuid().optional().nullable(),
  branchId: z.string().uuid().optional().nullable(),
  address: z
    .object({
      line1: z.string().max(200).optional().default(''),
      city: z.string().max(100).optional().default(''),
      state: z.string().max(100).optional().default(''),
      postalCode: z.string().max(30).optional().default(''),
      country: z.string().max(80).optional().default(''),
    })
    .optional(),
  tags: z.array(z.string().trim().min(1).max(40)).optional().default([]),
});

export const createContactSchema = z.object({
  customerId: z.string().uuid(),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().max(80).optional().default(''),
  email: z.string().trim().email().optional().or(z.literal('')),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  designation: z.string().trim().max(100).optional().default(''),
  isPrimary: z.boolean().default(false),
});

export const createOpportunitySchema = z.object({
  title: z.string().trim().min(2, 'Deal title is required').max(180),
  customerId: z.string().uuid('Customer is required'),
  pipelineId: z.string().uuid().optional(),
  stageId: z.string().uuid().optional(),
  value: z.coerce.number().min(0, 'Deal value must be non-negative'),
  currencyCode: z.string().length(3).default('USD'),
  probability: z.coerce.number().min(0).max(100).optional(),
  expectedCloseDate: z.string().optional().nullable(),
  competitors: z.string().max(500).optional().default(''),
  assignedToUserId: z.string().uuid().optional().nullable(),
  departmentId: z.string().uuid().optional().nullable(),
  branchId: z.string().uuid().optional().nullable(),
  description: z.string().max(4000).optional().default(''),
});

export const createQuotationSchema = z.object({
  customerId: z.string().uuid(),
  opportunityId: z.string().uuid().optional().nullable(),
  validUntil: z.string().optional().nullable(),
  discountPercent: z.coerce.number().min(0).max(100).default(0),
  taxRatePercent: z.coerce.number().min(0).max(100).default(0),
  notes: z.string().max(2000).optional().default(''),
  items: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(180),
        description: z.string().max(500).optional().default(''),
        quantity: z.coerce.number().positive(),
        unitPrice: z.coerce.number().min(0),
        productId: z.string().uuid().optional().nullable(),
      }),
    )
    .min(1, 'At least one quotation line item is required'),
});

export const createInvoiceSchema = z.object({
  customerId: z.string().uuid(),
  quotationId: z.string().uuid().optional().nullable(),
  currencyCode: z.string().length(3).default('USD'),
  dueDate: z.string().min(4, 'Due date is required'),
  taxType: z.enum(['STANDARD', 'GST_INTRA', 'GST_INTER', 'NONE']).default('STANDARD'),
  taxRatePercent: z.coerce.number().min(0).max(100).default(0),
  discountAmount: z.coerce.number().min(0).default(0),
  notes: z.string().max(2000).optional().default(''),
  items: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(180),
        description: z.string().max(500).optional().default(''),
        quantity: z.coerce.number().positive(),
        unitPrice: z.coerce.number().min(0),
      }),
    )
    .min(1),
});

export const recordPaymentSchema = z.object({
  amount: z.coerce.number().positive('Payment amount must be positive'),
  method: z.enum(['BANK_TRANSFER', 'CARD', 'UPI', 'CASH', 'CHEQUE', 'STRIPE_SANDBOX', 'RAZORPAY_SANDBOX']),
  reference: z.string().trim().max(120).optional().default(''),
  notes: z.string().max(500).optional().default(''),
});

export const createTaskSchema = z.object({
  title: z.string().trim().min(2, 'Task title is required').max(200),
  description: z.string().max(4000).optional().default(''),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).default('MEDIUM'),
  status: z.enum(['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE']).default('TODO'),
  dueDate: z.string().optional().nullable(),
  assignedToUserId: z.string().uuid().optional().nullable(),
  customerId: z.string().uuid().optional().nullable(),
  projectId: z.string().uuid().optional().nullable(),
  departmentId: z.string().uuid().optional().nullable(),
});

export const createTicketSchema = z.object({
  subject: z.string().trim().min(3, 'Subject is required').max(200),
  description: z.string().trim().min(5, 'Description is required').max(5000),
  customerId: z.string().uuid().optional().nullable(),
  categoryName: z.string().trim().max(80).default('General Support'),
  priorityLevel: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).default('MEDIUM'),
  assignedToUserId: z.string().uuid().optional().nullable(),
});

export const createCommitmentSchema = z.object({
  title: z.string().trim().min(3, 'Commitment title is required').max(200),
  description: z.string().max(2000).optional().default(''),
  type: z.enum(['DELIVERY', 'PAYMENT', 'CALLBACK', 'PROPOSAL', 'ISSUE_RESOLUTION', 'REFUND', 'PROJECT_COMPLETION']),
  customerId: z.string().uuid('Customer is required'),
  responsibleUserId: z.string().uuid().optional().nullable(),
  dueDate: z.string().min(4, 'Due date is required'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).default('MEDIUM'),
  source: z.string().trim().max(100).default('Manual Entry'),
});

export const createDecisionSchema = z.object({
  title: z.string().trim().min(3).max(200),
  businessContext: z.string().trim().min(5).max(3000),
  problem: z.string().trim().min(5).max(3000),
  alternatives: z.array(z.string().trim().min(1)).default([]),
  expectedOutcome: z.string().trim().min(3).max(2000),
  followUpDate: z.string().optional().nullable(),
  tags: z.array(z.string().trim()).default([]),
});

export const createConsentSchema = z.object({
  customerId: z.string().uuid(),
  purpose: z.enum(['MARKETING_EMAIL', 'MARKETING_SMS', 'WHATSAPP_UPDATES', 'PRODUCT_ANALYTICS', 'DATA_PROCESSING']),
  granted: z.boolean(),
  source: z.string().trim().min(2).max(120),
  jurisdiction: z.string().trim().max(60).default('GLOBAL'),
});

export const createDataSubjectRequestSchema = z.object({
  customerId: z.string().uuid(),
  requestType: z.enum(['ACCESS', 'CORRECTION', 'EXPORT', 'DELETION']),
  details: z.string().trim().max(2000).optional().default(''),
});

export const createWorkflowSchema = z.object({
  name: z.string().trim().min(2).max(150),
  description: z.string().max(1000).optional().default(''),
  triggerType: z.enum([
    'RECORD_CREATED',
    'RECORD_UPDATED',
    'STATUS_CHANGED',
    'DEADLINE_APPROACHING',
    'PAYMENT_RECEIVED',
    'INVOICE_OVERDUE',
    'CUSTOMER_INACTIVE',
    'LEAD_ASSIGNED',
    'TICKET_CREATED',
    'SCHEDULED_TIME',
    'WEBHOOK_RECEIVED',
  ]),
  entityType: z.string().trim().min(2).max(60).default('LEAD'),
  conditionLogic: z.enum(['AND', 'OR']).default('AND'),
  conditions: z
    .array(
      z.object({
        field: z.string().min(1),
        operator: z.enum(['EQUALS', 'NOT_EQUALS', 'GREATER_THAN', 'LESS_THAN', 'CONTAINS', 'IS_EMPTY', 'DATE_BEFORE', 'DATE_AFTER']),
        value: z.string().optional().default(''),
      }),
    )
    .default([]),
  actions: z
    .array(
      z.object({
        type: z.enum([
          'CREATE_TASK',
          'ASSIGN_EMPLOYEE',
          'UPDATE_RECORD',
          'SEND_NOTIFICATION',
          'SEND_EMAIL',
          'SEND_SMS',
          'CREATE_FOLLOW_UP',
          'ESCALATE_TICKET',
          'REQUEST_APPROVAL',
          'TRIGGER_WEBHOOK',
        ]),
        config: z.record(z.unknown()),
      }),
    )
    .min(1, 'At least one workflow action is required'),
});

export const aiChatSchema = z.object({
  prompt: z.string().trim().min(2).max(2000),
  customerId: z.string().uuid().optional(),
  confirmedAction: z.boolean().optional().default(false),
});

export const createSimulationSchema = z.object({
  name: z.string().trim().min(2).max(160),
  description: z.string().max(1000).optional().default(''),
  pricingChangePct: z.coerce.number().min(-80).max(200).default(0),
  marketingSpendChangePct: z.coerce.number().min(-90).max(500).default(0),
  salesTargetChangePct: z.coerce.number().min(-50).max(300).default(0),
  newHiresCount: z.coerce.number().int().min(0).max(500).default(0),
  retentionChangePct: z.coerce.number().min(-50).max(50).default(0),
  newBranchesCount: z.coerce.number().int().min(0).max(100).default(0),
  opexChangePct: z.coerce.number().min(-50).max(300).default(0),
});

