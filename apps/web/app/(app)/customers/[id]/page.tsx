'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bot, HeartPulse, Network, Plus, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api-client';
import {
  Badge,
  Button,
  Card,
  Input,
  PageHeader,
  Select,
  Skeleton,
  StatCard,
  Textarea,
} from '@/components/ui/primitives';
import { formatCurrency, formatDate } from '@/lib/utils';

interface Customer360 {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  industry?: string;
  segment?: string;
  lifetimeValue: string | number;
  healthStatus: string;
  healthScore: number;
  effortScore: number;
  contacts: Array<{ id: string; firstName: string; lastName: string; email?: string; designation?: string }>;
  notes: Array<{ id: string; content: string; createdAt: string }>;
  interactions: Array<{ id: string; channel: string; subject: string; summary: string; sentiment: string; createdAt: string }>;
  opportunities: Array<{ id: string; title: string; value: string; status: string; stage?: { name: string } }>;
  invoices: Array<{ id: string; invoiceNumber: string; totalAmount: string; balanceDue: string; status: string }>;
  supportTickets: Array<{ id: string; ticketNumber: string; subject: string; status: string; priorityLevel: string }>;
  commitments: Array<{ id: string; title: string; dueDate: string; status: string }>;
}

export default function Customer360Page() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'OVERVIEW' | 'MEMORY' | 'CONTACTS' | 'INTERACTIONS'>('OVERVIEW');
  const [note, setNote] = useState('');
  const [contactFirst, setContactFirst] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [intSubject, setIntSubject] = useState('');
  const [intSummary, setIntSummary] = useState('');
  const [intChannel, setIntChannel] = useState('EMAIL');
  const [aiSummary, setAiSummary] = useState<{ facts: string[]; prediction: string } | null>(null);

  const { data: customer, isLoading } = useQuery({
    queryKey: ['customer-360', id],
    queryFn: () => apiRequest<Customer360>(`/customers/${id}`),
    enabled: Boolean(id),
  });

  const { data: memoryGraph } = useQuery({
    queryKey: ['memory-graph', id],
    queryFn: () =>
      apiRequest<{
        nodes: Array<{ id: string; type: string; label: string; status?: string }>;
        edges: Array<{ source: string; target: string; relationship: string }>;
      }>(`/intelligence/memory-graph/${id}`),
    enabled: Boolean(id) && tab === 'MEMORY',
  });

  const recalcMutation = useMutation({
    mutationFn: () => apiRequest(`/customers/${id}/health`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer-360', id] });
      toast.success('Relationship Health & Effort score recalculated');
    },
  });

  const addNoteMutation = useMutation({
    mutationFn: () => apiRequest(`/customers/${id}/notes`, { method: 'POST', body: JSON.stringify({ content: note }) }),
    onSuccess: () => {
      setNote('');
      queryClient.invalidateQueries({ queryKey: ['customer-360', id] });
      toast.success('Note added');
    },
  });

  const addContactMutation = useMutation({
    mutationFn: () =>
      apiRequest('/customers/contacts', {
        method: 'POST',
        body: JSON.stringify({ customerId: id, firstName: contactFirst, email: contactEmail }),
      }),
    onSuccess: () => {
      setContactFirst('');
      setContactEmail('');
      queryClient.invalidateQueries({ queryKey: ['customer-360', id] });
      toast.success('Contact added');
    },
  });

  const addInteractionMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/customers/${id}/interactions`, {
        method: 'POST',
        body: JSON.stringify({ channel: intChannel, subject: intSubject, summary: intSummary }),
      }),
    onSuccess: () => {
      setIntSubject('');
      setIntSummary('');
      queryClient.invalidateQueries({ queryKey: ['customer-360', id] });
      toast.success('Interaction logged & health updated');
    },
  });

  const loadAiSummary = async () => {
    const res = await apiRequest<{ facts: string[]; prediction: string }>('/ai/customer-summary', {
      method: 'POST',
      body: JSON.stringify({ customerId: id }),
    });
    setAiSummary(res);
  };

  if (isLoading || !customer) return <Skeleton className="h-96 w-full" />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={customer.name}
        subtitle={`${customer.industry || 'General'} · ${customer.email || 'No email'} · ${customer.phone || 'No phone'}`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={loadAiSummary}>
              <Bot className="h-3.5 w-3.5" /> Zyra AI Brief
            </Button>
            <Button variant="outline" size="sm" onClick={() => recalcMutation.mutate()}>
              <RefreshCw className="h-3.5 w-3.5" /> Recalculate Health
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Lifetime Value" value={formatCurrency(customer.lifetimeValue)} />
        <StatCard
          label="Health Index"
          value={`${customer.healthScore}/100`}
          hint={customer.healthStatus}
          icon={<HeartPulse className="h-4 w-4" />}
          tone={customer.healthStatus === 'HEALTHY' ? 'success' : customer.healthStatus === 'AT_RISK' ? 'danger' : 'warning'}
        />
        <StatCard label="Effort Score" value={`${customer.effortScore}/100`} hint="Lower indicates less friction" />
        <StatCard
          label="Active Deals & Tickets"
          value={`${customer.opportunities.length} / ${customer.supportTickets.length}`}
        />
      </div>

      {aiSummary && (
        <Card className="p-4 border-[#FF6B00]/40 dark:border-[#FF8A2B]/40 bg-[#FFF3E8]/70 dark:bg-[#FF6B00]/10">
          <p className="text-xs font-semibold text-[#FF6B00] dark:text-[#FF8A2B] mb-2">Zyra AI Customer Intelligence Summary</p>
          <ul className="list-disc pl-4 space-y-1 text-xs">
            {aiSummary.facts.map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ul>
          <p className="mt-2 text-xs font-medium text-foreground">{aiSummary.prediction}</p>
        </Card>
      )}

      <div className="flex flex-wrap gap-2 border-b border-border pb-2">
        {[
          { id: 'OVERVIEW' as const, label: '360° Overview' },
          { id: 'MEMORY' as const, label: 'Memory Graph' },
          { id: 'CONTACTS' as const, label: `Contacts (${customer.contacts.length})` },
          { id: 'INTERACTIONS' as const, label: `Interactions & Notes (${customer.interactions.length + customer.notes.length})` },
        ].map((t) => (
          <Button key={t.id} variant={tab === t.id ? 'primary' : 'ghost'} size="sm" onClick={() => setTab(t.id)}>
            {t.label}
          </Button>
        ))}
      </div>

      {tab === 'OVERVIEW' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold">Sales Opportunities</h2>
            {customer.opportunities.length === 0 ? (
              <p className="text-xs text-muted-foreground">No opportunities linked.</p>
            ) : (
              customer.opportunities.map((o) => (
                <div key={o.id} className="flex justify-between rounded-lg border border-border p-3 text-xs">
                  <div>
                    <p className="font-medium">{o.title}</p>
                    <p className="text-muted-foreground">{o.stage?.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold tabular-nums">{formatCurrency(o.value)}</p>
                    <Badge>{o.status}</Badge>
                  </div>
                </div>
              ))
            )}
          </Card>

          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold">Invoices & Commitments</h2>
            {customer.invoices.map((inv) => (
              <div key={inv.id} className="flex justify-between rounded-lg border border-border p-3 text-xs">
                <span>{inv.invoiceNumber}</span>
                <div className="flex items-center gap-2">
                  <span className="tabular-nums font-medium">{formatCurrency(inv.totalAmount)}</span>
                  <Badge variant={inv.status === 'PAID' ? 'success' : inv.status === 'OVERDUE' ? 'danger' : 'info'}>
                    {inv.status}
                  </Badge>
                </div>
              </div>
            ))}
            {customer.commitments.map((com) => (
              <div key={com.id} className="flex justify-between rounded-lg border border-border p-3 text-xs">
                <span>Promise: {com.title}</span>
                <Badge variant={com.status === 'OVERDUE' ? 'danger' : 'violet'}>{com.status}</Badge>
              </div>
            ))}
          </Card>
        </div>
      )}

      {tab === 'MEMORY' && (
        <Card className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <Network className="h-4 w-4 text-[#1C1E22] dark:text-[#FAF9F7]" />
            <h2 className="text-sm font-semibold">Zyra Customer Memory Graph</h2>
          </div>
          {memoryGraph ? (
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="lg:col-span-2 rounded-xl border border-border bg-muted/20 p-4 overflow-x-auto">
                <svg viewBox="0 0 640 320" className="w-full h-72">
                  <circle cx="320" cy="160" r="34" fill="#FF6B00" />
                  <text x="320" y="164" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="600">
                    CUSTOMER
                  </text>
                  {memoryGraph.nodes.slice(1, 13).map((node, i, arr) => {
                    const angle = (i / Math.max(1, arr.length)) * Math.PI * 2;
                    const x = 320 + Math.cos(angle) * 195;
                    const y = 160 + Math.sin(angle) * 115;
                    return (
                      <g key={node.id}>
                        <line x1="320" y1="160" x2={x} y2={y} stroke="#525866" strokeWidth="1.5" strokeDasharray="3 3" />
                        <circle cx={x} cy={y} r="20" fill="#1C1E22" />
                        <text x={x} y={y + 32} textAnchor="middle" fill="currentColor" fontSize="9">
                          {node.type}: {node.label.slice(0, 18)}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
              <div className="space-y-2 max-h-72 overflow-y-auto text-xs">
                <p className="font-semibold">Connected Entities ({memoryGraph.nodes.length})</p>
                {memoryGraph.nodes.map((n) => (
                  <div key={n.id} className="rounded-lg border border-border p-2 flex items-center justify-between">
                    <span className="truncate">{n.label}</span>
                    <Badge>{n.type}</Badge>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <Skeleton className="h-60 w-full" />
          )}
        </Card>
      )}

      {tab === 'CONTACTS' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold">Contacts</h2>
            {customer.contacts.map((c) => (
              <div key={c.id} className="rounded-lg border border-border p-3 text-xs">
                <p className="font-medium">{c.firstName} {c.lastName}</p>
                <p className="text-muted-foreground">{c.designation || 'Contact'} · {c.email}</p>
              </div>
            ))}
          </Card>
          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold">Add Contact</h2>
            <Input value={contactFirst} onChange={(e) => setContactFirst(e.target.value)} placeholder="First name" />
            <Input value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="Email address" />
            <Button size="sm" onClick={() => addContactMutation.mutate()} disabled={!contactFirst}>
              <Plus className="h-3.5 w-3.5" /> Add Contact
            </Button>
          </Card>
        </div>
      )}

      {tab === 'INTERACTIONS' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold">Log Interaction</h2>
            <Select value={intChannel} onChange={(e) => setIntChannel(e.target.value)}>
              <option value="EMAIL">Email</option>
              <option value="CALL">Phone Call</option>
              <option value="MEETING">Meeting</option>
            </Select>
            <Input value={intSubject} onChange={(e) => setIntSubject(e.target.value)} placeholder="Interaction subject" />
            <Textarea value={intSummary} onChange={(e) => setIntSummary(e.target.value)} placeholder="Outcome summary..." />
            <Button size="sm" onClick={() => addInteractionMutation.mutate()} disabled={!intSubject || !intSummary}>
              Log Interaction
            </Button>
          </Card>
          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold">Internal Notes</h2>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Write internal account note..." />
            <Button size="sm" variant="outline" onClick={() => addNoteMutation.mutate()} disabled={!note}>
              Save Note
            </Button>
            <div className="space-y-2 pt-2">
              {customer.notes.map((n) => (
                <div key={n.id} className="rounded-lg border border-border p-2.5 text-xs">
                  <p>{n.content}</p>
                  <p className="text-[10px] text-muted-foreground mt-1">{formatDate(n.createdAt)}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

