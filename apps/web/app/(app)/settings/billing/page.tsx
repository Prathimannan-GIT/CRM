'use client';

import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, PageHeader, StatCard } from '@/components/ui/primitives';

export default function BillingSettingsPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();

  const { data: current } = useQuery({
    queryKey: ['billing-current', activeOrgId],
    queryFn: () =>
      apiRequest<{
        subscription: { status: string; billingCycle: string; plan: { code: string; name: string; maxUsers: number; maxLeads: number } };
        liveCounts: { users: number; leads: number };
        paymentGatewayNote: string;
        billingRecords: Array<{ id: string; description: string; amountCents: number; status: string }>;
      }>('/subscriptions/current'),
    enabled: Boolean(activeOrgId),
  });

  const { data: plans } = useQuery({
    queryKey: ['billing-plans'],
    queryFn: () =>
      apiRequest<Array<{ id: string; code: string; name: string; description: string; monthlyPriceCents: number; maxUsers: number; maxLeads: number }>>(
        '/subscriptions/plans',
        { skipOrgHeader: true },
      ),
  });

  const switchPlanMutation = useMutation({
    mutationFn: (planCode: string) =>
      apiRequest('/subscriptions/change-plan', {
        method: 'POST',
        body: JSON.stringify({ planCode, billingCycle: 'MONTHLY' }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['billing-current'] });
      toast.success('Subscription plan updated (Sandbox Mode)');
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="SaaS Subscription & Usage Metering"
        subtitle={current?.paymentGatewayNote || 'Manage plan tiers, limits, and billing history.'}
      />

      {current && (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Current Plan" value={current.subscription?.plan?.name || 'Trial'} hint={current.subscription?.status} tone="violet" />
          <StatCard label="Active Users" value={`${current.liveCounts.users} / ${current.subscription?.plan?.maxUsers || '—'}`} />
          <StatCard label="Lead Capacity" value={`${current.liveCounts.leads} / ${current.subscription?.plan?.maxLeads || '—'}`} />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {(plans || []).map((p) => {
          const isCurrent = current?.subscription?.plan?.code === p.code;
          return (
            <Card key={p.id} className="p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-sm">{p.name}</h3>
                  {isCurrent && <Badge variant="success">Active</Badge>}
                </div>
                <p className="mt-2 text-2xl font-bold tabular-nums">${(p.monthlyPriceCents / 100).toFixed(0)}/mo</p>
                <p className="mt-1 text-xs text-muted-foreground">{p.description}</p>
                <p className="mt-3 text-xs flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> {p.maxUsers} users · {p.maxLeads.toLocaleString()} leads
                </p>
              </div>
              <Button
                size="sm"
                variant={isCurrent ? 'outline' : 'primary'}
                disabled={isCurrent}
                onClick={() => switchPlanMutation.mutate(p.code)}
              >
                {isCurrent ? 'Current Plan' : `Switch to ${p.name}`}
              </Button>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

