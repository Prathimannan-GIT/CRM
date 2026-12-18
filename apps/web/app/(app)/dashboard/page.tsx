'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  ArrowDownToLine,
  Briefcase,
  Calendar,
  CheckCircle2,
  CreditCard,
  DollarSign,
  SlidersHorizontal,
  Target,
  TrendingUp,
  Users,
  AlertTriangle,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api-client';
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
import { downloadCsv, formatCurrency, formatDate } from '@/lib/utils';

interface DashboardOverview {
  currencyCode: string;
  metrics: {
    totalRevenue: number;
    monthlyRevenue: number;
    pipelineValue: number;
    weightedPipelineValue: number;
    totalCustomers: number;
    newLeads: number;
    convertedLeads: number;
    conversionPercentage: number;
    openOpportunities: number;
    pendingTasks: number;
    overdueTasks: number;
    outstandingInvoicesAmount: number;
    outstandingInvoicesCount: number;
    customerRetention: number;
    employeeProductivity: number;
  };
  charts: {
    revenueTrend: Array<{ month: string; billed: number; collected: number }>;
    pipelineByStage: Array<{ stage: string; value: number; count: number }>;
  };
  upcomingAppointments: Array<{ id: string; title: string; startTime: string; location?: string; customer?: { name: string } }>;
  recentActivities: Array<{ id: string; type: string; title: string; subtitle: string; timestamp: string }>;
}

interface DashboardWidget {
  widgetKey: string;
  title: string;
  position: number;
  colSpan: number;
  isVisible: boolean;
}

