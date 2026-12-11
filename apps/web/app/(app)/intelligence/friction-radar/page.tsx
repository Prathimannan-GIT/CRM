'use client';

import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckSquare, Radar, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, EmptyState, PageHeader } from '@/components/ui/primitives';

export default function FrictionRadarPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();

  const { data: alerts } = useQuery({
    queryKey: ['friction-alerts', activeOrgId],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          category: string;
          severity: string;
          title: string;
          estimatedImpact: string;
          recommendedAction: string;
          status: string;
        }>
      >('/friction/alerts'),
    enabled: Boolean(activeOrgId),
  });

  const scanMutation = useMutation({
    mutationFn: () => apiRequest('/friction/scan', { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friction-alerts'] });
      toast.success('Operational friction radar scan completed');
    },
  });

  const resolveMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'ACKNOWLEDGED' | 'DISMISSED' | 'TASK_CREATED' | 'RESOLVED' }) =>
      apiRequest(`/friction/alerts/${id}/resolve`, { method: 'POST', body: JSON.stringify({ action }) }),
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({ queryKey: ['friction-alerts'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast.success(vars.action === 'TASK_CREATED' ? 'Corrective task created!' : 'Alert updated');
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Zara Business Friction Radar"
        subtitle="Automatically detect delayed leads, stagnant deals, escalated support complaints, overdue invoices, and workload bottlenecks."
        actions={
          <Button size="sm" onClick={() => scanMutation.mutate()} disabled={scanMutation.isPending}>
            <RefreshCw className="h-3.5 w-3.5" /> Run Friction Scan
          </Button>
        }
      />

      {(alerts || []).length === 0 ? (
        <EmptyState
          title="No friction alerts recorded"
          description="Click Run Friction Scan to analyze live leads, deals, tickets, tasks, and invoices."
          action={<Button onClick={() => scanMutation.mutate()}><Radar className="h-4 w-4" /> Scan Workspace</Button>}
        />
      ) : (
        <div className="space-y-3">
          {(alerts || []).map((a) => (
            <Card key={a.id} className="p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={a.severity === 'CRITICAL' || a.severity === 'HIGH' ? 'danger' : 'warning'}>{a.severity}</Badge>
                  <Badge>{a.category}</Badge>
                  <Badge variant={a.status === 'OPEN' ? 'info' : 'success'}>{a.status}</Badge>
                </div>
                <p className="text-sm font-semibold">{a.title}</p>
                <p className="text-xs text-muted-foreground">Impact: {a.estimatedImpact}</p>
                <p className="text-xs text-foreground">Recommended: {a.recommendedAction}</p>
              </div>
              {a.status === 'OPEN' && (
                <div className="flex flex-wrap gap-2 shrink-0">
                  <Button size="sm" onClick={() => resolveMutation.mutate({ id: a.id, action: 'TASK_CREATED' })}>
                    <CheckSquare className="h-3.5 w-3.5" /> Create Task
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => resolveMutation.mutate({ id: a.id, action: 'ACKNOWLEDGED' })}>
                    Acknowledge
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => resolveMutation.mutate({ id: a.id, action: 'DISMISSED' })}>
                    Dismiss
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

