'use client';

import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Download, Play, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, PageHeader, Select, StatCard } from '@/components/ui/primitives';
import { downloadCsv, formatCurrency } from '@/lib/utils';

export default function ReportsPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const [entity, setEntity] = useState<'LEADS' | 'CUSTOMERS' | 'OPPORTUNITIES' | 'INVOICES' | 'TICKETS' | 'TASKS'>('LEADS');
  const [customRows, setCustomRows] = useState<Array<Record<string, unknown>>>([]);

  const { data: overview } = useQuery({
    queryKey: ['reports-overview', activeOrgId],
    queryFn: () =>
      apiRequest<{
        salesPerformance: { totalDeals: number; wonDeals: number; openValue: number };
        leadConversion: { totalLeads: number; converted: number; conversionRate: number };
        customerAcquisitionAndRetention: { totalCustomers: number; healthy: number; atRisk: number };
        revenueAndInvoices: { totalBilled: number; totalCollected: number; outstanding: number };
        marketingRoi: { campaignCount: number; roiPercent: number };
        supportPerformance: { totalTickets: number; resolved: number; escalated: number };
        workflowEfficiency: { totalExecutions: number; succeeded: number; failed: number };
        employeeProductivity: Array<{ name: string; totalTasks: number; completedTasks: number; completionRate: number }>;
      }>('/reports/overview'),
    enabled: Boolean(activeOrgId),
  });

  const runCustomMutation = useMutation({
    mutationFn: () =>
      apiRequest<Array<Record<string, unknown>>>('/reports/custom', {
        method: 'POST',
        body: JSON.stringify({ entity, limit: 50 }),
      }),
    onSuccess: (rows) => {
      setCustomRows(rows);
      toast.success(`Generated ${rows.length} record(s) for ${entity}`);
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Business Intelligence"
        subtitle="Cross-module analytical reports and custom query builder with CSV/Print exports."
        actions={
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" /> Print / PDF
          </Button>
        }
      />

      {overview && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Lead Conversion Rate" value={`${overview.leadConversion.conversionRate}%`} hint={`${overview.leadConversion.converted}/${overview.leadConversion.totalLeads} converted`} />
          <StatCard label="Revenue Collected" value={formatCurrency(overview.revenueAndInvoices.totalCollected)} hint={`Outstanding: ${formatCurrency(overview.revenueAndInvoices.outstanding)}`} tone="success" />
          <StatCard label="Support Resolution" value={`${overview.supportPerformance.resolved}/${overview.supportPerformance.totalTickets}`} hint={`${overview.supportPerformance.escalated} escalated`} />
          <StatCard label="Workflow Success" value={`${overview.workflowEfficiency.succeeded}/${overview.workflowEfficiency.totalExecutions}`} hint={`${overview.workflowEfficiency.failed} failed`} />
        </div>
      )}

      {overview?.employeeProductivity && (
        <Card className="p-5">
          <h2 className="text-sm font-semibold mb-3">Employee Task Productivity Report</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {overview.employeeProductivity.map((emp) => (
              <div key={emp.name} className="rounded-lg border border-border p-3 text-xs flex justify-between items-center">
                <div>
                  <p className="font-semibold">{emp.name}</p>
                  <p className="text-muted-foreground">{emp.completedTasks}/{emp.totalTasks} tasks completed</p>
                </div>
                <Badge variant="primary">{emp.completionRate}%</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">Custom Report Builder</h2>
            <p className="text-xs text-muted-foreground">Query live tenant entities and export CSV.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={entity} onChange={(e) => setEntity(e.target.value as typeof entity)} className="w-44">
              <option value="LEADS">Leads</option>
              <option value="CUSTOMERS">Customers</option>
              <option value="OPPORTUNITIES">Opportunities</option>
              <option value="INVOICES">Invoices</option>
              <option value="TICKETS">Support Tickets</option>
              <option value="TASKS">Tasks</option>
            </Select>
            <Button size="sm" onClick={() => runCustomMutation.mutate()}>
              <Play className="h-3.5 w-3.5" /> Run Report
            </Button>
            {customRows.length > 0 && (
              <Button variant="outline" size="sm" onClick={() => downloadCsv(`zara-${entity.toLowerCase()}-report.csv`, customRows)}>
                <Download className="h-3.5 w-3.5" /> Export CSV
              </Button>
            )}
          </div>
        </div>

        {customRows.length > 0 && (
          <div className="overflow-x-auto max-h-80 border border-border rounded-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 border-b border-border">
                <tr>
                  {Object.keys(customRows[0]).slice(0, 6).map((col) => (
                    <th key={col} className="p-2.5 font-semibold">{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {customRows.map((row, idx) => (
                  <tr key={idx}>
                    {Object.keys(customRows[0]).slice(0, 6).map((col) => (
                      <td key={col} className="p-2.5 truncate max-w-[180px]">
                        {typeof row[col] === 'object' ? JSON.stringify(row[col]) : String(row[col] ?? '—')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

