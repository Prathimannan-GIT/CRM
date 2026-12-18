'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Download,
  FileSpreadsheet,
  Mail,
  Play,
  Printer,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest, ApiError } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import {
  Badge,
  Button,
  Card,
  Input,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  StatCard,
} from '@/components/ui/primitives';
import { downloadCsv, downloadExcel, formatCurrency, formatDate } from '@/lib/utils';

type ReportTab = 'SALES' | 'LEADS_MKT' | 'FINANCE' | 'SUPPORT_WF' | 'TEAM_RETENTION' | 'CUSTOM';
type CustomEntity =
  | 'LEADS'
  | 'CUSTOMERS'
  | 'OPPORTUNITIES'
  | 'INVOICES'
  | 'TICKETS'
  | 'TASKS'
  | 'CAMPAIGNS'
  | 'PAYMENTS'
  | 'COMMITMENTS';

interface ReportsOverviewData {
  currencyCode: string;
  salesPerformance: {
    totalDeals: number;
    wonDeals: number;
    lostDeals: number;
    openDeals: number;
    openValue: number;
    wonValue: number;
    winRatePercent: number;
    byStage: Array<{ stage: string; count: number; value: number }>;
    byOwner: Array<{ name: string; deals: number; won: number; value: number }>;
  };
  leadConversion: {
    totalLeads: number;
    converted: number;
    conversionRate: number;
    byStatus: Array<{ status: string; count: number; value: number }>;
    bySource: Array<{ source: string; count: number }>;
  };
  customerAcquisitionAndRetention: {
    totalCustomers: number;
    healthy: number;
    needsAttention: number;
    atRisk: number;
    retentionRate: number;
    topCustomers: Array<{
      id: string;
      name: string;
      industry: string;
      ltv: number;
      healthStatus: string;
      healthScore: number;
      effortScore: number;
    }>;
  };
  revenueAndInvoices: {
    totalBilled: number;
    totalCollected: number;
    outstanding: number;
    taxTotal: number;
    overdueCount: number;
    overdueAmount: number;
    monthlyTrend: Array<{ month: string; billed: number; collected: number }>;
    overdueInvoices: Array<{
      invoiceNumber: string;
      customerName: string;
      balanceDue: number;
      currencyCode: string;
      dueDate: string;
      status: string;
    }>;
  };
  marketingRoi: {
    campaignCount: number;
    spend: number;
    attributedRevenue: number;
    formSubmissions: number;
    roiPercent: number;
    campaigns: Array<{
      name: string;
      channel: string;
      status: string;
      budget: number;
      spend: number;
      attributedRevenue: number;
      roiPercent: number;
    }>;
  };
  supportPerformance: {
    totalTickets: number;
    open: number;
    resolved: number;
    escalated: number;
    resolutionRate: number;
    byPriority: Array<{ priority: string; count: number }>;
  };
  workflowEfficiency: {
    totalExecutions: number;
    succeeded: number;
    failed: number;
    testRuns: number;
    successRate: number;
    recentExecutions: Array<{
      workflowName: string;
      status: string;
      isTestMode: boolean;
      startedAt: string;
    }>;
  };
  employeeProductivity: Array<{
    name: string;
    totalTasks: number;
    completedTasks: number;
    overdueTasks: number;
    completionRate: number;
    promisesFulfilled: number;
    totalPromises: number;
  }>;
  departmentProductivity: Array<{
    name: string;
    code: string;
    tasksTotal: number;
    tasksCompleted: number;
    completionRate: number;
    dealsCount: number;
    pipelineValue: number;
  }>;
}

