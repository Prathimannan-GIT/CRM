/**
 * Idempotent Rich Demo Dataset Seeder & Cloud Backfill
 *
 * Ensures all 14+ RBAC role/department demo logins exist and both sample
 * organizations (Apex Cloud Systems [USD/SaaS] and Horizon Builders Ltd [INR/GST])
 * contain 35+ realistic, interrelated records across every CRM module so every
 * login sees real database-driven data immediately.
 */

const { hash } = require('@node-rs/argon2');

const DEMO_LOGIN_ACCOUNTS = [
  { email: 'owner@apexcloud.io', fullName: 'Elena Vance', jobTitle: 'Chief Executive Officer', roleCode: 'ORGANIZATION_OWNER', deptCode: 'EXEC', org: 'apex', timezone: 'America/New_York' },
  { email: 'admin@apexcloud.io', fullName: 'Vikram Patel', jobTitle: 'VP of Operations & Security', roleCode: 'ORGANIZATION_ADMIN', deptCode: 'EXEC', org: 'apex', timezone: 'America/New_York' },
  { email: 'dept.mgr@apexcloud.io', fullName: 'Nadia Hassan', jobTitle: 'Revenue Department Head', roleCode: 'DEPARTMENT_MANAGER', deptCode: 'SALES', org: 'apex', timezone: 'America/New_York' },
  { email: 'alex@apexcloud.io', fullName: 'Alex Mercer', jobTitle: 'Enterprise Sales Manager', roleCode: 'SALES_MANAGER', deptCode: 'SALES', org: 'both', timezone: 'America/New_York' },
  { email: 'sales.exec@apexcloud.io', fullName: 'Jordan Lee', jobTitle: 'Account Executive', roleCode: 'SALES_EXECUTIVE', deptCode: 'SALES', org: 'apex', timezone: 'America/New_York' },
  { email: 'marketing@apexcloud.io', fullName: 'Chloe Bennett', jobTitle: 'Demand Gen Manager', roleCode: 'MARKETING_MANAGER', deptCode: 'MARKETING', org: 'apex', timezone: 'America/New_York' },
  { email: 'support@apexcloud.io', fullName: 'Arjun Menon', jobTitle: 'Customer Success Specialist', roleCode: 'SUPPORT_EXECUTIVE', deptCode: 'SUPPORT', org: 'apex', timezone: 'America/New_York' },
  { email: 'finance@apexcloud.io', fullName: 'Rachel Kim', jobTitle: 'Financial Controller', roleCode: 'FINANCE_MANAGER', deptCode: 'FINANCE', org: 'apex', timezone: 'America/New_York' },
  { email: 'hr@apexcloud.io', fullName: 'Kavita Rao', jobTitle: 'People & Enablement Lead', roleCode: 'HR_TEAM_MANAGER', deptCode: 'HR_OPS', org: 'apex', timezone: 'America/New_York' },
  { email: 'employee@apexcloud.io', fullName: 'Sam Rivera', jobTitle: 'Implementation Coordinator', roleCode: 'EMPLOYEE', deptCode: 'HR_OPS', org: 'apex', timezone: 'America/New_York' },
  { email: 'viewer@apexcloud.io', fullName: 'Clara Hughes', jobTitle: 'Board & Compliance Auditor', roleCode: 'READ_ONLY_VIEWER', deptCode: 'EXEC', org: 'apex', timezone: 'America/New_York' },
  { email: 'client@northstar.io', fullName: 'Marcus Sterling', jobTitle: 'VP Engineering, Northstar Health', roleCode: 'EXTERNAL_CUSTOMER', deptCode: null, org: 'apex', timezone: 'America/New_York' },
  { email: 'vendor@cloudops.io', fullName: 'Priya Nair', jobTitle: 'Fulfilment Partner, CloudOps Supply', roleCode: 'PARTNER_VENDOR', deptCode: null, org: 'apex', timezone: 'America/New_York' },
  { email: 'owner@horizonbuilders.in', fullName: 'Rohan Sharma', jobTitle: 'Managing Director', roleCode: 'ORGANIZATION_OWNER', deptCode: 'EXEC', org: 'horizon', timezone: 'Asia/Kolkata' },
  { email: 'sales@horizonbuilders.in', fullName: 'Devika Iyer', jobTitle: 'Tender & Bid Executive', roleCode: 'SALES_EXECUTIVE', deptCode: 'SALES', org: 'horizon', timezone: 'Asia/Kolkata' },
  { email: 'support@horizonbuilders.in', fullName: 'Karan Verma', jobTitle: 'Site Support Coordinator', roleCode: 'SUPPORT_EXECUTIVE', deptCode: 'SUPPORT', org: 'horizon', timezone: 'Asia/Kolkata' },
  { email: 'finance@horizonbuilders.in', fullName: 'Ananya Gupta', jobTitle: 'GST & Billing Controller', roleCode: 'FINANCE_MANAGER', deptCode: 'FINANCE', org: 'horizon', timezone: 'Asia/Kolkata' },
];

const DEPT_CONFIGS = [
  { code: 'EXEC', name: 'Executive & Management', modules: null },
  {
    code: 'SALES',
    name: 'Enterprise Sales',
    modules: ['dashboard', 'ai', 'leads', 'customers', 'sales', 'tasks', 'calendar', 'documents', 'communications', 'reports', 'intelligence'],
  },
  {
    code: 'SUPPORT',
    name: 'Customer Success',
    modules: ['dashboard', 'ai', 'customers', 'support', 'tasks', 'calendar', 'communications', 'documents', 'reports'],
  },
  {
    code: 'MARKETING',
    name: 'Marketing & Growth',
    modules: ['dashboard', 'ai', 'leads', 'customers', 'marketing', 'communications', 'calendar', 'reports'],
  },
  {
    code: 'FINANCE',
    name: 'Finance & Accounts',
    modules: ['dashboard', 'customers', 'sales', 'finance', 'documents', 'inventory', 'reports', 'intelligence'],
  },
  {
    code: 'HR_OPS',
    name: 'People & Delivery',
    modules: ['dashboard', 'ai', 'customers', 'tasks', 'calendar', 'documents', 'communications', 'reports'],
  },
];

