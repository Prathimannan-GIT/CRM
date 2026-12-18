'use client';

import React from 'react';
import { useMutation } from '@tanstack/react-query';
import { RefreshCw, TrendingDown } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api-client';
import { Badge, Button, Card, EmptyState, PageHeader, StatCard } from '@/components/ui/primitives';
import { formatCurrency } from '@/lib/utils';

export default function RevenueLeakagePage() {
  const scanMutation = useMutation({
    mutationFn: () =>
      apiRequest<{
        totalExposure: number;
        currencyCode: string;
        alerts: Array<{ id: string; leakageType: string; entityType: string; title: string; exposureAmount: string; status: string }>;
      }>('/intelligence/revenue-leakage/scan', { method: 'POST' }),
    onSuccess: (res) => toast.success(`Detected ${res.alerts.length} leakage point(s)`),
  });

  const data = scanMutation.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Zyra Revenue Leakage Detector"
        subtitle="Read-only exposure scan across unpaid invoices, unbilled completed work, expiring contracts, and abandoned quotes."
        actions={
          <Button size="sm" onClick={() => scanMutation.mutate()} disabled={scanMutation.isPending}>
            <RefreshCw className="h-3.5 w-3.5" /> Scan Revenue Exposure
          </Button>
        }
      />

      {data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <StatCard
              label="Total Financial Exposure"
              value={formatCurrency(data.totalExposure, data.currencyCode)}
              hint="Read-only calculation; accounting records remain untouched"
              icon={<TrendingDown className="h-4 w-4" />}
              tone="danger"
            />
            <StatCard label="Detected Leakage Items" value={data.alerts.length} />
          </div>

          <Card className="divide-y divide-border">
            {data.alerts.map((a) => (
              <div key={a.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="danger">{a.leakageType}</Badge>
                    <Badge>{a.entityType}</Badge>
                  </div>
                  <p className="text-sm font-medium">{a.title}</p>
                </div>
                <p className="text-sm font-semibold tabular-nums text-[#E05A00]">
                  {formatCurrency(a.exposureAmount, data.currencyCode)}
                </p>
              </div>
            ))}
          </Card>
        </>
      ) : (
        <EmptyState
          title="Run Revenue Leakage Scan"
          description="Inspect unpaid overdue invoices, unbilled work, and expiring non-renewed contracts in real time."
          action={<Button onClick={() => scanMutation.mutate()}>Scan Now</Button>}
        />
      )}
    </div>
  );
}

