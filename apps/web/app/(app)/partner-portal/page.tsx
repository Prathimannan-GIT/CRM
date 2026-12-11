'use client';

import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, PageHeader } from '@/components/ui/primitives';
import { formatCurrency } from '@/lib/utils';

export default function PartnerPortalPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ['partner-portal', activeOrgId],
    queryFn: () =>
      apiRequest<{
        orders: Array<{ id: string; orderNumber: string; status: string; totalAmount: string; customer: { name: string } }>;
      }>('/portal/partner/summary'),
    enabled: Boolean(activeOrgId),
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiRequest(`/portal/partner/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['partner-portal'] });
      toast.success('Order fulfillment status updated');
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Partner & Vendor Portal"
        subtitle="Manage assigned fulfillment orders and partner operations."
      />

      <Card className="divide-y divide-border">
        {(data?.orders || []).map((o) => (
          <div key={o.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <p className="text-sm font-semibold">{o.orderNumber} · {o.customer.name}</p>
              <p className="text-muted-foreground tabular-nums">{formatCurrency(o.totalAmount)}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="violet">{o.status}</Badge>
              {o.status === 'CONFIRMED' && (
                <Button size="sm" variant="outline" onClick={() => updateStatus.mutate({ id: o.id, status: 'SHIPPED' })}>
                  Mark Shipped
                </Button>
              )}
              {o.status === 'SHIPPED' && (
                <Button size="sm" variant="outline" onClick={() => updateStatus.mutate({ id: o.id, status: 'DELIVERED' })}>
                  Mark Delivered
                </Button>
              )}
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