export default function ReportsPage() {
  const { activeOrgId, user } = useAuthStore();
  const [tab, setTab] = useState<ReportTab>('SALES');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [branchId, setBranchId] = useState('');

  // Custom builder state
  const [entity, setEntity] = useState<CustomEntity>('LEADS');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const [customRows, setCustomRows] = useState<Array<Record<string, unknown>>>([]);
  const [selectedCols, setSelectedCols] = useState<string[]>([]);

  // Email modal
  const [emailOpen, setEmailOpen] = useState(false);
  const [toEmail, setToEmail] = useState(user?.email || '');
  const [emailTitle, setEmailTitle] = useState('Zyra CRM Executive Business Report');

  const queryParams = new URLSearchParams();
  if (startDate) queryParams.set('startDate', startDate);
  if (endDate) queryParams.set('endDate', endDate);
  if (departmentId) queryParams.set('departmentId', departmentId);
  if (branchId) queryParams.set('branchId', branchId);

  const { data: overview, isLoading } = useQuery({
    queryKey: ['reports-overview', activeOrgId, startDate, endDate, departmentId, branchId],
    queryFn: () => apiRequest<ReportsOverviewData>(`/reports/overview?${queryParams.toString()}`),
    enabled: Boolean(activeOrgId),
  });

  const { data: orgDetails } = useQuery({
    queryKey: ['reports-org-filters', activeOrgId],
    queryFn: () =>
      apiRequest<{
        departments: Array<{ id: string; name: string }>;
        branches: Array<{ id: string; name: string }>;
      }>(`/organizations/${activeOrgId}`),
    enabled: Boolean(activeOrgId),
  });

  const runCustomMutation = useMutation({
    mutationFn: () =>
      apiRequest<Array<Record<string, unknown>>>('/reports/custom', {
        method: 'POST',
        body: JSON.stringify({
          entity,
          statusFilter: statusFilter.trim() || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          sortDir,
          limit: 100,
        }),
      }),
    onSuccess: (rows) => {
      setCustomRows(rows);
      setSelectedCols(rows.length > 0 ? Object.keys(rows[0]) : []);
      toast.success(`Generated ${rows.length} record(s) for ${entity}`);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to generate report'),
  });

  const emailReportMutation = useMutation({
    mutationFn: () =>
      apiRequest<{ status: string; error?: string; to: string }>('/reports/email', {
        method: 'POST',
        body: JSON.stringify({
          toEmail,
          title: emailTitle,
          rows: filteredCustomRows.length > 0 ? filteredCustomRows : overview?.salesPerformance.byOwner,
        }),
      }),
    onSuccess: (res) => {
      setEmailOpen(false);
      if (res.status === 'SENT') {
        toast.success(`Report emailed to ${res.to}`);
      } else {
        toast.info(res.error || 'Report logged. Configure SMTP in Integrations to deliver live email.');
      }
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to email report'),
  });

  const visibleCols = useMemo(() => {
    if (customRows.length === 0) return [];
    const all = Object.keys(customRows[0]);
    return selectedCols.length > 0 ? all.filter((c) => selectedCols.includes(c)) : all;
  }, [customRows, selectedCols]);

  const filteredCustomRows = useMemo(() => {
    if (customRows.length === 0 || visibleCols.length === 0) return [];
    return customRows.map((row) => {
      const next: Record<string, unknown> = {};
      for (const col of visibleCols) next[col] = row[col];
      return next;
    });
  }, [customRows, visibleCols]);

  const cur = overview?.currencyCode || 'USD';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Business Intelligence"
        subtitle="Filterable live reports across sales, leads, marketing ROI, finance, support, team productivity, and custom builder."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setEmailOpen(true)}>
              <Mail className="h-3.5 w-3.5" /> Email Report
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" /> Print / PDF
            </Button>
          </>
        }
      />

      {/* Global Filter Bar */}
      <Card className="p-3.5 print:hidden">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 items-end">
          <div>
            <label className="text-[11px] font-medium text-muted-foreground">From Date</label>
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="mt-1" />
          </div>
          <div>
            <label className="text-[11px] font-medium text-muted-foreground">To Date</label>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="mt-1" />
          </div>
          <div>
            <label className="text-[11px] font-medium text-muted-foreground">Department</label>
            <Select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} className="mt-1">
              <option value="">All Departments</option>
              {orgDetails?.departments?.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="text-[11px] font-medium text-muted-foreground">Branch</label>
            <Select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="mt-1">
              <option value="">All Branches</option>
              {orgDetails?.branches?.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setStartDate('');
              setEndDate('');
              setDepartmentId('');
              setBranchId('');
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Filters
          </Button>
        </div>
      </Card>

      {/* Report Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-2 print:hidden">
        {[
          { id: 'SALES' as const, label: 'Sales Performance' },
          { id: 'LEADS_MKT' as const, label: 'Leads & Marketing ROI' },
          { id: 'FINANCE' as const, label: 'Revenue & Outstanding' },
          { id: 'SUPPORT_WF' as const, label: 'Support & Workflows' },
          { id: 'TEAM_RETENTION' as const, label: 'Team & Retention' },
          { id: 'CUSTOM' as const, label: 'Custom Report Builder' },
        ].map((t) => (
          <Button key={t.id} variant={tab === t.id ? 'primary' : 'ghost'} size="sm" onClick={() => setTab(t.id)}>
            {t.label}
          </Button>
        ))}
      </div>

      {isLoading || !overview ? (
        <Skeleton className="h-80 w-full" />
      ) : (
        <>
          {/* Summary KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Sales Win Rate"
              value={`${overview.salesPerformance.winRatePercent}%`}
              hint={`${overview.salesPerformance.wonDeals} won Â· ${overview.salesPerformance.openDeals} open (${formatCurrency(overview.salesPerformance.openValue, cur)})`}
              tone="violet"
            />
            <StatCard
              label="Lead Conversion"
              value={`${overview.leadConversion.conversionRate}%`}
              hint={`${overview.leadConversion.converted}/${overview.leadConversion.totalLeads} converted`}
            />
            <StatCard
              label="Revenue Collected"
              value={formatCurrency(overview.revenueAndInvoices.totalCollected, cur)}
              hint={`Outstanding: ${formatCurrency(overview.revenueAndInvoices.outstanding, cur)}`}
              tone="success"
            />
            <StatCard
              label="Support & SLA Resolution"
              value={`${overview.supportPerformance.resolutionRate}%`}
              hint={`${overview.supportPerformance.resolved}/${overview.supportPerformance.totalTickets} resolved Â· ${overview.supportPerformance.escalated} escalated`}
            />
          </div>

          {tab === 'SALES' && (
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-semibold">Pipeline by Stage</h2>
                  <Badge variant="violet">{overview.salesPerformance.totalDeals} deals</Badge>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.salesPerformance.byStage}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="stage" fontSize={11} />
                      <YAxis fontSize={11} />
                      <Tooltip />
                      <Bar dataKey="value" fill="#FF6B00" radius={[6, 6, 0, 0]} name="Stage Value" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold">Sales Representative Performance</h2>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => downloadCsv('zyra-sales-by-rep.csv', overview.salesPerformance.byOwner)}
                  >
                    <Download className="h-3.5 w-3.5" /> CSV
                  </Button>
                </div>
                <div className="divide-y divide-border text-xs">
                  {overview.salesPerformance.byOwner.length === 0 ? (
                    <p className="py-6 text-center text-muted-foreground">No deals recorded in selected period.</p>
                  ) : (
                    overview.salesPerformance.byOwner.map((rep) => (
                      <div key={rep.name} className="flex items-center justify-between py-2.5">
                        <div>
                          <p className="font-semibold">{rep.name}</p>
                          <p className="text-muted-foreground">{rep.deals} deals Â· {rep.won} won</p>
                        </div>
                        <span className="font-semibold tabular-nums">{formatCurrency(rep.value, cur)}</span>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            </div>
          )}

          {tab === 'LEADS_MKT' && (
            <div className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-2">
                <Card className="p-5">
                  <h2 className="text-sm font-semibold mb-3">Leads by Status</h2>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={overview.leadConversion.byStatus}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                        <XAxis dataKey="status" fontSize={11} />
                        <YAxis fontSize={11} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#1C1E22" radius={[6, 6, 0, 0]} name="Leads" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <Card className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold">Lead Sources & Attribution</h2>
                    <Badge variant="primary">{overview.marketingRoi.formSubmissions} web form submissions</Badge>
                  </div>
                  <div className="divide-y divide-border text-xs">
                    {overview.leadConversion.bySource.map((src) => (
                      <div key={src.source} className="flex items-center justify-between py-2.5">
                        <span className="font-medium">{src.source}</span>
                        <Badge>{src.count} leads</Badge>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>

              <Card className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold">Marketing Campaigns ROI ({overview.marketingRoi.roiPercent}%)</h2>
                    <p className="text-xs text-muted-foreground">
                      Total Spend: {formatCurrency(overview.marketingRoi.spend, cur)} Â· Attributed Revenue:{' '}
                      {formatCurrency(overview.marketingRoi.attributedRevenue, cur)}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => downloadCsv('zyra-marketing-roi.csv', overview.marketingRoi.campaigns)}
                  >
                    <Download className="h-3.5 w-3.5" /> Export ROI CSV
                  </Button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border bg-muted/50 text-[11px] uppercase text-muted-foreground">
                      <tr>
                        <th className="p-2.5">Campaign</th>
                        <th className="p-2.5">Channel</th>
                        <th className="p-2.5">Status</th>
                        <th className="p-2.5">Budget / Spend</th>
                        <th className="p-2.5">Attributed Rev</th>
                        <th className="p-2.5">ROI %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {overview.marketingRoi.campaigns.map((c) => (
                        <tr key={c.name}>
                          <td className="p-2.5 font-medium">{c.name}</td>
                          <td className="p-2.5">{c.channel}</td>
                          <td className="p-2.5"><Badge>{c.status}</Badge></td>
                          <td className="p-2.5 tabular-nums">{formatCurrency(c.spend, cur)}</td>
                          <td className="p-2.5 tabular-nums">{formatCurrency(c.attributedRevenue, cur)}</td>
                          <td className="p-2.5 font-semibold">{c.roiPercent}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          )}

          {tab === 'FINANCE' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-4">
                <StatCard label="Total Billed" value={formatCurrency(overview.revenueAndInvoices.totalBilled, cur)} />
                <StatCard label="Total Collected" value={formatCurrency(overview.revenueAndInvoices.totalCollected, cur)} tone="success" />
                <StatCard label="Tax / GST Total" value={formatCurrency(overview.revenueAndInvoices.taxTotal, cur)} />
                <StatCard
                  label="Overdue Invoices"
                  value={overview.revenueAndInvoices.overdueCount}
                  hint={formatCurrency(overview.revenueAndInvoices.overdueAmount, cur)}
                  tone={overview.revenueAndInvoices.overdueCount > 0 ? 'danger' : 'default'}
                />
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <Card className="p-5">
                  <h2 className="text-sm font-semibold mb-3">Monthly Billed vs Collected Trend</h2>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={overview.revenueAndInvoices.monthlyTrend}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                        <XAxis dataKey="month" fontSize={11} />
                        <YAxis fontSize={11} />
                        <Tooltip />
                        <Area type="monotone" dataKey="billed" stroke="#FF6B00" fill="#FF6B00" fillOpacity={0.2} name="Billed" />
                        <Area type="monotone" dataKey="collected" stroke="#1C1E22" fill="#1C1E22" fillOpacity={0.25} name="Collected" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <Card className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold">Overdue Invoices Aging</h2>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => downloadCsv('zyra-overdue-invoices.csv', overview.revenueAndInvoices.overdueInvoices)}
                    >
                      <Download className="h-3.5 w-3.5" /> CSV
                    </Button>
                  </div>
                  {overview.revenueAndInvoices.overdueInvoices.length === 0 ? (
                    <p className="py-10 text-center text-xs text-muted-foreground">Zero overdue invoices.</p>
                  ) : (
                    <div className="divide-y divide-border text-xs">
                      {overview.revenueAndInvoices.overdueInvoices.map((inv) => (
                        <div key={inv.invoiceNumber} className="flex items-center justify-between py-2.5">
                          <div>
                            <p className="font-semibold">{inv.invoiceNumber} Â· {inv.customerName}</p>
                            <p className="text-muted-foreground">Due {formatDate(inv.dueDate)}</p>
                          </div>
                          <span className="font-semibold text-[#E05A00] tabular-nums">
                            {formatCurrency(inv.balanceDue, inv.currencyCode)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            </div>
          )}

          {tab === 'SUPPORT_WF' && (
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold">Support SLA & Priority Mix</h2>
                  <Badge variant="warning">{overview.supportPerformance.open} open tickets</Badge>
                </div>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.supportPerformance.byPriority}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="priority" fontSize={11} />
                      <YAxis fontSize={11} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#FF6B00" radius={[6, 6, 0, 0]} name="Tickets" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold">Workflow Automation Efficiency ({overview.workflowEfficiency.successRate}%)</h2>
                  <Badge variant="success">{overview.workflowEfficiency.succeeded} succeeded</Badge>
                </div>
                <div className="divide-y divide-border text-xs">
                  {overview.workflowEfficiency.recentExecutions.length === 0 ? (
                    <p className="py-8 text-center text-muted-foreground">No workflow executions recorded yet.</p>
                  ) : (
                    overview.workflowEfficiency.recentExecutions.map((ex, i) => (
                      <div key={i} className="flex items-center justify-between py-2">
                        <div>
                          <p className="font-medium">{ex.workflowName}</p>
                          <p className="text-[11px] text-muted-foreground">{formatDate(ex.startedAt)}</p>
                        </div>
                        <Badge variant={ex.status === 'FAILED' ? 'danger' : 'success'}>{ex.status}</Badge>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            </div>
          )}

          {tab === 'TEAM_RETENTION' && (
            <div className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-2">
                <Card className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold">Employee Task & Promise Productivity</h2>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => downloadCsv('zyra-employee-productivity.csv', overview.employeeProductivity)}
                    >
                      <Download className="h-3.5 w-3.5" /> CSV
                    </Button>
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {overview.employeeProductivity.map((emp) => (
                      <div key={emp.name} className="rounded-lg border border-border p-3 text-xs flex justify-between items-center">
                        <div>
                          <p className="font-semibold">{emp.name}</p>
                          <p className="text-muted-foreground">
                            Tasks: {emp.completedTasks}/{emp.totalTasks} Â· Promises: {emp.promisesFulfilled}/{emp.totalPromises}
                          </p>
                        </div>
                        <Badge variant="primary">{emp.completionRate}%</Badge>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card className="p-5 space-y-3">
                  <h2 className="text-sm font-semibold">Department Productivity</h2>
                  <div className="divide-y divide-border text-xs">
                    {overview.departmentProductivity.map((d) => (
                      <div key={d.code} className="flex items-center justify-between py-2.5">
                        <div>
                          <p className="font-semibold">{d.name} ({d.code})</p>
                          <p className="text-muted-foreground">
                            {d.tasksCompleted}/{d.tasksTotal} tasks done Â· {d.dealsCount} deals
                          </p>
                        </div>
                        <span className="font-semibold tabular-nums">{formatCurrency(d.pipelineValue, cur)}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>

              <Card className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold">
                      Customer Acquisition & Retention ({overview.customerAcquisitionAndRetention.retentionRate}% Healthy)
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Healthy: {overview.customerAcquisitionAndRetention.healthy} Â· Needs Attention:{' '}
                      {overview.customerAcquisitionAndRetention.needsAttention} Â· At Risk:{' '}
                      {overview.customerAcquisitionAndRetention.atRisk}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => downloadExcel('zyra-customer-retention.xls', overview.customerAcquisitionAndRetention.topCustomers)}
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" /> Export Excel
                  </Button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border bg-muted/50 text-[11px] uppercase text-muted-foreground">
                      <tr>
                        <th className="p-2.5">Customer</th>
                        <th className="p-2.5">Industry</th>
                        <th className="p-2.5">LTV</th>
                        <th className="p-2.5">Health Score</th>
                        <th className="p-2.5">Effort Score</th>
                        <th className="p-2.5">Band</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {overview.customerAcquisitionAndRetention.topCustomers.map((c) => (
                        <tr key={c.id}>
                          <td className="p-2.5 font-medium">{c.name}</td>
                          <td className="p-2.5">{c.industry}</td>
                          <td className="p-2.5 tabular-nums font-semibold">{formatCurrency(c.ltv, cur)}</td>
                          <td className="p-2.5">{c.healthScore}/100</td>
                          <td className="p-2.5">{c.effortScore}/100</td>
                          <td className="p-2.5">
                            <Badge variant={c.healthStatus === 'HEALTHY' ? 'success' : c.healthStatus === 'AT_RISK' ? 'danger' : 'warning'}>
                              {c.healthStatus}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          )}

          {tab === 'CUSTOM' && (
            <Card className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold">Custom Report Builder</h2>
                  <p className="text-xs text-muted-foreground">
                    Query any live CRM entity, pick columns, sort, export CSV/Excel, or email to your team.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Select value={entity} onChange={(e) => setEntity(e.target.value as CustomEntity)} className="w-44">
                    <option value="LEADS">Leads</option>
                    <option value="CUSTOMERS">Customers</option>
                    <option value="OPPORTUNITIES">Opportunities</option>
                    <option value="INVOICES">Invoices</option>
                    <option value="PAYMENTS">Payments</option>
                    <option value="TICKETS">Support Tickets</option>
                    <option value="TASKS">Tasks</option>
                    <option value="CAMPAIGNS">Campaigns</option>
                    <option value="COMMITMENTS">Customer Promises</option>
                  </Select>
                  <Input
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    placeholder="Status filter (optional)..."
                    className="w-44"
                  />
                  <Select value={sortDir} onChange={(e) => setSortDir(e.target.value as 'asc' | 'desc')} className="w-36">
                    <option value="desc">Newest / Highest</option>
                    <option value="asc">Oldest / Lowest</option>
                  </Select>
                  <Button size="sm" onClick={() => runCustomMutation.mutate()} disabled={runCustomMutation.isPending}>
                    <Play className="h-3.5 w-3.5" /> Run Report
                  </Button>
                  {filteredCustomRows.length > 0 && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => downloadCsv(`zyra-${entity.toLowerCase()}-report.csv`, filteredCustomRows)}
                      >
                        <Download className="h-3.5 w-3.5" /> CSV
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => downloadExcel(`zyra-${entity.toLowerCase()}-report.xls`, filteredCustomRows)}
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
                      </Button>
                    </>
                  )}
                </div>
              </div>

              {customRows.length > 0 && (
                <>
                  <div className="flex flex-wrap gap-2 items-center text-xs">
                    <span className="font-medium text-muted-foreground">Columns:</span>
                    {Object.keys(customRows[0]).map((col) => (
                      <label key={col} className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedCols.includes(col)}
                          onChange={(e) => {
                            if (e.target.checked) setSelectedCols((prev) => [...prev, col]);
                            else setSelectedCols((prev) => prev.filter((c) => c !== col));
                          }}
                        />
                        {col}
                      </label>
                    ))}
                  </div>

                  <div className="overflow-x-auto max-h-96 border border-border rounded-lg">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-muted/50 border-b border-border">
                        <tr>
                          {visibleCols.map((col) => (
                            <th key={col} className="p-2.5 font-semibold whitespace-nowrap">{col}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {filteredCustomRows.map((row, idx) => (
                          <tr key={idx} className="hover:bg-muted/30">
                            {visibleCols.map((col) => (
                              <td key={col} className="p-2.5 truncate max-w-[220px]">
                                {String(row[col] ?? 'â€”')}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </Card>
          )}
        </>
      )}

      <Modal open={emailOpen} onClose={() => setEmailOpen(false)} title="Email Business Report">
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium">Recipient Email *</label>
            <Input
              type="email"
              value={toEmail}
              onChange={(e) => setToEmail(e.target.value)}
              placeholder="manager@company.com"
              className="mt-1"
            />
          </div>
          <div>
            <label className="text-xs font-medium">Report Title</label>
            <Input value={emailTitle} onChange={(e) => setEmailTitle(e.target.value)} className="mt-1" />
          </div>
          <p className="text-[11px] text-muted-foreground">
            Includes live KPI summary{filteredCustomRows.length > 0 ? ` and ${filteredCustomRows.length} custom report rows.` : ' and sales rep breakdown.'}
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEmailOpen(false)}>Cancel</Button>
            <Button onClick={() => emailReportMutation.mutate()} disabled={!toEmail || emailReportMutation.isPending}>
              <Mail className="h-3.5 w-3.5" /> Send Email
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
