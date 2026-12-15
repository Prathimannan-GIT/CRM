'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CreditCard, Mail, Plus, Printer } from 'lucide-react';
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
  customer: { id: string; name: string; email?: string };
}

export default function FinancePage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'INVOICES' | 'PAYMENTS'>('INVOICES');
  const [invModalOpen, setInvModalOpen] = useState(false);
  const [payInvoice, setPayInvoice] = useState<InvoiceRow | null>(null);
  const [emailInvoice, setEmailInvoice] = useState<InvoiceRow | null>(null);
  const [toEmail, setToEmail] = useState('');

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

  const { data: payments } = useQuery({
    queryKey: ['finance-payments', activeOrgId],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          paymentNumber: string;
          amount: string;
          currencyCode: string;
          method: string;
          paidAt: string;
          customer: { name: string };
          allocations?: Array<{ invoice: { invoiceNumber: string } }>;
        }>
      >('/payments'),
    enabled: Boolean(activeOrgId) && tab === 'PAYMENTS',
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
      queryClient.invalidateQueries({ queryKey: ['finance-payments'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Payment recorded in immutable ledger');
      setPayInvoice(null);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Payment error'),
  });

  const emailInvMutation = useMutation({
    mutationFn: () =>
      apiRequest<{ status: string; error?: string; to: string }>(`/invoices/${emailInvoice!.id}/send-email`, {
        method: 'POST',
        body: JSON.stringify({ toEmail }),
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['finance-report'] });
      setEmailInvoice(null);
      if (res.status === 'SENT') toast.success(`Invoice emailed to ${res.to}`);
      else toast.info(res.error || 'Email recorded; configure SMTP in Integrations to deliver.');
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Email failed'),
  });

  const cur = report?.currencyCode || 'USD';
  const s = report?.summary;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Finance, Billing & Taxes"
        subtitle="Configurable global tax & India GST rules, immutable payment ledger, invoice emailing, and receivables."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" /> Print Ledger
            </Button>
            <Button size="sm" onClick={() => setInvModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Create Invoice
            </Button>
          </>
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

      <div className="flex gap-2 border-b border-border pb-2 print:hidden">
        <Button variant={tab === 'INVOICES' ? 'primary' : 'ghost'} size="sm" onClick={() => setTab('INVOICES')}>
          Invoices ({report?.invoices?.length || 0})
        </Button>
        <Button variant={tab === 'PAYMENTS' ? 'primary' : 'ghost'} size="sm" onClick={() => setTab('PAYMENTS')}>
          Immutable Payments Ledger
        </Button>
      </div>

      {tab === 'INVOICES' ? (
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
                <th className="p-3 text-right">Actions</th>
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
                  <td className="p-3 text-right space-x-1 whitespace-nowrap">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEmailInvoice(inv);
                        setToEmail(inv.customer.email || '');
                      }}
                    >
                      <Mail className="h-3.5 w-3.5" /> Email
                    </Button>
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
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-muted/50 text-[11px] uppercase text-muted-foreground">
              <tr>
                <th className="p-3">Payment #</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Invoice</th>
                <th className="p-3">Method</th>
                <th className="p-3">Amount</th>
                <th className="p-3">Paid On</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(payments || []).map((p) => (
                <tr key={p.id}>
                  <td className="p-3 font-mono font-medium">{p.paymentNumber}</td>
                  <td className="p-3">{p.customer.name}</td>
                  <td className="p-3">{p.allocations?.[0]?.invoice?.invoiceNumber || '—'}</td>
                  <td className="p-3"><Badge>{p.method}</Badge></td>
                  <td className="p-3 tabular-nums font-semibold text-emerald-600">{formatCurrency(p.amount, p.currencyCode)}</td>
                  <td className="p-3">{formatDate(p.paidAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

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
            <Button onClick={() => createInvMutation.mutate()} disabled={!customerId || !itemName}>Issue Invoice</Button>
          </div>
        </div>
      </Modal>

      <Modal open={Boolean(payInvoice)} onClose={() => setPayInvoice(null)} title={`Record Payment for ${payInvoice?.invoiceNumber || ''}`}>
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
            <Button onClick={() => payMutation.mutate()} disabled={payMutation.isPending}>Confirm Payment</Button>
          </div>
        </div>
      </Modal>

      <Modal open={Boolean(emailInvoice)} onClose={() => setEmailInvoice(null)} title={`Email Invoice ${emailInvoice?.invoiceNumber || ''}`}>
        <div className="space-y-3">
          <Input type="email" value={toEmail} onChange={(e) => setToEmail(e.target.value)} placeholder="Customer email address *" />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEmailInvoice(null)}>Cancel</Button>
            <Button onClick={() => emailInvMutation.mutate()} disabled={!toEmail}>
              <Mail className="h-3.5 w-3.5" /> Send Invoice Email
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