const COMPANY_PROFILES = [
  ['Summit BioLabs', 'Healthcare', 'Enterprise'],
  ['Orbital Logistics', 'Logistics', 'Mid-Market'],
  ['Keystone Robotics', 'Manufacturing', 'Enterprise'],
  ['BrightPath Education', 'Education', 'Mid-Market'],
  ['HarborView Realty', 'Real estate', 'SMB'],
  ['Pinnacle Capital Advisory', 'Finance and consulting', 'Enterprise'],
  ['Velox Retail Systems', 'Retail', 'Mid-Market'],
  ['Aether Security Cloud', 'IT and software', 'Enterprise'],
  ['Silverline Freight Corp', 'Logistics', 'Mid-Market'],
  ['MetroGrid Infrastructure', 'Construction', 'Enterprise'],
  ['Banyan Hospitality Group', 'Hospitality', 'Mid-Market'],
  ['Bluewave Analytics', 'IT and software', 'Startup'],
  ['Crestline Manufacturing', 'Manufacturing', 'Enterprise'],
  ['Atlas Financial Partners', 'Finance and consulting', 'Enterprise'],
  ['Beacon Diagnostics', 'Healthcare', 'Mid-Market'],
  ['Falcon Precision Engineering', 'Manufacturing', 'SMB'],
  ['Horizon Retail Ventures', 'Retail', 'Mid-Market'],
  ['Kestrel Media Studio', 'Marketing agencies', 'SMB'],
  ['Ironclad Cyber Defense', 'IT and software', 'Enterprise'],
  ['Solstice Energy Grid', 'Construction', 'Enterprise'],
  ['Veridian Agro Supply', 'Manufacturing', 'Mid-Market'],
  ['Redwood Urban Developers', 'Real estate', 'Enterprise'],
  ['ClearSky Airlines Ops', 'Logistics', 'Enterprise'],
  ['Meridian Wealth Care', 'Finance and consulting', 'Mid-Market'],
  ['Aurora Learning Labs', 'Education', 'Startup'],
  ['Pacific Coast Resorts', 'Hospitality', 'Mid-Market'],
  ['Apex Precision Pharma', 'Healthcare', 'Enterprise'],
  ['Vector AI Infrastructure', 'IT and software', 'Startup'],
  ['CedarBridge Contractors', 'Construction', 'Mid-Market'],
  ['Trident Ocean Cargo', 'Logistics', 'Enterprise'],
  ['Cobalt Commerce Cloud', 'Retail', 'Startup'],
  ['Zenith MedTech Devices', 'Healthcare', 'Enterprise'],
  ['Garrison Digital Foundry', 'Marketing agencies', 'SMB'],
  ['Sterling Steel Fabrication', 'Manufacturing', 'Mid-Market'],
  ['Oakridge Academy Trust', 'Education', 'SMB'],
  ['Ember Hospitality Co.', 'Hospitality', 'SMB'],
];

const PERSON_NAMES = [
  ['Aarav', 'Mehta'], ['Sophia', 'Laurent'], ['Daniel', 'Kowalski'], ['Maya', 'Lin'],
  ['Lucas', 'Fernandez'], ['Neha', 'Kapoor'], ['Ethan', 'Brooks'], ['Isabella', 'Rossi'],
  ['Liam', 'OConnor'], ['Priya', 'Subramanian'], ['Noah', 'Goldstein'], ['Zyra', 'Al-Mansoor'],
  ['Caleb', 'Wright'], ['Anika', 'Deshmukh'], ['Mateo', 'Silva'], ['Hannah', 'Weber'],
  ['Rishi', 'Agarwal'], ['Olivia', 'Carter'], ['Sebastian', 'Lind'], ['Meera', 'Joshi'],
  ['Julian', 'Mercer'], ['Elena', 'Volkova'], ['Siddharth', 'Nair'], ['Grace', 'Kim'],
  ['Victor', 'Moreau'], ['Tanya', 'Malhotra'], ['Owen', 'Parker'], ['Nadia', 'Petrova'],
  ['Kabir', 'Bhatia'], ['Claire', 'Dubois'], ['Marcus', 'Thorne'], ['Sanya', 'Chawla'],
  ['Henrik', 'Soren'], ['Divya', 'Krishnan'], ['Devon', 'Hayes'], ['Riya', 'Sen'],
];

