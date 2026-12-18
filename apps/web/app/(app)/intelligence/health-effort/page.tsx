'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Card, PageHeader, StatCard } from '@/components/ui/primitives';

export default function HealthAndEffortPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);

  const { data } = useQuery({
    queryKey: ['effort-health', activeOrgId],
    queryFn: () =>
      apiRequest<{
        summary: { healthy: number; needsAttention: number; atRisk: number; averageEffortScore: number };
        customers: Array<{
          customerId: string;
          name: string;
          effortScore: number;
          healthScore: number;
          healthStatus: string;
          factors: { departmentHops: number; repeatedInfoRequests: number; reopenedTickets: number };
          recommendations: string[];
        }>;
      }>('/intelligence/effort-and-health'),
    enabled: Boolean(activeOrgId),
  });

  const s = data?.summary;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Relationship Health Index & Customer Effort Meter"
        subtitle="Transparent scoring combining payment behavior, support friction, department transfers, and commitment fulfilment."
      />

      {s && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Healthy Accounts" value={s.healthy} tone="success" />
          <StatCard label="Needs Attention" value={s.needsAttention} tone="warning" />
          <StatCard label="At Risk" value={s.atRisk} tone="danger" />
          <StatCard label="Avg Effort Score" value={`${s.averageEffortScore}/100`} hint="Formula: 10 + 8*hops + 12*repeats + 14*reopens" />
        </div>
      )}

      <div className="space-y-3">
        {(data?.customers || []).map((c) => (
          <Card key={c.customerId} className="p-4 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link href={`/customers/${c.customerId}`} className="text-sm font-semibold text-[#FF6B00] dark:text-[#FF8A2B] hover:underline">
                {c.name}
              </Link>
              <div className="flex items-center gap-2">
                <Badge variant={c.healthStatus === 'HEALTHY' ? 'success' : c.healthStatus === 'AT_RISK' ? 'danger' : 'warning'}>
                  Health: {c.healthScore}/100 ({c.healthStatus})
                </Badge>
                <Badge variant="violet">Effort: {c.effortScore}/100</Badge>
              </div>
            </div>
            <p className="text-muted-foreground">
              Transfers: {c.factors.departmentHops} Â· Repeated Info Asks: {c.factors.repeatedInfoRequests} Â· Reopened Tickets: {c.factors.reopenedTickets}
            </p>
            {c.recommendations.length > 0 && (
              <ul className="list-disc pl-4 text-foreground">
                {c.recommendations.map((rec, i) => (
                  <li key={i}>{rec}</li>
                ))}
              </ul>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}

