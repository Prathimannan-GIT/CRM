'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, FileText, Mail, Plus, X } from 'lucide-react';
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
  Skeleton,
  StatCard,
} from '@/components/ui/primitives';
import { formatCurrency, formatDate } from '@/lib/utils';

interface Pipeline {
  id: string;
  name: string;
  stages: Array<{ id: string; name: string; probability: number; color: string; isWon: boolean }>;
}

interface Opportunity {
  id: string;
  title: string;
  value: string | number;
  probability: number;
  status: string;
  stageId: string;
  expectedCloseDate?: string;
  customer: { id: string; name: string };
  stage: { id: string; name: string };
}

interface Quotation {
  id: string;
  quotationNumber: string;
  status: string;
  totalAmount: string | number;
  discountPercent: string | number;
  customer: { name: string };
}

export default function SalesPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'PIPELINE' | 'QUOTATIONS' | 'FORECAST'>('PIPELINE');
  const [dealModalOpen, setDealModalOpen] = useState(false);
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);

  const [dealTitle, setDealTitle] = useState('');
  const [dealCustomerId, setDealCustomerId] = useState('');
  const [dealValue, setDealValue] = useState('15000');

  const [quoteCustId, setQuoteCustId] = useState('');
  const [quoteDiscount, setQuoteDiscount] = useState('5');
  const [quoteItemName, setQuoteItemName] = useState('Enterprise Annual License');
  const [quoteQty, setQuoteQty] = useState('10');
  const [quotePrice, setQuotePrice] = useState('1200');

  const { data: pipelines, isLoading: pLoading } = useQuery({
    queryKey: ['pipelines', activeOrgId],
    queryFn: () => apiRequest<Pipeline[]>('/pipelines'),
    enabled: Boolean(activeOrgId),
  });

  const { data: opps } = useQuery({
    queryKey: ['opportunities', activeOrgId],
    queryFn: () => apiRequest<Opportunity[]>('/opportunities'),
    enabled: Boolean(activeOrgId),
  });

  const { data: customers } = useQuery({
    queryKey: ['customers-mini', activeOrgId],
    queryFn: () => apiRequest<Array<{ id: string; name: string }>>('/customers?limit=100'),
    enabled: Boolean(activeOrgId),
  });

  const { data: quotations } = useQuery({
    queryKey: ['quotations', activeOrgId],
    queryFn: () => apiRequest<Quotation[]>('/quotations'),
    enabled: Boolean(activeOrgId) && tab === 'QUOTATIONS',
  });

  const { data: forecast } = useQuery({
    queryKey: ['sales-forecast', activeOrgId],
    queryFn: () =>
      apiRequest<{
        analytics: { wonCount: number; wonValue: number; lostCount: number; openCount: number; weightedForecast: number; winRatePercent: number };
      }>('/sales/forecast'),
    enabled: Boolean(activeOrgId) && tab === 'FORECAST',
  });

  const moveStageMutation = useMutation({
    mutationFn: ({ oppId, stageId }: { oppId: string; stageId: string }) =>
      apiRequest(`/opportunities/${oppId}/stage`, { method: 'POST', body: JSON.stringify({ stageId }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Deal moved to new stage');
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to move deal'),
  });

  const createDealMutation = useMutation({
    mutationFn: () =>
      apiRequest('/opportunities', {
        method: 'POST',
        body: JSON.stringify({ title: dealTitle, customerId: dealCustomerId, value: Number(dealValue) }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
      toast.success('Opportunity created');
      setDealTitle('');
      setDealModalOpen(false);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to create deal'),
  });

  const createQuoteMutation = useMutation({
    mutationFn: () =>
      apiRequest('/quotations', {
        method: 'POST',
        body: JSON.stringify({
          customerId: quoteCustId,
          discountPercent: Number(quoteDiscount),
          items: [{ name: quoteItemName, quantity: Number(quoteQty), unitPrice: Number(quotePrice) }],
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      toast.success('Quotation generated');
      setQuoteModalOpen(false);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to create quotation'),
  });

  const approveQuoteMutation = useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }) =>
      apiRequest(`/quotations/${id}/approve`, { method: 'POST', body: JSON.stringify({ approve }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      toast.success('Quotation decision recorded');
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Permission required'),
  });

  const emailQuoteMutation = useMutation({
    mutationFn: (id: string) => apiRequest<{ status: string; to: string; error?: string }>(`/quotations/${id}/send-email`, { method: 'POST', body: JSON.stringify({}) }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      if (res.status === 'SENT') toast.success(`Quotation emailed to ${res.to}`);
      else toast.info(res.error || 'Quotation email queued (configure SMTP in Integrations)');
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to email quotation'),
  });

  const convertToInvoiceMutation = useMutation({
    mutationFn: (id: string) => apiRequest<{ invoiceNumber: string }>(`/quotations/${id}/convert-to-invoice`, { method: 'POST' }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['finance-report'] });
      toast.success(`Invoice ${res.invoiceNumber} generated in Finance`);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Conversion failed'),
  });

  const activePipeline = pipelines?.[0];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sales & Opportunities"
        subtitle="Manage Kanban sales pipelines, quotations, discount approvals, and revenue forecasting."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setQuoteModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New Quotation
            </Button>
            <Button size="sm" onClick={() => setDealModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New Opportunity
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap gap-2 border-b border-border pb-2">
        {[
          { id: 'PIPELINE' as const, label: 'Kanban Pipeline' },
          { id: 'QUOTATIONS' as const, label: 'Quotations & Approvals' },
          { id: 'FORECAST' as const, label: 'Forecast & Win/Loss' },
        ].map((t) => (
          <Button key={t.id} variant={tab === t.id ? 'primary' : 'ghost'} size="sm" onClick={() => setTab(t.id)}>
            {t.label}
          </Button>
        ))}
      </div>

      {tab === 'PIPELINE' && (
        pLoading || !activePipeline ? (
          <Skeleton className="h-80 w-full" />
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-4">
            {activePipeline.stages.map((stage) => {
              const stageOpps = (opps || []).filter((o) => o.stageId === stage.id);
              const stageSum = stageOpps.reduce((s, o) => s + Number(o.value), 0);
              return (
                <div
                  key={stage.id}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    const oppId = e.dataTransfer.getData('text/plain');
                    if (oppId) moveStageMutation.mutate({ oppId, stageId: stage.id });
                  }}
                  className="w-72 shrink-0 rounded-xl border border-border bg-muted/40 p-3 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold">{stage.name}</p>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        {stageOpps.length} deals · {formatCurrency(stageSum)}
                      </p>
                    </div>
                    <Badge>{stage.probability}%</Badge>
                  </div>

                  <div className="space-y-2.5">
                    {stageOpps.map((opp) => (
                      <Card
                        key={opp.id}
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData('text/plain', opp.id)}
                        className="p-3 cursor-grab active:cursor-grabbing space-y-2"
                      >
                        <p className="text-xs font-semibold">{opp.title}</p>
                        <p className="text-[11px] text-muted-foreground">{opp.customer.name}</p>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold tabular-nums">{formatCurrency(opp.value)}</span>
                          <Badge variant={opp.status === 'WON' ? 'success' : 'primary'}>{opp.status}</Badge>
                        </div>
                        <Select
                          value={opp.stageId}
                          onChange={(e) => moveStageMutation.mutate({ oppId: opp.id, stageId: e.target.value })}
                          className="h-7 text-[11px]"
                        >
                          {activePipeline.stages.map((st) => (
                            <option key={st.id} value={st.id}>
                              Move → {st.name}
                            </option>
                          ))}
                        </Select>
                      </Card>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {tab === 'QUOTATIONS' && (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-muted/50 text-[11px] uppercase text-muted-foreground">
              <tr>
                <th className="p-3">Quote #</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Discount %</th>
                <th className="p-3">Total</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Approval</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(quotations || []).map((q) => (
                <tr key={q.id}>
                  <td className="p-3 font-medium">{q.quotationNumber}</td>
                  <td className="p-3">{q.customer.name}</td>
                  <td className="p-3 tabular-nums">{Number(q.discountPercent)}%</td>
                  <td className="p-3 tabular-nums font-semibold">{formatCurrency(q.totalAmount)}</td>
                  <td className="p-3">
                    <Badge variant={q.status === 'APPROVED' ? 'success' : q.status === 'PENDING_APPROVAL' ? 'warning' : 'info'}>
                      {q.status}
                    </Badge>
                  </td>
                  <td className="p-3 text-right space-x-1 whitespace-nowrap">
                    <Button size="sm" variant="ghost" onClick={() => emailQuoteMutation.mutate(q.id)}>
                      <Mail className="h-3 w-3" /> Email
                    </Button>
                    {q.status !== 'APPROVED' && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => approveQuoteMutation.mutate({ id: q.id, approve: true })}>
                          <Check className="h-3 w-3" /> Approve
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => approveQuoteMutation.mutate({ id: q.id, approve: false })}>
                          <X className="h-3 w-3" />
                        </Button>
                      </>
                    )}
                    <Button size="sm" variant="outline" onClick={() => convertToInvoiceMutation.mutate(q.id)}>
                      <FileText className="h-3 w-3" /> To Invoice
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {tab === 'FORECAST' && forecast && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Weighted Forecast" value={formatCurrency(forecast.analytics.weightedForecast)} tone="violet" />
          <StatCard label="Win Rate" value={`${forecast.analytics.winRatePercent}%`} tone="success" />
          <StatCard label="Closed Won Value" value={formatCurrency(forecast.analytics.wonValue)} hint={`${forecast.analytics.wonCount} deals won`} />
          <StatCard label="Open / Lost Deals" value={`${forecast.analytics.openCount} / ${forecast.analytics.lostCount}`} />
        </div>
      )}

      <Modal open={dealModalOpen} onClose={() => setDealModalOpen(false)} title="Create Sales Opportunity">
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium">Deal Title *</label>
            <Input value={dealTitle} onChange={(e) => setDealTitle(e.target.value)} placeholder="Enterprise Expansion 2027" className="mt-1" />
          </div>
          <div>
            <label className="text-xs font-medium">Customer *</label>
            <Select value={dealCustomerId} onChange={(e) => setDealCustomerId(e.target.value)} className="mt-1">
              <option value="">Select customer...</option>
              {(customers || []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="text-xs font-medium">Deal Value *</label>
            <Input type="number" value={dealValue} onChange={(e) => setDealValue(e.target.value)} className="mt-1" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setDealModalOpen(false)}>Cancel</Button>
            <Button onClick={() => createDealMutation.mutate()} disabled={!dealTitle || !dealCustomerId}>
              Create Opportunity
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={quoteModalOpen} onClose={() => setQuoteModalOpen(false)} title="Create Quotation">
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium">Customer *</label>
            <Select value={quoteCustId} onChange={(e) => setQuoteCustId(e.target.value)} className="mt-1">
              <option value="">Select customer...</option>
              {(customers || []).map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </div>
          <div>
            <label className="text-xs font-medium">Line Item Name *</label>
            <Input value={quoteItemName} onChange={(e) => setQuoteItemName(e.target.value)} className="mt-1" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-xs font-medium">Qty</label>
              <Input type="number" value={quoteQty} onChange={(e) => setQuoteQty(e.target.value)} className="mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium">Unit Price</label>
              <Input type="number" value={quotePrice} onChange={(e) => setQuotePrice(e.target.value)} className="mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium">Discount %</label>
              <Input type="number" value={quoteDiscount} onChange={(e) => setQuoteDiscount(e.target.value)} className="mt-1" />
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground">Discounts above 10% automatically trigger a manager approval workflow.</p>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setQuoteModalOpen(false)}>Cancel</Button>
            <Button onClick={() => createQuoteMutation.mutate()} disabled={!quoteCustId}>Generate Quotation</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