async function hashDemoPassword(plain) {
  return hash(plain, {
    algorithm: 2,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
}

async function ensureUsersAndMemberships(prisma, apex, horizon) {
  const demoHash = await hashDemoPassword('ZyraDemo!2026');
  const adminHash = await hashDemoPassword('ZyraAdmin!2026');

  const legacyAdmin = await prisma.user.findUnique({ where: { email: 'superadmin@zaracrm.io' } });
  const currentAdmin = await prisma.user.findUnique({ where: { email: 'superadmin@zyracrm.io' } });
  if (legacyAdmin && !currentAdmin) {
    await prisma.user.update({
      where: { id: legacyAdmin.id },
      data: {
        email: 'superadmin@zyracrm.io',
        fullName: 'Zyra Platform Admin',
        passwordHash: adminHash,
        isPlatformAdmin: true,
        emailVerified: true,
        status: 'ACTIVE',
      },
    });
  } else {
    await prisma.user.upsert({
      where: { email: 'superadmin@zyracrm.io' },
      update: {
        passwordHash: adminHash,
        isPlatformAdmin: true,
        emailVerified: true,
        status: 'ACTIVE',
      },
      create: {
        email: 'superadmin@zyracrm.io',
        fullName: 'Zyra Platform Admin',
        passwordHash: adminHash,
        emailVerified: true,
        isPlatformAdmin: true,
        profile: { create: { jobTitle: 'Platform Administrator', timezone: 'UTC' } },
      },
    });
  }

  const roleRows = await prisma.role.findMany({ where: { organizationId: null } });
  const roleByCode = new Map(roleRows.map((r) => [r.code, r]));

  const orgDepts = { apex: new Map(), horizon: new Map() };
  const orgUsers = { apex: new Map(), horizon: new Map() };

  for (const [orgKey, org] of [['apex', apex], ['horizon', horizon]]) {
    if (!org) continue;
    for (const d of DEPT_CONFIGS) {
      const existing = await prisma.department.findFirst({
        where: { organizationId: org.id, code: d.code },
      });
      if (existing) {
        if (d.modules && (!existing.enabledModulesJson || !Array.isArray(existing.enabledModulesJson))) {
          await prisma.department.update({
            where: { id: existing.id },
            data: { enabledModulesJson: d.modules },
          });
        }
        orgDepts[orgKey].set(d.code, existing);
      } else {
        const created = await prisma.department.create({
          data: {
            organizationId: org.id,
            name: d.name,
            code: d.code,
            enabledModulesJson: d.modules || undefined,
          },
        });
        orgDepts[orgKey].set(d.code, created);
      }
    }
  }

  let empIdx = 10;
  for (const acct of DEMO_LOGIN_ACCOUNTS) {
    empIdx += 1;
    const user = await prisma.user.upsert({
      where: { email: acct.email },
      update: { emailVerified: true, passwordHash: demoHash, status: 'ACTIVE' },
      create: {
        email: acct.email,
        fullName: acct.fullName,
        passwordHash: demoHash,
        emailVerified: true,
        profile: { create: { jobTitle: acct.jobTitle, timezone: acct.timezone } },
      },
    });

    const targets = [];
    if ((acct.org === 'apex' || acct.org === 'both') && apex) targets.push(['apex', apex]);
    if ((acct.org === 'horizon' || acct.org === 'both') && horizon) targets.push(['horizon', horizon]);

    for (const [orgKey, org] of targets) {
      orgUsers[orgKey].set(acct.email, user);
      const dept = acct.deptCode ? orgDepts[orgKey].get(acct.deptCode) : null;
      const role = roleByCode.get(acct.roleCode);
      const branch = await prisma.organizationBranch.findFirst({
        where: { organizationId: org.id },
        orderBy: { isHeadquarters: 'desc' },
      });

      const mem = await prisma.organizationMembership.upsert({
        where: { organizationId_userId: { organizationId: org.id, userId: user.id } },
        update: dept ? { departmentId: dept.id, status: 'ACTIVE' } : { status: 'ACTIVE' },
        create: {
          organizationId: org.id,
          userId: user.id,
          branchId: branch ? branch.id : null,
          departmentId: dept ? dept.id : null,
          employeeCode: `${orgKey === 'apex' ? 'APX' : 'HB'}-${empIdx}`,
          status: 'ACTIVE',
        },
      });

      if (role) {
        const existingRoleCount = await prisma.userRoleAssignment.count({ where: { membershipId: mem.id } });
        if (existingRoleCount === 0) {
          await prisma.userRoleAssignment.create({
            data: { membershipId: mem.id, roleId: role.id },
          });
        }
      }
    }
  }

  return { orgDepts, orgUsers };
}

async function seedRichOrgVolume(prisma, org, orgKey, depts, usersMap) {
  if (!org) return;
  const now = new Date();
  const isInr = org.currencyCode === 'INR';
  const mult = isInr ? 85 : 1;
  const prefix = orgKey === 'apex' ? 'APX' : 'HB';

  const owner = usersMap.get(orgKey === 'apex' ? 'owner@apexcloud.io' : 'owner@horizonbuilders.in') || Array.from(usersMap.values())[0];
  const alex = usersMap.get('alex@apexcloud.io') || owner;
  const salesExec = usersMap.get(orgKey === 'apex' ? 'sales.exec@apexcloud.io' : 'sales@horizonbuilders.in') || alex;
  const supportUser = usersMap.get(orgKey === 'apex' ? 'support@apexcloud.io' : 'support@horizonbuilders.in') || owner;
  const financeUser = usersMap.get(orgKey === 'apex' ? 'finance@apexcloud.io' : 'finance@horizonbuilders.in') || owner;
  const marketingUser = usersMap.get('marketing@apexcloud.io') || owner;
  const hrUser = usersMap.get('hr@apexcloud.io') || owner;
  const deptMgr = usersMap.get('dept.mgr@apexcloud.io') || owner;
  const empUser = usersMap.get('employee@apexcloud.io') || owner;
  const portalClient = usersMap.get('client@northstar.io') || null;
  const partnerVendor = usersMap.get('vendor@cloudops.io') || null;

  const salesReps = [owner, alex, salesExec, deptMgr, marketingUser].filter(Boolean);
  const supportReps = [supportUser, owner, empUser].filter(Boolean);
  const allTeam = [owner, alex, salesExec, marketingUser, supportUser, financeUser, hrUser, deptMgr, empUser].filter(Boolean);

  const branch = await prisma.organizationBranch.findFirst({ where: { organizationId: org.id }, orderBy: { isHeadquarters: 'desc' } });
  const salesDept = depts.get('SALES');
  const supportDept = depts.get('SUPPORT');
  const financeDept = depts.get('FINANCE');
  const opsDept = depts.get('HR_OPS');

  const leadSources = await prisma.leadSource.findMany({ where: { organizationId: org.id } });
  const pipeline = await prisma.pipeline.findFirst({
    where: { organizationId: org.id },
    include: { stages: { orderBy: { sortOrder: 'asc' } } },
  });
  const slaPolicy = await prisma.slaPolicy.findFirst({ where: { organizationId: org.id } });
  const warehouse = await prisma.warehouse.findFirst({ where: { organizationId: org.id } });

  // 1. Customers & Contacts (ensure 36 total)
  let customers = await prisma.customer.findMany({ where: { organizationId: org.id }, orderBy: { createdAt: 'asc' } });
  const neededCustomers = Math.max(0, 36 - customers.length);
  const northstarCust = orgKey === 'apex'
    ? customers.find((c) => c.email === 'client@northstar.io') || customers[0]
    : customers[0];

  for (let i = 0; i < neededCustomers; i++) {
    const idx = customers.length + i;
    const [comp, ind, seg] = COMPANY_PROFILES[idx % COMPANY_PROFILES.length];
    const [fn, ln] = PERSON_NAMES[idx % PERSON_NAMES.length];
    const ownerPick = salesReps[idx % salesReps.length];
    const healthBand = idx % 7 === 0 ? 'AT_RISK' : idx % 3 === 0 ? 'NEEDS_ATTENTION' : 'HEALTHY';
    const healthScore = healthBand === 'HEALTHY' ? 80 + (idx % 16) : healthBand === 'NEEDS_ATTENTION' ? 58 + (idx % 15) : 34 + (idx % 18);
    const createdCust = await prisma.customer.create({
      data: {
        organizationId: org.id,
        type: 'BUSINESS',
        name: `${comp} ${isInr ? 'India' : 'Corp'} #${idx + 1}`,
        email: `accounts+${prefix.toLowerCase()}-${idx + 1}@demo-client.example`,
        phone: isInr ? `+91-98200-${10000 + idx}` : `+1-415-555-${1100 + idx}`,
        industry: ind,
        segment: seg,
        lifetimeValue: (12000 + idx * 2850) * mult,
        healthStatus: healthBand,
        healthScore,
        effortScore: 15 + ((idx * 9) % 70),
        ownerUserId: ownerPick.id,
        departmentId: (idx % 2 === 0 ? salesDept : supportDept)?.id ?? null,
        branchId: branch?.id ?? null,
      },
    });
    await prisma.contact.create({
      data: {
        organizationId: org.id,
        customerId: createdCust.id,
        firstName: fn,
        lastName: ln,
        email: `contact.${fn.toLowerCase()}.${idx + 1}@${comp.toLowerCase().replace(/[^a-z]/g, '')}.example`,
        designation: idx % 3 === 0 ? 'VP Operations' : idx % 3 === 1 ? 'Head of Procurement' : 'Director of IT',
        isPrimary: true,
      },
    });
  }
  customers = await prisma.customer.findMany({ where: { organizationId: org.id }, orderBy: { createdAt: 'asc' } });

  // 2. Leads (ensure 36 total)
  const leadCount = await prisma.lead.count({ where: { organizationId: org.id } });
  const leadStatuses = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'CONVERTED', 'LOST'];
  for (let i = leadCount; i < 36; i++) {
    const [fn, ln] = PERSON_NAMES[i % PERSON_NAMES.length];
    const [comp] = COMPANY_PROFILES[(i + 5) % COMPANY_PROFILES.length];
    const assignee = salesReps[i % salesReps.length];
    const isStale = i % 5 === 0;
    const status = leadStatuses[i % leadStatuses.length];
    await prisma.lead.create({
      data: {
        organizationId: org.id,
        sourceId: leadSources[i % Math.max(1, leadSources.length)]?.id ?? null,
        statusCode: status,
        firstName: fn,
        lastName: `${ln}`,
        email: `${fn.toLowerCase()}.${ln.toLowerCase()}.${i + 1}@${prefix.toLowerCase()}-lead.example`,
        phone: isInr ? `+91-98111-${20000 + i}` : `+1-646-555-${2100 + i}`,
        companyName: `${comp} Ventures`,
        jobTitle: i % 2 === 0 ? 'Director of Technology' : 'Procurement Lead',
        estimatedValue: (8500 + (i * 1950)) * mult,
        assignedToUserId: assignee.id,
        departmentId: salesDept?.id ?? null,
        branchId: branch?.id ?? null,
        createdAt: isStale ? new Date(now.getTime() - (8 + (i % 6)) * 86400_000) : new Date(now.getTime() - (i % 5) * 86400_000),
        lastContactedAt: isStale ? null : new Date(now.getTime() - (i % 4) * 86400_000),
        notes: isStale ? 'High-intent inbound demo inquiry pending follow-up (>7 days).' : `Inbound evaluation track #${i + 1} with technical review requested.`,
      },
    });
  }

  // 3. Opportunities (ensure 36 total)
  let opps = await prisma.opportunity.findMany({ where: { organizationId: org.id }, orderBy: { createdAt: 'asc' } });
  if (pipeline && pipeline.stages.length > 0 && opps.length < 36) {
    for (let i = opps.length; i < 36; i++) {
      const cust = customers[i % customers.length];
      const stage = pipeline.stages[i % pipeline.stages.length];
      const rep = salesReps[i % salesReps.length];
      const oppStatus = i % 6 === 0 ? 'WON' : i % 11 === 0 ? 'LOST' : 'OPEN';
      await prisma.opportunity.create({
        data: {
          organizationId: org.id,
          customerId: cust.id,
          pipelineId: pipeline.id,
          stageId: stage.id,
          title: `${cust.name.split(' #')[0]} · ${isInr ? 'Phase' : 'Rollout'} ${i + 1}`,
          value: (14000 + i * 3200) * mult,
          probability: oppStatus === 'WON' ? 100 : oppStatus === 'LOST' ? 0 : stage.probability,
          status: oppStatus,
          assignedToUserId: rep.id,
          departmentId: salesDept?.id ?? null,
          branchId: branch?.id ?? null,
          stageEnteredAt: new Date(now.getTime() - ((i % 24) * 86400_000)),
          expectedCloseDate: new Date(now.getTime() + ((i % 40) - 5) * 86400_000),
          closedAt: oppStatus === 'OPEN' ? null : new Date(now.getTime() - (i % 15) * 86400_000),
        },
      });
    }
    opps = await prisma.opportunity.findMany({ where: { organizationId: org.id }, orderBy: { createdAt: 'asc' } });
  }

  // 4. Quotations (ensure 36) & Invoices + Payments (ensure 36)
  const existingQuotes = await prisma.quotation.count({ where: { organizationId: org.id } });
  for (let i = existingQuotes + 1; i <= 36; i++) {
    const qNum = `${prefix}-QT-${String(i).padStart(4, '0')}`;
    const exists = await prisma.quotation.findFirst({ where: { organizationId: org.id, quotationNumber: qNum } });
    if (exists) continue;
    const cust = i <= 8 && northstarCust ? northstarCust : customers[i % customers.length];
    const opp = opps[i % Math.max(1, opps.length)];
    const subtotal = (4800 + i * 750) * mult;
    const taxAmt = isInr ? Math.round(subtotal * 0.18) : 0;
    const status = i % 4 === 0 ? 'APPROVED' : i % 5 === 0 ? 'PENDING_APPROVAL' : 'SENT';
    await prisma.quotation.create({
      data: {
        organizationId: org.id,
        quotationNumber: qNum,
        customerId: cust.id,
        opportunityId: opp?.id ?? null,
        status,
        subtotal,
        taxAmount: taxAmt,
        totalAmount: subtotal + taxAmt,
        validUntil: new Date(now.getTime() + (10 + i) * 86400_000),
        createdByUserId: salesExec.id,
        items: {
          create: [
            {
              name: isInr ? `Civil & Engineering Package Batch ${i}` : `Enterprise CRM Annual Seat Bundle #${i}`,
              quantity: 5 + (i % 10),
              unitPrice: Math.round(subtotal / (5 + (i % 10))),
              lineTotal: subtotal,
            },
          ],
        },
      },
    });
  }

  const existingInvs = await prisma.invoice.count({ where: { organizationId: org.id } });
  for (let i = existingInvs + 1; i <= 36; i++) {
    const invNum = `${prefix}-INV-${String(i).padStart(4, '0')}`;
    const exists = await prisma.invoice.findFirst({ where: { organizationId: org.id, invoiceNumber: invNum } });
    if (exists) continue;
    const cust = i <= 10 && northstarCust ? northstarCust : customers[i % customers.length];
    const subtotal = (3500 + i * 650) * mult;
    const taxRate = isInr ? 18 : 0;
    const taxAmt = isInr ? Math.round(subtotal * 0.18) : 0;
    const total = subtotal + taxAmt;
    const status = i % 3 === 0 ? 'PAID' : i % 4 === 0 ? 'OVERDUE' : i % 5 === 0 ? 'PARTIAL' : 'SENT';
    const paid = status === 'PAID' ? total : status === 'PARTIAL' ? Math.round(total * 0.5) : 0;
    const balance = total - paid;
    const inv = await prisma.invoice.create({
      data: {
        organizationId: org.id,
        invoiceNumber: invNum,
        customerId: cust.id,
        currencyCode: org.currencyCode,
        status,
        issueDate: new Date(now.getTime() - (i % 35) * 86400_000),
        dueDate: new Date(now.getTime() + (status === 'OVERDUE' ? -(5 + (i % 20)) : 14 + (i % 20)) * 86400_000),
        subtotal,
        taxType: isInr ? 'GST_INTRA' : 'STANDARD',
        taxRatePercent: taxRate,
        taxAmount: taxAmt,
        taxBreakdown: isInr ? { cgst: Math.round(taxAmt / 2), sgst: Math.round(taxAmt / 2), igst: 0 } : {},
        totalAmount: total,
        paidAmount: paid,
        balanceDue: balance,
        createdByUserId: financeUser.id,
        items: {
          create: [
            {
              name: isInr ? `Site Billing Milestone #${i}` : `Platform Subscription & Services Cycle #${i}`,
              quantity: 1,
              unitPrice: subtotal,
              lineTotal: subtotal,
            },
          ],
        },
      },
    });
    if (paid > 0) {
      const payNum = `${prefix}-PAY-${String(i).padStart(4, '0')}`;
      const payExists = await prisma.payment.findFirst({ where: { organizationId: org.id, paymentNumber: payNum } });
      if (!payExists) {
        await prisma.payment.create({
          data: {
            organizationId: org.id,
            customerId: cust.id,
            paymentNumber: payNum,
            amount: paid,
            method: i % 2 === 0 ? 'BANK_TRANSFER' : 'CARD',
            reference: `${prefix}-TXN-${10000 + i}`,
            recordedById: financeUser.id,
            allocations: { create: [{ invoiceId: inv.id, amount: paid }] },
            transactions: {
              create: [{ organizationId: org.id, entryType: 'CREDIT', amount: paid, gateway: 'MANUAL', immutableHash: `hash-${prefix}-${i}` }],
            },
          },
        });
      }
    }
  }

  // 5. Support Tickets (36) + Knowledge Articles (12)
  const ticketCount = await prisma.supportTicket.count({ where: { organizationId: org.id } });
  const tStatuses = ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'WAITING_FOR_CUSTOMER', 'ESCALATED', 'RESOLVED'];
  const tPriorities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
  const tSubjects = [
    'SSO Login SAML Certificate Renewal Help',
    'Invoice Tax Breakdown Configuration Query',
    'API Webhook Delivery Retry Verification',
    'Bulk Lead CSV Import Encoding Check',
    'Mobile Layout Table Export Adjustment',
    'Role Permission Scope Review Request',
    'Customer Portal Quote Sign-Off Access',
    'Custom Field Mapping on Deal Stage',
    'Report PDF Export Formatting Feedback',
  ];
  for (let i = ticketCount + 1; i <= 36; i++) {
    const tNum = `${prefix}-TKT-${String(i).padStart(4, '0')}`;
    const exists = await prisma.supportTicket.findFirst({ where: { organizationId: org.id, ticketNumber: tNum } });
    if (exists) continue;
    const cust = i <= 8 && northstarCust ? northstarCust : customers[i % customers.length];
    const st = tStatuses[i % tStatuses.length];
    const assignee = supportReps[i % supportReps.length];
    await prisma.supportTicket.create({
      data: {
        organizationId: org.id,
        ticketNumber: tNum,
        customerId: cust.id,
        slaPolicyId: slaPolicy?.id ?? null,
        categoryName: i % 3 === 0 ? 'Technical Integration' : i % 3 === 1 ? 'Billing & Quotes' : 'Account Access',
        priorityLevel: tPriorities[i % tPriorities.length],
        status: st,
        subject: `${tSubjects[i % tSubjects.length]} (#${i})`,
        description: `Customer requested investigation and resolution confirmation for ticket ${tNum}.`,
        assignedToUserId: assignee.id,
        reopenedCount: st === 'ESCALATED' ? 2 : 0,
        departmentHops: i % 4 === 0 ? 3 : 1,
        slaDueAt: new Date(now.getTime() + (st === 'ESCALATED' ? 4 : 24 + i) * 3600_000),
        resolvedAt: st === 'RESOLVED' ? new Date(now.getTime() - 86400_000) : null,
      },
    });
  }

  const kbCount = await prisma.knowledgeArticle.count({ where: { organizationId: org.id } });
  for (let i = kbCount + 1; i <= 12; i++) {
    const slug = `${prefix.toLowerCase()}-kb-guide-${i}`;
    const exists = await prisma.knowledgeArticle.findFirst({ where: { organizationId: org.id, slug } });
    if (exists) continue;
    await prisma.knowledgeArticle.create({
      data: {
        organizationId: org.id,
        title: `Standard Operating Guide #${i}: ${tSubjects[i % tSubjects.length]}`,
        slug,
        category: i % 2 === 0 ? 'Onboarding & Setup' : 'Billing & Security',
        content: `Step-by-step troubleshooting playbook #${i} authored by the ${org.name} support engineering team.`,
        isPublic: true,
        viewsCount: 15 + i * 7,
        authorUserId: supportUser.id,
      },
    });
  }

  // 6. Tasks (36 distributed across all team logins)
  const taskCount = await prisma.task.count({ where: { organizationId: org.id } });
  const taskStatuses = ['TODO', 'IN_PROGRESS', 'DONE'];
  const taskPriorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
  const taskTitles = [
    'Follow up on security questionnaire',
    'Prepare quarterly renewal deck',
    'Review custom discount approval notes',
    'Audit campaign attribution UTM tags',
    'Complete SLA post-mortem call',
    'Verify customer GST / Tax ID compliance',
    'Conduct team onboarding walkthrough',
    'Sync warehouse dispatch order confirmation',
  ];
  for (let i = taskCount; i < 36; i++) {
    const cust = customers[i % customers.length];
    const assignee = allTeam[i % allTeam.length];
    const status = taskStatuses[i % taskStatuses.length];
    const isOverdue = status !== 'DONE' && i % 5 === 0;
    const isUnbilled = status === 'DONE' && i % 4 === 0;
    await prisma.task.create({
      data: {
        organizationId: org.id,
        customerId: cust.id,
        departmentId: (i % 2 === 0 ? salesDept : opsDept)?.id ?? null,
        title: `${taskTitles[i % taskTitles.length]} — ${cust.name.split(' #')[0]} (#${i + 1})`,
        description: `Operational deliverable assigned to ${assignee.fullName}.`,
        priority: taskPriorities[i % taskPriorities.length],
        status,
        dueDate: new Date(now.getTime() + (isOverdue ? -(2 + (i % 5)) : 2 + (i % 18)) * 86400_000),
        completedAt: status === 'DONE' ? new Date(now.getTime() - (i % 5) * 86400_000) : null,
        isBilled: !isUnbilled,
        billableAmount: isUnbilled ? 950 * mult : 0,
        assignedToUserId: assignee.id,
        createdByUserId: owner.id,
      },
    });
  }

  // 7. Appointments (36 across the month)
  const apptCount = await prisma.appointment.count({ where: { organizationId: org.id } });
  for (let i = apptCount; i < 36; i++) {
    const cust = customers[i % customers.length];
    const assignee = allTeam[i % allTeam.length];
    const dayOffset = (i % 28) - 7;
    const start = new Date(now.getTime() + dayOffset * 86400_000 + (9 + (i % 7)) * 3600_000);
    await prisma.appointment.create({
      data: {
        organizationId: org.id,
        customerId: cust.id,
        assignedToUserId: assignee.id,
        title: `${i % 3 === 0 ? 'QBR Review' : i % 3 === 1 ? 'Product Walkthrough' : 'Contract Alignment'} · ${cust.name.split(' #')[0]}`,
        description: `Scheduled session with ${cust.name}.`,
        location: i % 2 === 0 ? 'Google Meet / Video' : 'Headquarters Conf Room B',
        startTime: start,
        endTime: new Date(start.getTime() + 3600_000),
        status: dayOffset < 0 ? 'COMPLETED' : 'SCHEDULED',
      },
    });
  }

  // 8. Customer Commitments (Promise Tracker - 36)
  const promiseCount = await prisma.customerCommitment.count({ where: { organizationId: org.id } });
  const pTypes = ['DELIVERY', 'PAYMENT', 'CALLBACK', 'PROPOSAL', 'ISSUE_RESOLUTION'];
  for (let i = promiseCount; i < 36; i++) {
    const cust = i < 6 && northstarCust ? northstarCust : customers[i % customers.length];
    const assignee = allTeam[i % allTeam.length];
    const status = i % 5 === 0 ? 'OVERDUE' : i % 3 === 0 ? 'FULFILLED' : 'ACTIVE';
    await prisma.customerCommitment.create({
      data: {
        organizationId: org.id,
        customerId: cust.id,
        responsibleUserId: assignee.id,
        title: `Promise #${i + 1}: ${i % 2 === 0 ? 'Deliver signed milestone update to' : 'Follow-up executive SLA report for'} ${cust.name.split(' #')[0]}`,
        type: pTypes[i % pTypes.length],
        priority: i % 4 === 0 ? 'CRITICAL' : i % 2 === 0 ? 'HIGH' : 'MEDIUM',
        status,
        source: i % 2 === 0 ? 'Executive Review Call' : 'Support Thread',
        dueDate: new Date(now.getTime() + (status === 'OVERDUE' ? -2 : 3 + (i % 14)) * 86400_000),
        completedAt: status === 'FULFILLED' ? new Date(now.getTime() - 86400_000) : null,
      },
    });
  }

  // 9. Unified Communication Threads (36)
  const convCount = await prisma.conversation.count({ where: { organizationId: org.id } });
  const channels = ['EMAIL', 'WHATSAPP', 'SMS', 'PHONE'];
  for (let i = convCount; i < 36; i++) {
    const cust = i < 6 && northstarCust ? northstarCust : customers[i % customers.length];
    const assignee = [supportUser, salesExec, alex, marketingUser, empUser][i % 5] || owner;
    const ch = channels[i % channels.length];
    await prisma.conversation.create({
      data: {
        organizationId: org.id,
        customerId: cust.id,
        channelType: ch,
        subject: `${ch} Inquiry #${i + 1} · ${cust.name.split(' #')[0]}`,
        status: i % 4 === 0 ? 'RESOLVED' : i % 2 === 0 ? 'ASSIGNED' : 'OPEN',
        assignedToUserId: assignee.id,
        participants: { create: [{ externalHandle: cust.email || 'client@example.com', role: 'CUSTOMER' }] },
        messages: {
          create: [
            {
              organizationId: org.id,
              senderType: 'CUSTOMER',
              body: `Hello team, checking status on cycle #${i + 1} deliverables and schedule.`,
              deliveryStatus: 'DELIVERED',
            },
            {
              organizationId: org.id,
              senderType: 'AGENT',
              senderUserId: assignee.id,
              body: `Hi! We have logged this update under ${org.name} and scheduled confirmation.`,
              deliveryStatus: 'SENT',
            },
          ],
        },
      },
    });
  }

  // 10. Marketing Campaigns (16)
  const campCount = await prisma.campaign.count({ where: { organizationId: org.id } });
  for (let i = campCount; i < 16; i++) {
    const budget = (4500 + i * 1200) * mult;
    await prisma.campaign.create({
      data: {
        organizationId: org.id,
        name: `${isInr ? 'India EPC & Infra' : 'Q4 Pipeline'} Growth Campaign #${i + 1}`,
        channel: i % 4 === 0 ? 'SMS' : i % 4 === 1 ? 'REFERRAL' : 'EMAIL',
        status: i % 3 === 0 ? 'COMPLETED' : i % 4 === 0 ? 'DRAFT' : 'ACTIVE',
        budget,
        actualSpend: Math.round(budget * 0.72),
        attributedRev: Math.round(budget * 3.4),
        subject: `ZYRA Suite Briefing Series #${i + 1}`,
        content: 'Automated multi-touch enterprise customer outreach sequence.',
      },
    });
  }

  // 11. Inventory Products (35), Sales Orders (35 for Partner Portal!), & Purchase Orders
  const invProdCount = await prisma.inventoryProduct.count({ where: { organizationId: org.id } });
  const invProducts = [];
  for (let i = invProdCount + 1; i <= 35; i++) {
    const sku = `${prefix}-SKU-${String(i).padStart(4, '0')}`;
    const exists = await prisma.inventoryProduct.findFirst({ where: { organizationId: org.id, sku } });
    if (exists) {
      invProducts.push(exists);
      continue;
    }
    const created = await prisma.inventoryProduct.create({
      data: {
        organizationId: org.id,
        warehouseId: warehouse?.id ?? null,
        sku,
        name: isInr ? `Site Safety & Structural Kit #${i}` : `Enterprise Deployment Hardware Node #${i}`,
        category: i % 2 === 0 ? 'Hardware' : 'Field Kit',
        unitPrice: (120 + i * 25) * mult,
        costPrice: (65 + i * 15) * mult,
        stockQuantity: 15 + ((i * 7) % 140),
        reorderLevel: 20,
      },
    });
    invProducts.push(created);
  }
  const allInvProds = invProducts.length > 0 ? invProducts : await prisma.inventoryProduct.findMany({ where: { organizationId: org.id } });

  const soCount = await prisma.salesOrder.count({ where: { organizationId: org.id } });
  const soStatuses = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED'];
  if (allInvProds.length > 0) {
    for (let i = soCount + 1; i <= 35; i++) {
      const orderNum = `${prefix}-SO-${String(i).padStart(4, '0')}`;
      const exists = await prisma.salesOrder.findFirst({ where: { organizationId: org.id, orderNumber: orderNum } });
      if (exists) continue;
      const cust = customers[i % customers.length];
      const itemProd = allInvProds[i % allInvProds.length];
      const qty = 5 + (i % 12);
      await prisma.salesOrder.create({
        data: {
          organizationId: org.id,
          customerId: cust.id,
          orderNumber: orderNum,
          status: soStatuses[i % soStatuses.length],
          totalAmount: Number(itemProd.unitPrice) * qty,
          partnerUserId: partnerVendor ? partnerVendor.id : null,
          items: { create: [{ inventoryProductId: itemProd.id, quantity: qty, unitPrice: itemProd.unitPrice }] },
        },
      });
    }
  }

  // 12. Documents (35, with 10 shared on Portal) & Contracts (24)
  const docCount = await prisma.document.count({ where: { organizationId: org.id } });
  for (let i = docCount; i < 35; i++) {
    const cust = i < 10 && northstarCust ? northstarCust : customers[i % customers.length];
    await prisma.document.create({
      data: {
        organizationId: org.id,
        customerId: cust.id,
        folder: i % 3 === 0 ? 'Contracts' : i % 3 === 1 ? 'Compliance & KYC' : 'Proposals',
        category: i % 2 === 0 ? 'CONTRACT' : 'DOCUMENT',
        title: `${cust.name.split(' #')[0]} — Agreement & Specification Pack #${i + 1}`,
        currentVersion: 1,
        isSharedPortal: i < 12,
        expiresAt: new Date(now.getTime() + (30 + i * 5) * 86400_000),
        createdByUserId: owner.id,
      },
    });
  }

  const contractCount = await prisma.contract.count({ where: { organizationId: org.id } });
  for (let i = contractCount + 1; i <= 24; i++) {
    const cNum = `${prefix}-CTR-${String(i).padStart(4, '0')}`;
    const exists = await prisma.contract.findFirst({ where: { organizationId: org.id, contractNumber: cNum } });
    if (exists) continue;
    const cust = customers[i % customers.length];
    await prisma.contract.create({
      data: {
        organizationId: org.id,
        customerId: cust.id,
        title: `${cust.name.split(' #')[0]} Annual Service Agreement #${i}`,
        contractNumber: cNum,
        status: i % 5 === 0 ? 'PENDING_SIGNATURE' : 'ACTIVE',
        value: (15000 + i * 2400) * mult,
        startDate: new Date(now.getTime() - 180 * 86400_000),
        endDate: new Date(now.getTime() + (i <= 5 ? 10 + i * 3 : 90 + i * 5) * 86400_000),
        autoRenew: i % 2 === 0,
      },
    });
  }

  // 13. Decision Journal Entries (14)
  const decisionCount = await prisma.decisionJournalEntry.count({ where: { organizationId: org.id } });
  for (let i = decisionCount; i < 14; i++) {
    await prisma.decisionJournalEntry.create({
      data: {
        organizationId: org.id,
        decisionMakerId: i % 2 === 0 ? owner.id : deptMgr.id,
        title: `Strategic Review #${i + 1}: ${i % 2 === 0 ? 'Department SLA Specialization & Routing' : 'Enterprise Discount Guardrail Revision'}`,
        businessContext: `Quarterly review cycle ${i + 1} across ${org.name}.`,
        problem: 'Need tighter cross-team visibility while reducing ticket hops and approval bottlenecks.',
        alternatives: ['Manual weekly spreadsheets', 'Automated workflow escalation + department menus'],
        expectedOutcome: 'Improve conversion efficiency by 14% and cut SLA breach risk.',
        tags: ['Operations', 'Revenue', 'Governance'],
      },
    });
  }

  void portalClient;
  void financeDept;
}

async function ensureRichDemoData(prisma) {
  const apex = await prisma.organization.findUnique({ where: { slug: 'apex-cloud-systems' } });
  const horizon = await prisma.organization.findUnique({ where: { slug: 'horizon-builders' } });
  if (!apex && !horizon) return;

  const { orgDepts, orgUsers } = await ensureUsersAndMemberships(prisma, apex, horizon);
  await seedRichOrgVolume(prisma, apex, 'apex', orgDepts.apex, orgUsers.apex);
  await seedRichOrgVolume(prisma, horizon, 'horizon', orgDepts.horizon, orgUsers.horizon);
}

module.exports = {
  DEMO_LOGIN_ACCOUNTS,
  ensureRichDemoData,
};

