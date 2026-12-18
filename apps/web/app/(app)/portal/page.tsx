'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Download, Plus, Star, X } from 'lucide-react';
import { toast } from 'sonner';
import { API_BASE_URL, apiRequest } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, Input, PageHeader, Select, StatCard, Textarea } from '@/components/ui/primitives';
import { formatCurrency, formatDate } from '@/lib/utils';

export default function CustomerPortalPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [rating, setRating] = useState('5');
  const [feedbackComment, setFeedbackComment] = useState('');

  const { data } = useQuery({
    queryKey: ['customer-portal', activeOrgId],
    queryFn: () =>
      apiRequest<{
        customer: { name: string; email?: string; healthStatus: string };
        quotations: Array<{ id: string; quotationNumber: string; totalAmount: string; status: string }>;
        invoices: Array<{ id: string; invoiceNumber: string; totalAmount: string; balanceDue: string; currencyCode: string; status: string }>;
        payments: Array<{ id: string; paymentNumber: string; amount: string; method: string; paidAt: string }>;
        documents: Array<{ id: string; title: string; folder: string; updatedAt: string }>;
        tickets: Array<{ id: string; ticketNumber: string; subject: string; status: string }>;
        commitments: Array<{ id: string; title: string; dueDate: string; status: string }>;
      }>('/portal/customer/summary'),
    enabled: Boolean(activeOrgId),
  });

  const decideQuote = useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }) =>
      apiRequest(`/portal/customer/quotations/${id}/decision`, { method: 'POST', body: JSON.stringify({ approve }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer-portal'] });
      toast.success('Quotation decision submitted');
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

  const submitFeedback = useMutation({
    mutationFn: () =>
      apiRequest('/portal/customer/feedback', {
        method: 'POST',
        body: JSON.stringify({ rating: Number(rating), comment: feedbackComment }),
      }),
    onSuccess: () => {
      setFeedbackComment('');
      toast.success('Thank you for your feedback!');
    },
  });

  const downloadDoc = async (id: string) => {
    const res = await apiRequest<{ url: string }>(`/documents/${id}/download-url`);
    const full = res.url.startsWith('http') ? res.url : `${API_BASE_URL.replace(/\/api\/v1$/, '')}${res.url}`;
    window.open(full, '_blank');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Customer Portal â€” ${data?.customer?.name || 'My Account'}`}
        subtitle="Review & approve quotations, track invoices & payments, monitor service commitments, download shared documents, and submit support tickets."
      />

      {data && (
        <>
          <div className="grid gap-4 sm:grid-cols-4">
            <StatCard label="Quotations" value={data.quotations.length} />
            <StatCard label="Invoices & Payments" value={`${data.invoices.length} / ${data.payments.length}`} />
            <StatCard label="Active Promises" value={data.commitments.length} />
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
                    <Badge variant={q.status === 'APPROVED' ? 'success' : q.status === 'REJECTED' ? 'danger' : 'info'}>
                      {q.status}
                    </Badge>
                    {(q.status === 'SENT' || q.status === 'DRAFT') && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => decideQuote.mutate({ id: q.id, approve: true })}>
                          <Check className="h-3.5 w-3.5" /> Approve
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => decideQuote.mutate({ id: q.id, approve: false })}>
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
              {data.invoices.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-xs">
                  <div>
                    <p className="font-semibold">{inv.invoiceNumber}</p>
                    <p className="text-[11px] text-muted-foreground">Balance: {formatCurrency(inv.balanceDue, inv.currencyCode)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums font-medium">{formatCurrency(inv.totalAmount, inv.currencyCode)}</span>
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
                    <span>{t.ticketNumber} Â· {t.subject}</span>
                    <Badge>{t.status}</Badge>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5 space-y-3">
              <h2 className="text-sm font-semibold">Service Commitments & Shared Documents</h2>
              {data.commitments.map((c) => (
                <div key={c.id} className="flex justify-between rounded-lg border border-border p-3 text-xs">
                  <span>{c.title} Â· Due {formatDate(c.dueDate)}</span>
                  <Badge variant={c.status === 'FULFILLED' ? 'success' : 'warning'}>{c.status}</Badge>
                </div>
              ))}
              {data.documents.map((d) => (
                <div key={d.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-xs">
                  <span>{d.title} ({d.folder})</span>
                  <Button size="sm" variant="outline" onClick={() => downloadDoc(d.id)}>
                    <Download className="h-3.5 w-3.5" /> Download
                  </Button>
                </div>
              ))}
            </Card>

            <Card className="p-5 space-y-3">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Star className="h-4 w-4 text-[#FF6B00]" /> Rate Your Experience (CSAT Feedback)
              </h2>
              <Select value={rating} onChange={(e) => setRating(e.target.value)}>
                <option value="5">5 / 5 â€” Excellent</option>
                <option value="4">4 / 5 â€” Good</option>
                <option value="3">3 / 5 â€” Average</option>
                <option value="2">2 / 5 â€” Needs Improvement</option>
                <option value="1">1 / 5 â€” Poor</option>
              </Select>
              <Textarea value={feedbackComment} onChange={(e) => setFeedbackComment(e.target.value)} placeholder="Share optional feedback..." />
              <Button size="sm" onClick={() => submitFeedback.mutate()}>Submit Feedback</Button>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
