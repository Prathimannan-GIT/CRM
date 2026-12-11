'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, Input, PageHeader, StatCard, Textarea } from '@/components/ui/primitives';
import { formatCurrency } from '@/lib/utils';

export default function CustomerPortalPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');

  const { data } = useQuery({
    queryKey: ['customer-portal', activeOrgId],
    queryFn: () =>
      apiRequest<{
        customer: { name: string; email?: string; healthStatus: string };
        quotations: Array<{ id: string; quotationNumber: string; totalAmount: string; status: string }>;
        invoices: Array<{ id: string; invoiceNumber: string; totalAmount: string; balanceDue: string; status: string }>;
        tickets: Array<{ id: string; ticketNumber: string; subject: string; status: string }>;
        commitments: Array<{ id: string; title: string; status: string }>;
      }>('/portal/customer/summary'),
    enabled: Boolean(activeOrgId),
  });

  const decideQuote = useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }) =>
      apiRequest(`/portal/customer/quotations/${id}/decision`, { method: 'POST', body: JSON.stringify({ approve }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer-portal'] });
      toast.success('Quotation response submitted');
    },
  });

  const submitTicket = useMutation({
    mutationFn: () =>
      apiRequest('/portal/customer/tickets', { method: 'POST', body: JSON.stringify({ subject, description }) }),
    onSuccess: () => {
      setSubject('');
      setDescription('');
      queryClient.invalidateQueries({ queryKey: ['customer-portal'] });
      toast.success('Support ticket submitted');
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Customer Portal — ${data?.customer?.name || 'My Account'}`}
        subtitle="View your quotations, invoices, support cases, and active service commitments."
      />

      {data && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Quotations" value={data.quotations.length} />
            <StatCard label="Invoices" value={data.invoices.length} />
            <StatCard label="Support Cases" value={data.tickets.length} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5 space-y-3">
              <h2 className="text-sm font-semibold">Quotations & Invoices</h2>
              {data.quotations.map((q) => (
                <div key={q.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-xs">
                  <div>
                    <p className="font-semibold">{q.quotationNumber}</p>
                    <p className="text-muted-foreground tabular-nums">{formatCurrency(q.totalAmount)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge>{q.status}</Badge>
                    {q.status === 'SENT' && (
                      <Button size="sm" variant="outline" onClick={() => decideQuote.mutate({ id: q.id, approve: true })}>
                        <Check className="h-3.5 w-3.5" /> Approve
                      </Button>
                    )}
                  </div>
                </div>
              ))}
              {data.invoices.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-xs">
                  <span>{inv.invoiceNumber}</span>
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums font-medium">{formatCurrency(inv.totalAmount)}</span>
                    <Badge variant={inv.status === 'PAID' ? 'success' : 'warning'}>{inv.status}</Badge>
                  </div>
                </div>
              ))}
            </Card>

            <Card className="p-5 space-y-3">
              <h2 className="text-sm font-semibold">Submit Support Ticket</h2>
              <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject *" />
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="How can we help?" />
              <Button size="sm" onClick={() => submitTicket.mutate()} disabled={!subject || !description}>
                <Plus className="h-3.5 w-3.5" /> Submit Ticket
              </Button>

              <div className="pt-2 space-y-2">
                {data.tickets.map((t) => (
                  <div key={t.id} className="flex justify-between rounded-lg border border-border p-2.5 text-xs">
                    <span>{t.ticketNumber} · {t.subject}</span>
                    <Badge>{t.status}</Badge>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

