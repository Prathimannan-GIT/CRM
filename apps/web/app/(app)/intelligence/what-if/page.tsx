'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FlaskConical, Play } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, Input, PageHeader } from '@/components/ui/primitives';
import { formatCurrency } from '@/lib/utils';

export default function WhatIfLabPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [name, setName] = useState('Q1 Growth & Pricing Scenario');
  const [pricingChangePct, setPricingChangePct] = useState(8);
  const [marketingSpendChangePct, setMarketingSpendChangePct] = useState(20);
  const [retentionChangePct, setRetentionChangePct] = useState(5);
  const [newHiresCount, setNewHiresCount] = useState(3);
  const [opexChangePct, setOpexChangePct] = useState(4);

  const { data: scenarios } = useQuery({
    queryKey: ['simulations', activeOrgId],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          name: string;
          results: Array<{
            baselineJson: Record<string, number>;
            projectedJson: Record<string, number>;
            risksJson: string[];
            dataQualityScore: number;
            disclaimer: string;
          }>;
        }>
      >('/simulations'),
    enabled: Boolean(activeOrgId),
  });

  const runMutation = useMutation({
    mutationFn: () =>
      apiRequest('/simulations', {
        method: 'POST',
        body: JSON.stringify({
          name,
          pricingChangePct,
          marketingSpendChangePct,
          retentionChangePct,
          newHiresCount,
          opexChangePct,
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['simulations'] });
      toast.success('What-If simulation calculated (accounting records untouched)');
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Zyra What-If Lab"
        subtitle="Model pricing, marketing spend, hiring, retention, and opex shifts safely isolated from live accounting."
      />

      <Card className="p-5 space-y-4">
        <div className="flex items-center gap-2">
          <FlaskConical className="h-4 w-4 text-[#1C1E22] dark:text-[#FAF9F7]" />
          <h2 className="text-sm font-semibold">Scenario Parameters</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-xs">
          <div>
            <label className="font-medium">Scenario Title</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} className="mt-1" />
          </div>
          <div>
            <label className="font-medium">Pricing Adjustment ({pricingChangePct}%)</label>
            <input type="range" min={-30} max={50} value={pricingChangePct} onChange={(e) => setPricingChangePct(Number(e.target.value))} className="w-full mt-2" />
          </div>
          <div>
            <label className="font-medium">Marketing Spend ({marketingSpendChangePct}%)</label>
            <input type="range" min={-50} max={150} value={marketingSpendChangePct} onChange={(e) => setMarketingSpendChangePct(Number(e.target.value))} className="w-full mt-2" />
          </div>
          <div>
            <label className="font-medium">Retention Delta ({retentionChangePct}%)</label>
            <input type="range" min={-20} max={25} value={retentionChangePct} onChange={(e) => setRetentionChangePct(Number(e.target.value))} className="w-full mt-2" />
          </div>
          <div>
            <label className="font-medium">New Hires ({newHiresCount})</label>
            <input type="range" min={0} max={30} value={newHiresCount} onChange={(e) => setNewHiresCount(Number(e.target.value))} className="w-full mt-2" />
          </div>
          <div>
            <label className="font-medium">OpEx Delta ({opexChangePct}%)</label>
            <input type="range" min={-25} max={50} value={opexChangePct} onChange={(e) => setOpexChangePct(Number(e.target.value))} className="w-full mt-2" />
          </div>
        </div>

        <Button size="sm" onClick={() => runMutation.mutate()} disabled={runMutation.isPending}>
          <Play className="h-3.5 w-3.5" /> Compute Scenario Projection
        </Button>
      </Card>

      <div className="space-y-4">
        {(scenarios || []).map((sc) => {
          const r = sc.results?.[0];
          if (!r) return null;
          return (
            <Card key={sc.id} className="p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">{sc.name}</h3>
                <Badge variant="violet">Data Quality: {r.dataQualityScore}/100</Badge>
              </div>
              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <p className="text-muted-foreground">Revenue</p>
                  <p className="font-semibold tabular-nums">
                    {formatCurrency(r.baselineJson.revenue)} â†’ {formatCurrency(r.projectedJson.revenue)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Projected Costs</p>
                  <p className="font-semibold tabular-nums">{formatCurrency(r.projectedJson.costs)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Projected Profit</p>
                  <p className="font-semibold tabular-nums">{formatCurrency(r.projectedJson.profitability)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Conversion Rate</p>
                  <p className="font-semibold tabular-nums">{r.projectedJson.conversionRate}%</p>
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground italic">{r.disclaimer}</p>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

