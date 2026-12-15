'use client';

import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, PageHeader, StatCard } from '@/components/ui/primitives';
import { formatCurrency } from '@/lib/utils';

export default function PartnerPortalPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ['partner-portal', activeOrgId],
    queryFn: () =>
      apiRequest<{
        orders: Array<{
          id: string;
          orderNumber: string;
          status: string;
          totalAmount: string;
          customer: { name: string };
          items?: Array<{ quantity: number; inventoryProduct?: { name: string; sku: string } }>;
        }>;
        suppliers: Array<{
          id: string;
          name: string;
          purchaseOrders: Array<{ id: string; poNumber: string; status: string; totalAmount: string }>;
        }>;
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
        subtitle="Manage assigned fulfillment sales orders and supplier purchase orders."
      />

      {data && (
        <div className="grid gap-4 sm:grid-cols-2">
          <StatCard label="Assigned Fulfillment Orders" value={data.orders.length} />
          <StatCard label="Linked Supplier Accounts" value={data.suppliers.length} />
        </div>
      )}

      <Card className="divide-y divide-border">
        <div className="p-4 bg-muted/40">
          <h2 className="text-sm font-semibold">Assigned Sales / Fulfillment Orders</h2>
        </div>
        {(data?.orders || []).length === 0 ? (
          <p className="p-6 text-xs text-muted-foreground text-center">No orders assigned to your partner account yet.</p>
        ) : (
          (data?.orders || []).map((o) => (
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
          ))
        )}
      </Card>

      {(data?.suppliers || []).length > 0 && (
        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-semibold">Supplier & Purchase Orders</h2>
          {data?.suppliers.map((s) => (
            <div key={s.id} className="rounded-lg border border-border p-3 text-xs space-y-1.5">
              <p className="font-semibold">{s.name}</p>
              {s.purchaseOrders.length === 0 ? (
                <p className="text-muted-foreground">No active purchase orders.</p>
              ) : (
                s.purchaseOrders.map((po) => (
                  <div key={po.id} className="flex justify-between">
                    <span>{po.poNumber}</span>
                    <Badge>{po.status} · {formatCurrency(po.totalAmount)}</Badge>
                  </div>
                ))
              )}
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
