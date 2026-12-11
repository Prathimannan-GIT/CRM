'use client';

import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api-client';
import { Badge, Button, Card, PageHeader, StatCard } from '@/components/ui/primitives';

export default function PlatformSuperAdminPage() {
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ['platform-admin-overview'],
    queryFn: () =>
      apiRequest<{
        metrics: {
          totalOrganizations: number;
          activeOrganizations: number;
          suspendedOrganizations: number;
          totalUsers: number;
          activeSubscriptions: number;
          trialSubscriptions: number;
          mrrUsd: number;
          aiRequestsCount: number;
          aiTotalTokens: number;
        };
        organizations: Array<{
          id: string;
          name: string;
          industryCode: string;
          status: string;
          country: string;
          _count: { memberships: number };
        }>;
        featureFlags: Array<{ key: string; description: string; enabled: boolean }>;
      }>('/admin/overview', { skipOrgHeader: true }),
  });

  const toggleOrgStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'ACTIVE' | 'SUSPENDED' }) =>
      apiRequest(`/admin/organizations/${id}/status`, {
        method: 'PATCH',
        skipOrgHeader: true,
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platform-admin-overview'] });
      toast.success('Organization workspace status updated');
    },
  });

  const toggleFlag = useMutation({
    mutationFn: ({ key, enabled }: { key: string; enabled: boolean }) =>
      apiRequest(`/admin/feature-flags/${key}`, {
        method: 'PATCH',
        skipOrgHeader: true,
        body: JSON.stringify({ enabled }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platform-admin-overview'] });
      toast.success('Feature flag updated');
    },
  });

  const m = data?.metrics;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Super Admin Console"
        subtitle="Global SaaS telemetry, tenant lifecycle controls, plans, and feature flags (tenant CRM content strictly isolated)."
      />

      {m && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Registered Orgs" value={m.totalOrganizations} hint={`${m.activeOrganizations} active · ${m.suspendedOrganizations} suspended`} />
          <StatCard label="Total Platform Users" value={m.totalUsers} />
          <StatCard label="Sandbox MRR" value={`$${m.mrrUsd.toLocaleString()}`} hint={`${m.activeSubscriptions} active · ${m.trialSubscriptions} trials`} tone="success" />
          <StatCard label="AI Usage Metering" value={`${m.aiRequestsCount} reqs`} hint={`${m.aiTotalTokens.toLocaleString()} tokens`} tone="violet" />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-semibold">Tenant Organizations</h2>
          {(data?.organizations || []).map((org) => (
            <div key={org.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-xs">
              <div>
                <p className="font-semibold">{org.name}</p>
                <p className="text-muted-foreground">{org.industryCode} · {org.country} · {org._count.memberships} users</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={org.status === 'ACTIVE' ? 'success' : 'danger'}>{org.status}</Badge>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    toggleOrgStatus.mutate({ id: org.id, status: org.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' })
                  }
                >
                  {org.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                </Button>
              </div>
            </div>
          ))}
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-semibold">Global Feature Flags</h2>
          {(data?.featureFlags || []).map((flag) => (
            <div key={flag.key} className="flex items-center justify-between rounded-lg border border-border p-3 text-xs">
              <div>
                <p className="font-mono font-semibold">{flag.key}</p>
                <p className="text-muted-foreground">{flag.description}</p>
              </div>
              <Button
                size="sm"
                variant={flag.enabled ? 'primary' : 'outline'}
                onClick={() => toggleFlag.mutate({ key: flag.key, enabled: !flag.enabled })}
              >
                {flag.enabled ? 'Enabled' : 'Disabled'}
              </Button>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

