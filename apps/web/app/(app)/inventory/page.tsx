'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest, ApiError } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, Input, Modal, PageHeader } from '@/components/ui/primitives';
import { formatCurrency } from '@/lib/utils';

export default function InventoryPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [unitPrice, setUnitPrice] = useState('100');
  const [stockQuantity, setStockQuantity] = useState('50');

  const { data: products } = useQuery({
    queryKey: ['inventory-products', activeOrgId],
    queryFn: () =>
      apiRequest<Array<{ id: string; sku: string; name: string; category: string; unitPrice: string; stockQuantity: number; reorderLevel: number; lowStock: boolean }>>(
        '/inventory/products',
      ),
    enabled: Boolean(activeOrgId),
  });

  const { data: orders } = useQuery({
    queryKey: ['inventory-orders', activeOrgId],
    queryFn: () =>
      apiRequest<{
        salesOrders: Array<{ id: string; orderNumber: string; status: string; totalAmount: string; customer: { name: string } }>;
      }>('/inventory/orders'),
    enabled: Boolean(activeOrgId),
  });

  const createProdMutation = useMutation({
    mutationFn: () =>
      apiRequest('/inventory/products', {
        method: 'POST',
        body: JSON.stringify({ sku, name, unitPrice: Number(unitPrice), stockQuantity: Number(stockQuantity) }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-products'] });
      toast.success('Inventory SKU added');
      setSku('');
      setName('');
      setModalOpen(false);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to create product'),
  });

  const adjustMutation = useMutation({
    mutationFn: ({ id, type }: { id: string; type: 'INBOUND' | 'OUTBOUND' }) =>
      apiRequest(`/inventory/products/${id}/movements`, {
        method: 'POST',
        body: JSON.stringify({ movementType: type, quantityDelta: 5, reason: 'Manual warehouse adjustment' }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-products'] });
      toast.success('Stock level updated');
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Adjustment error'),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory & Order Management"
        subtitle="Track warehouse SKUs, atomic stock movements, reorder alerts, and sales orders."
        actions={
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Add SKU
          </Button>
        }
      />

      <Card className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-border bg-muted/50 text-[11px] uppercase text-muted-foreground">
            <tr>
              <th className="p-3">SKU</th>
              <th className="p-3">Product</th>
              <th className="p-3">Unit Price</th>
              <th className="p-3">Stock Qty</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Stock Adjustment</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {(products || []).map((p) => (
              <tr key={p.id}>
                <td className="p-3 font-mono">{p.sku}</td>
                <td className="p-3 font-medium">{p.name}</td>
                <td className="p-3 tabular-nums">{formatCurrency(p.unitPrice)}</td>
                <td className="p-3 tabular-nums font-semibold">{p.stockQuantity}</td>
                <td className="p-3">
                  <Badge variant={p.lowStock ? 'danger' : 'success'}>
                    {p.lowStock ? 'REORDER ALERT' : 'IN STOCK'}
                  </Badge>
                </td>
                <td className="p-3 text-right space-x-1">
                  <Button size="sm" variant="outline" onClick={() => adjustMutation.mutate({ id: p.id, type: 'INBOUND' })}>
                    <ArrowUp className="h-3 w-3" /> +5
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => adjustMutation.mutate({ id: p.id, type: 'OUTBOUND' })}>
                    <ArrowDown className="h-3 w-3" /> -5
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="p-5 space-y-3">
        <h2 className="text-sm font-semibold">Sales Orders</h2>
        {(orders?.salesOrders || []).map((o) => (
          <div key={o.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-xs">
            <span>{o.orderNumber} · {o.customer.name}</span>
            <div className="flex items-center gap-2">
              <span className="tabular-nums font-medium">{formatCurrency(o.totalAmount)}</span>
              <Badge variant="primary">{o.status}</Badge>
            </div>
          </div>
        ))}
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Inventory Product">
        <div className="space-y-3">
          <Input value={sku} onChange={(e) => setSku(e.target.value)} placeholder="SKU Code (e.g. SKU-101) *" />
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Product Name *" />
          <div className="grid grid-cols-2 gap-2">
            <Input type="number" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} placeholder="Unit Price" />
            <Input type="number" value={stockQuantity} onChange={(e) => setStockQuantity(e.target.value)} placeholder="Initial Qty" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={() => createProdMutation.mutate()} disabled={!sku || !name}>Save Product</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

