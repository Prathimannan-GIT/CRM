'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Plus, ShoppingCart, Truck } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest, ApiError } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, Input, Modal, PageHeader, Select } from '@/components/ui/primitives';
import { formatCurrency } from '@/lib/utils';

export default function InventoryPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [supplierModalOpen, setSupplierModalOpen] = useState(false);

  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [unitPrice, setUnitPrice] = useState('100');
  const [stockQuantity, setStockQuantity] = useState('50');

  const [orderCustomerId, setOrderCustomerId] = useState('');
  const [orderProductId, setOrderProductId] = useState('');
  const [orderQty, setOrderQty] = useState('2');
  const [orderPrice, setOrderPrice] = useState('100');
  const [orderPartnerUserId, setOrderPartnerUserId] = useState('');

  const [supName, setSupName] = useState('');
  const [supEmail, setSupEmail] = useState('');
  const [supPhone, setSupPhone] = useState('');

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
        salesOrders: Array<{ id: string; orderNumber: string; status: string; totalAmount: string; customer?: { name: string } }>;
        purchaseOrders: Array<{ id: string; poNumber: string; status: string; totalAmount: string; supplier?: { name: string } }>;
        suppliers: Array<{ id: string; name: string; email?: string; phone?: string }>;
      }>('/inventory/orders'),
    enabled: Boolean(activeOrgId),
  });

  const { data: customers } = useQuery({
    queryKey: ['inv-customers', activeOrgId],
    queryFn: () => apiRequest<Array<{ id: string; name: string }>>('/customers?limit=100'),
    enabled: Boolean(activeOrgId) && orderModalOpen,
    retry: false,
  });

  const { data: members } = useQuery({
    queryKey: ['inv-members', activeOrgId],
    queryFn: () =>
      apiRequest<Array<{ user: { id: string; fullName: string; email: string }; roleAssignments: Array<{ role: { code: string } }> }>>(
        `/organizations/${activeOrgId}/members`,
      ),
    enabled: Boolean(activeOrgId) && orderModalOpen,
    retry: false,
  });

  const partnerUsers = (members || []).filter((m) =>
    m.roleAssignments?.some((r) => r.role.code === 'PARTNER_VENDOR'),
  );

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

  const createOrderMutation = useMutation({
    mutationFn: () =>
      apiRequest('/inventory/sales-orders', {
        method: 'POST',
        body: JSON.stringify({
          customerId: orderCustomerId,
          partnerUserId: orderPartnerUserId || undefined,
          items: [
            {
              inventoryProductId: orderProductId,
              quantity: Number(orderQty),
              unitPrice: Number(orderPrice),
            },
          ],
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-orders'] });
      toast.success('Sales order created');
      setOrderModalOpen(false);
      setOrderCustomerId('');
      setOrderProductId('');
      setOrderPartnerUserId('');
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to create sales order'),
  });

  const createSupplierMutation = useMutation({
    mutationFn: () =>
      apiRequest('/inventory/suppliers', {
        method: 'POST',
        body: JSON.stringify({ name: supName, email: supEmail || undefined, phone: supPhone || undefined }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-orders'] });
      toast.success('Supplier added');
      setSupName('');
      setSupEmail('');
      setSupPhone('');
      setSupplierModalOpen(false);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to add supplier'),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory & Order Management"
        subtitle="Track warehouse SKUs, atomic stock movements, reorder alerts, suppliers, and fulfillment orders."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => setSupplierModalOpen(true)}>
              <Truck className="h-3.5 w-3.5" /> Add Supplier
            </Button>
            <Button size="sm" variant="outline" onClick={() => setOrderModalOpen(true)}>
              <ShoppingCart className="h-3.5 w-3.5" /> Create Sales Order
            </Button>
            <Button size="sm" onClick={() => setModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Add SKU
            </Button>
          </div>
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

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Sales Orders</h2>
            <Badge variant="neutral">{orders?.salesOrders?.length || 0}</Badge>
          </div>
          {(orders?.salesOrders || []).map((o) => (
            <div key={o.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-xs">
              <span>{o.orderNumber} · {o.customer?.name || 'Customer'}</span>
              <div className="flex items-center gap-2">
                <span className="tabular-nums font-medium">{formatCurrency(o.totalAmount)}</span>
                <Badge variant="primary">{o.status}</Badge>
              </div>
            </div>
          ))}
        </Card>

        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Suppliers & Purchase Orders</h2>
            <Badge variant="neutral">{orders?.suppliers?.length || 0} suppliers</Badge>
          </div>
          {(orders?.suppliers || []).map((s) => (
            <div key={s.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-xs">
              <div>
                <p className="font-semibold">{s.name}</p>
                <p className="text-muted-foreground">{s.email || 'No email'} {s.phone ? `· ${s.phone}` : ''}</p>
              </div>
              <Badge variant="info">Vendor</Badge>
            </div>
          ))}
          {(orders?.purchaseOrders || []).map((po) => (
            <div key={po.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-xs">
              <span>PO {po.poNumber} · {po.supplier?.name || 'Supplier'}</span>
              <Badge variant="warning">{po.status}</Badge>
            </div>
          ))}
        </Card>
      </div>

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

      <Modal open={orderModalOpen} onClose={() => setOrderModalOpen(false)} title="Create Sales Order">
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium">Customer *</label>
            <Select value={orderCustomerId} onChange={(e) => setOrderCustomerId(e.target.value)} className="mt-1">
              <option value="">Select customer...</option>
              {(customers || []).map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </div>
          <div>
            <label className="text-xs font-medium">Inventory SKU *</label>
            <Select
              value={orderProductId}
              onChange={(e) => {
                const pid = e.target.value;
                setOrderProductId(pid);
                const found = (products || []).find((p) => p.id === pid);
                if (found) setOrderPrice(String(found.unitPrice));
              }}
              className="mt-1"
            >
              <option value="">Select product...</option>
              {(products || []).map((p) => (
                <option key={p.id} value={p.id}>{p.sku} · {p.name} ({p.stockQuantity} avail)</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-medium">Quantity</label>
              <Input type="number" min="1" value={orderQty} onChange={(e) => setOrderQty(e.target.value)} className="mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium">Unit Price</label>
              <Input type="number" min="0" value={orderPrice} onChange={(e) => setOrderPrice(e.target.value)} className="mt-1" />
            </div>
          </div>
          {partnerUsers.length > 0 && (
            <div>
              <label className="text-xs font-medium">Assign Partner Vendor (Portal Fulfillment)</label>
              <Select value={orderPartnerUserId} onChange={(e) => setOrderPartnerUserId(e.target.value)} className="mt-1">
                <option value="">Internal Warehouse Fulfillment</option>
                {partnerUsers.map((m) => (
                  <option key={m.user.id} value={m.user.id}>{m.user.fullName} ({m.user.email})</option>
                ))}
              </Select>
            </div>
          )}
          <div className="flex justify-between items-center pt-1 text-xs">
            <span className="text-muted-foreground">Order Total: <strong>{formatCurrency(Number(orderQty || 0) * Number(orderPrice || 0))}</strong></span>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setOrderModalOpen(false)}>Cancel</Button>
              <Button
                onClick={() => createOrderMutation.mutate()}
                disabled={!orderCustomerId || !orderProductId || createOrderMutation.isPending}
              >
                Create Order
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      <Modal open={supplierModalOpen} onClose={() => setSupplierModalOpen(false)} title="Add Supplier">
        <div className="space-y-3">
          <Input value={supName} onChange={(e) => setSupName(e.target.value)} placeholder="Supplier Name *" />
          <Input value={supEmail} onChange={(e) => setSupEmail(e.target.value)} placeholder="Contact Email" />
          <Input value={supPhone} onChange={(e) => setSupPhone(e.target.value)} placeholder="Phone Number" />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSupplierModalOpen(false)}>Cancel</Button>
            <Button onClick={() => createSupplierMutation.mutate()} disabled={!supName || createSupplierMutation.isPending}>
              Save Supplier
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

