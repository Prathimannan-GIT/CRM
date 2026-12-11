'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CreditCard, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest, ApiError } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import {
  Badge,
  Button,
  Card,
  Input,
  Modal,
  PageHeader,
  Select,
  StatCard,
} from '@/components/ui/primitives';
import { formatCurrency, formatDate } from '@/lib/utils';

interface InvoiceRow {
  id: string;
  invoiceNumber: string;
  status: string;
  currencyCode: string;
  taxType: string;
  taxBreakdown?: { cgst?: number; sgst?: number; igst?: number };
  totalAmount: string | number;
  paidAmount: string | number;
  balanceDue: string | number;
  dueDate: string;
  customer: { id: string; name: string };
}

export default function FinancePage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [invModalOpen, setInvModalOpen] = useState(false);
  const [payInvoice, setPayInvoice] = useState<InvoiceRow | null>(null);

  const [customerId, setCustomerId] = useState('');
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10));
  const [taxType, setTaxType] = useState<'STANDARD' | 'GST_INTRA' | 'GST_INTER' | 'NONE'>('STANDARD');
  const [taxRate, setTaxRate] = useState('18');
  const [itemName, setItemName] = useState('CRM Implementation Services');
  const [itemQty, setItemQty] = useState('1');
  const [itemPrice, setItemPrice] = useState('5000');

  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('BANK_TRANSFER');

  const { data: report } = useQuery({
    queryKey: ['finance-report', activeOrgId],
    queryFn: () =>
      apiRequest<{
        currencyCode: string;
        summary: { totalBilled: number; totalCollected: number; totalOutstanding: number; overdueAmount: number; collectionRatePercent: number };
        invoices: InvoiceRow[];
      }>('/finance/reports'),
    enabled: Boolean(activeOrgId),
  });

  const { data: customers } = useQuery({
    queryKey: ['customers-fin', activeOrgId],
    queryFn: () => apiRequest<Array<{ id: string; name: string }>>('/customers?limit=100'),
    enabled: Boolean(activeOrgId),
  });

  const createInvMutation = useMutation({
    mutationFn: () =>
      apiRequest('/invoices', {
        method: 'POST',
        body: JSON.stringify({
          customerId,
          dueDate,
          taxType,
          taxRatePercent: Number(taxRate),
          currencyCode: report?.currencyCode || 'USD',
          items: [{ name: itemName, quantity: Number(itemQty), unitPrice: Number(itemPrice) }],
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finance-report'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Invoice created');
      setInvModalOpen(false);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to create invoice'),
  });

  const payMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/invoices/${payInvoice!.id}/payments`, {
        method: 'POST',
        body: JSON.stringify({ amount: Number(payAmount), method: payMethod }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finance-report'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Payment recorded in immutable ledger');
      setPayInvoice(null);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Payment error'),
  });

  const cur = report?.currencyCode || 'USD';
  const s = report?.summary;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Finance, Billing & Taxes"
        subtitle="Configurable global tax & India GST rules, immutable payment ledger, and receivables tracking."
        actions={
          <Button size="sm" onClick={() => setInvModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Create Invoice
          </Button>
        }
      />

      {s && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total Billed" value={formatCurrency(s.totalBilled, cur)} />
          <StatCard label="Total Collected" value={formatCurrency(s.totalCollected, cur)} tone="success" />
          <StatCard label="Outstanding Balance" value={formatCurrency(s.totalOutstanding, cur)} tone="warning" />
          <StatCard label="Overdue Exposure" value={formatCurrency(s.overdueAmount, cur)} hint={`${s.collectionRatePercent}% collection rate`} tone="danger" />
        </div>
      )}

      <Card className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-border bg-muted/50 text-[11px] uppercase text-muted-foreground">
            <tr>
              <th className="p-3">Invoice #</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Tax Mode</th>
              <th className="p-3">Total</th>
              <th className="p-3">Balance Due</th>
              <th className="p-3">Due Date</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {(report?.invoices || []).map((inv) => (
              <tr key={inv.id} className="hover:bg-muted/40">
                <td className="p-3 font-medium">{inv.invoiceNumber}</td>
                <td className="p-3">{inv.customer.name}</td>
                <td className="p-3">
                  <span>{inv.taxType}</span>
                  {inv.taxBreakdown && (inv.taxBreakdown.cgst || inv.taxBreakdown.igst) ? (
                    <span className="block text-[10px] text-muted-foreground">
                      CGST {inv.taxBreakdown.cgst || 0} / SGST {inv.taxBreakdown.sgst || 0} / IGST {inv.taxBreakdown.igst || 0}
                    </span>
                  ) : null}
                </td>
                <td className="p-3 tabular-nums font-medium">{formatCurrency(inv.totalAmount, inv.currencyCode)}</td>
                <td className="p-3 tabular-nums font-semibold">{formatCurrency(inv.balanceDue, inv.currencyCode)}</td>
                <td className="p-3">{formatDate(inv.dueDate)}</td>
                <td className="p-3">
                  <Badge variant={inv.status === 'PAID' ? 'success' : inv.status === 'OVERDUE' ? 'danger' : 'warning'}>
                    {inv.status}
                  </Badge>
                </td>
                <td className="p-3 text-right">
                  {Number(inv.balanceDue) > 0 && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setPayInvoice(inv);
                        setPayAmount(String(inv.balanceDue));
                      }}
                    >
                      <CreditCard className="h-3.5 w-3.5" /> Record Payment
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Modal open={invModalOpen} onClose={() => setInvModalOpen(false)} title="Create Customer Invoice">
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium">Customer *</label>
            <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="mt-1">
              <option value="">Select customer...</option>
              {(customers || []).map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-medium">Due Date</label>
              <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium">Tax Profile</label>
              <Select value={taxType} onChange={(e) => setTaxType(e.target.value as typeof taxType)} className="mt-1">
                <option value="STANDARD">Standard Tax</option>
                <option value="GST_INTRA">India GST (CGST + SGST)</option>
                <option value="GST_INTER">India GST (IGST)</option>
                <option value="NONE">Tax Exempt (0%)</option>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2">
            <div className="col-span-2">
              <label className="text-xs font-medium">Line Item *</label>
              <Input value={itemName} onChange={(e) => setItemName(e.target.value)} className="mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium">Qty</label>
              <Input type="number" value={itemQty} onChange={(e) => setItemQty(e.target.value)} className="mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium">Unit Price</label>
              <Input type="number" value={itemPrice} onChange={(e) => setItemPrice(e.target.value)} className="mt-1" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium">Tax Rate %</label>
            <Input type="number" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} className="mt-1" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setInvModalOpen(false)}>Cancel</Button>
            <Button onClick={() => createInvMutation.mutate()} disabled={!customerId || !itemName}>
              Issue Invoice
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(payInvoice)}
        onClose={() => setPayInvoice(null)}
        title={`Record Payment for ${payInvoice?.invoiceNumber || ''}`}
      >
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium">Amount</label>
            <Input type="number" step="0.01" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className="mt-1" />
          </div>
          <div>
            <label className="text-xs font-medium">Method</label>
            <Select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className="mt-1">
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="CARD">Card</option>
              <option value="UPI">UPI</option>
              <option value="STRIPE_SANDBOX">Stripe (Sandbox)</option>
              <option value="RAZORPAY_SANDBOX">Razorpay (Sandbox)</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPayInvoice(null)}>Cancel</Button>
            <Button onClick={() => payMutation.mutate()} disabled={payMutation.isPending}>
              Confirm Payment
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