export default function DashboardPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const queryParams = new URLSearchParams();
  if (startDate) queryParams.set('startDate', startDate);
  if (endDate) queryParams.set('endDate', endDate);
  if (departmentId) queryParams.set('departmentId', departmentId);
  if (branchId) queryParams.set('branchId', branchId);

  const { data: overview, isLoading } = useQuery({
    queryKey: ['dashboard', activeOrgId, startDate, endDate, departmentId, branchId],
    queryFn: () => apiRequest<DashboardOverview>(`/dashboard/overview?${queryParams.toString()}`),
    enabled: Boolean(activeOrgId),
  });

  const { data: orgDetails } = useQuery({
    queryKey: ['org-detail', activeOrgId],
    queryFn: () =>
      apiRequest<{
        departments: Array<{ id: string; name: string }>;
        branches: Array<{ id: string; name: string }>;
      }>(`/organizations/${activeOrgId}`),
    enabled: Boolean(activeOrgId),
  });

  const { data: layout } = useQuery({
    queryKey: ['dashboard-layout', activeOrgId],
    queryFn: () => apiRequest<{ widgets: DashboardWidget[] }>('/dashboard/layout'),
    enabled: Boolean(activeOrgId),
  });

  const saveLayoutMutation = useMutation({
    mutationFn: (widgets: DashboardWidget[]) =>
      apiRequest('/dashboard/layout', { method: 'PATCH', body: JSON.stringify({ widgets }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard-layout'] });
      toast.success('Dashboard layout personalized');
      setCustomizeOpen(false);
    },
  });

  const [editableWidgets, setEditableWidgets] = useState<DashboardWidget[]>([]);
  const openCustomize = () => {
    setEditableWidgets(layout?.widgets || []);
    setCustomizeOpen(true);
  };

  const moveWidget = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= editableWidgets.length) return;
    const copy = [...editableWidgets];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    setEditableWidgets(copy.map((w, i) => ({ ...w, position: i })));
  };

  const isWidgetVisible = (key: string) => {
    if (!layout?.widgets?.length) return true;
    const found = layout.widgets.find((w) => w.widgetKey === key);
    return found ? found.isVisible : true;
  };

  const handleExport = () => {
    if (!overview) return;
    downloadCsv('zyra-executive-dashboard.csv', [overview.metrics as unknown as Record<string, unknown>]);
    toast.success('Executive metrics exported');
  };

  const cur = overview?.currencyCode || 'USD';
  const m = overview?.metrics;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Executive Command Dashboard"
        subtitle="Real-time operational & financial intelligence backed by PostgreSQL."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={openCustomize}>
              <SlidersHorizontal className="h-3.5 w-3.5" /> Customize Widgets
            </Button>
            <Button variant="outline" size="sm" onClick={handleExport}>
              <ArrowDownToLine className="h-3.5 w-3.5" /> Export CSV
            </Button>
          </>
        }
      />

      {/* Filter Bar */}
      <Card className="p-3.5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
        </div>
      </Card>

      {isLoading || !m ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
      ) : (
        <>
          {isWidgetVisible('kpi_summary') && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Total Collected Revenue"
                value={formatCurrency(m.totalRevenue, cur)}
                hint={`Monthly: ${formatCurrency(m.monthlyRevenue, cur)}`}
                icon={<DollarSign className="h-4 w-4" />}
                tone="success"
              />
              <StatCard
                label="Sales Pipeline Value"
                value={formatCurrency(m.pipelineValue, cur)}
                hint={`${m.openOpportunities} open deals Â· Weighted ${formatCurrency(m.weightedPipelineValue, cur)}`}
                icon={<Briefcase className="h-4 w-4" />}
              />
              <StatCard
                label="Customers & Retention"
                value={m.totalCustomers}
                hint={`${m.customerRetention}% healthy retention`}
                icon={<Users className="h-4 w-4" />}
              />
              <StatCard
                label="Leads & Conversion"
                value={`${m.conversionPercentage}%`}
                hint={`${m.newLeads} new Â· ${m.convertedLeads} converted`}
                icon={<Target className="h-4 w-4" />}
                tone="violet"
              />
              <StatCard
                label="Outstanding Invoices"
                value={formatCurrency(m.outstandingInvoicesAmount, cur)}
                hint={`${m.outstandingInvoicesCount} awaiting settlement`}
                icon={<CreditCard className="h-4 w-4" />}
                tone={m.outstandingInvoicesAmount > 0 ? 'warning' : 'default'}
              />
              <StatCard
                label="Tasks & Overdue"
                value={`${m.pendingTasks} open`}
                hint={`${m.overdueTasks} overdue tasks`}
                icon={<AlertTriangle className="h-4 w-4" />}
                tone={m.overdueTasks > 0 ? 'danger' : 'default'}
              />
              <StatCard
                label="Employee Productivity"
                value={`${m.employeeProductivity}%`}
                hint="Task completion ratio"
                icon={<CheckCircle2 className="h-4 w-4" />}
              />
              <StatCard
                label="Monthly Revenue"
                value={formatCurrency(m.monthlyRevenue, cur)}
                hint="Current billing cycle"
                icon={<TrendingUp className="h-4 w-4" />}
              />
            </div>
          )}

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            {isWidgetVisible('revenue_overview') && (
              <Card className="p-5">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold">Billed vs. Collected Revenue</h2>
                    <p className="text-xs text-muted-foreground">Aggregated from real invoices</p>
                  </div>
                  <Badge variant="primary">{cur}</Badge>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={overview.charts.revenueTrend}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="month" fontSize={11} />
                      <YAxis fontSize={11} />
                      <Tooltip />
                      <Area type="monotone" dataKey="billed" stroke="#FF6B00" fill="#FF6B00" fillOpacity={0.18} name="Billed" />
                      <Area type="monotone" dataKey="collected" stroke="#1C1E22" fill="#1C1E22" fillOpacity={0.22} name="Collected" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            )}

            {isWidgetVisible('pipeline_funnel') && (
              <Card className="p-5">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold">Open Pipeline by Stage</h2>
                    <p className="text-xs text-muted-foreground">Live opportunity distribution</p>
                  </div>
                  <Badge variant="violet">{m.openOpportunities} deals</Badge>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.charts.pipelineByStage}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="stage" fontSize={11} />
                      <YAxis fontSize={11} />
                      <Tooltip />
                      <Bar dataKey="value" fill="#FF6B00" radius={[6, 6, 0, 0]} name="Deal Value" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            )}
          </div>

          {/* Appointments & Recent Activities */}
          <div className="grid gap-6 lg:grid-cols-2">
            {isWidgetVisible('upcoming_appointments') && (
              <Card className="p-5">
                <h2 className="text-sm font-semibold flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-[#FF6B00] dark:text-[#FF8A2B]" /> Upcoming Appointments
                </h2>
                <div className="mt-3 space-y-2.5">
                  {overview.upcomingAppointments.length ? (
                    overview.upcomingAppointments.map((a) => (
                      <div key={a.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-xs">
                        <div className="min-w-0">
                          <p className="font-medium truncate">{a.title}</p>
                          <p className="text-muted-foreground truncate">
                            {a.customer?.name || 'Internal'} Â· {a.location || 'Virtual'}
                          </p>
                        </div>
                        <Badge variant="info">{formatDate(a.startTime)}</Badge>
                      </div>
                    ))
                  ) : (
                    <p className="py-6 text-center text-xs text-muted-foreground">No upcoming appointments scheduled.</p>
                  )}
                </div>
              </Card>
            )}

            {isWidgetVisible('recent_activities') && (
              <Card className="p-5">
                <h2 className="text-sm font-semibold">Recent CRM Activity Stream</h2>
                <div className="mt-3 space-y-2.5">
                  {overview.recentActivities.length ? (
                    overview.recentActivities.map((act) => (
                      <div key={act.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-xs">
                        <div className="min-w-0">
                          <p className="font-medium truncate">{act.title}</p>
                          <p className="text-muted-foreground truncate">{act.subtitle}</p>
                        </div>
                        <Badge>{act.type}</Badge>
                      </div>
                    ))
                  ) : (
                    <p className="py-6 text-center text-xs text-muted-foreground">No recent activity yet.</p>
                  )}
                </div>
              </Card>
            )}
          </div>
        </>
      )}

      {/* Widget Personalization Modal */}
      <Modal
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        title="Customize Executive Dashboard"
        description="Reorder or toggle visibility of dashboard widgets for your workspace view."
      >
        <div className="space-y-2.5">
          {editableWidgets.map((w, idx) => (
            <div key={w.widgetKey} className="flex items-center justify-between rounded-lg border border-border p-3 text-xs">
              <div className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={w.isVisible}
                  onChange={(e) => {
                    const copy = [...editableWidgets];
                    copy[idx] = { ...w, isVisible: e.target.checked };
                    setEditableWidgets(copy);
                  }}
                />
                <span className="font-medium">{w.title}</span>
              </div>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="sm" onClick={() => moveWidget(idx, -1)} disabled={idx === 0}>
                  Up
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => moveWidget(idx, 1)}
                  disabled={idx === editableWidgets.length - 1}
                >
                  Down
                </Button>
              </div>
            </div>
          ))}
          <div className="flex justify-end gap-2 pt-3">
            <Button variant="outline" onClick={() => setCustomizeOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => saveLayoutMutation.mutate(editableWidgets)}>Save Layout</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

