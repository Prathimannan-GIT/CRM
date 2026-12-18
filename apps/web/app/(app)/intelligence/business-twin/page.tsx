'use client';

import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Network, Play } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, Input, PageHeader, StatCard } from '@/components/ui/primitives';
import { formatCurrency } from '@/lib/utils';

export default function BusinessTwinPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const [simName, setSimName] = useState('Open New Branch + Hire 5');
  const [newHires, setNewHires] = useState('5');
  const [newBranches, setNewBranches] = useState('1');
  const [retentionDelta, setRetentionDelta] = useState('4');
  const [simResult, setSimResult] = useState<{
    baselineJson: Record<string, number>;
    projectedJson: Record<string, number>;
    risksJson: string[];
    disclaimer: string;
  } | null>(null);

  const { data: twin } = useQuery({
    queryKey: ['business-twin', activeOrgId],
    queryFn: () =>
      apiRequest<{
        metrics: Record<string, number>;
        topology: {
          nodes: Array<{ id: string; label: string; count?: number; value?: number; group: string }>;
          edges: Array<{ source: string; target: string; relation: string }>;
        };
      }>('/business-twin/overview'),
    enabled: Boolean(activeOrgId),
  });

  const simMutation = useMutation({
    mutationFn: () =>
      apiRequest<{ result: typeof simResult }>('/business-twin/simulations', {
        method: 'POST',
        body: JSON.stringify({
          name: simName,
          newHiresCount: Number(newHires),
          newBranchesCount: Number(newBranches),
          retentionChangePct: Number(retentionDelta),
        }),
      }),
    onSuccess: (res) => {
      setSimResult(res.result);
      toast.success('Business Twin scenario computed');
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Zyra Business Twin"
        subtitle="Live digital twin linking customers, pipeline, revenue, workforce, tasks, and support operations."
      />

      {twin && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Customers Connected" value={twin.metrics.customers} />
            <StatCard label="Open Pipeline" value={formatCurrency(twin.metrics.openPipeline)} />
            <StatCard label="Employees & Depts" value={`${twin.metrics.employees} / ${twin.metrics.departments}`} />
            <StatCard label="Open Tasks / Tickets" value={`${twin.metrics.openTasks} / ${twin.metrics.activeTickets}`} />
          </div>

          <Card className="p-5">
            <h2 className="text-sm font-semibold flex items-center gap-2 mb-4">
              <Network className="h-4 w-4 text-[#1C1E22] dark:text-[#FAF9F7]" /> Operational Entity Relationship Model
            </h2>
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {twin.topology.nodes.map((n) => (
                <div key={n.id} className="rounded-xl border border-border p-3 text-xs space-y-1">
                  <Badge variant="primary">{n.group}</Badge>
                  <p className="font-semibold pt-1">{n.label}</p>
                  <p className="text-muted-foreground tabular-nums">
                    {n.count !== undefined ? `Records: ${n.count}` : ''}
                    {n.value !== undefined ? ` Â· ${formatCurrency(n.value)}` : ''}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}

      <Card className="p-5 space-y-4">
        <h2 className="text-sm font-semibold">Digital Twin Scenario Simulator</h2>
        <div className="grid gap-3 sm:grid-cols-4">
          <div>
            <label className="text-xs font-medium">Scenario Name</label>
            <Input value={simName} onChange={(e) => setSimName(e.target.value)} className="mt-1" />
          </div>
          <div>
            <label className="text-xs font-medium">New Employees Hired</label>
            <Input type="number" value={newHires} onChange={(e) => setNewHires(e.target.value)} className="mt-1" />
          </div>
          <div>
            <label className="text-xs font-medium">New Branches Opened</label>
            <Input type="number" value={newBranches} onChange={(e) => setNewBranches(e.target.value)} className="mt-1" />
          </div>
          <div>
            <label className="text-xs font-medium">Retention Delta (%)</label>
            <Input type="number" value={retentionDelta} onChange={(e) => setRetentionDelta(e.target.value)} className="mt-1" />
          </div>
        </div>
        <Button size="sm" onClick={() => simMutation.mutate()} disabled={simMutation.isPending}>
          <Play className="h-3.5 w-3.5" /> Run Twin Simulation
        </Button>

        {simResult && (
          <div className="mt-4 rounded-xl border border-border bg-muted/30 p-4 space-y-3 text-xs">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <p className="text-muted-foreground">Baseline â†’ Projected Revenue</p>
                <p className="font-semibold text-sm tabular-nums">
                  {formatCurrency(simResult.baselineJson.revenue)} â†’ {formatCurrency(simResult.projectedJson.revenue)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Projected Profitability</p>
                <p className="font-semibold text-sm tabular-nums">{formatCurrency(simResult.projectedJson.profitability)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Team Workload Index</p>
                <p className="font-semibold text-sm tabular-nums">{simResult.projectedJson.workloadIndex}%</p>
              </div>
            </div>
            {simResult.risksJson.length > 0 && (
              <ul className="list-disc pl-4 text-amber-600 dark:text-amber-400">
                {simResult.risksJson.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            )}
            <p className="text-[11px] text-muted-foreground italic">{simResult.disclaimer}</p>
          </div>
        )}
      </Card>
    </div>
  );
}

