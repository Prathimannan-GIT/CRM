'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, MessageSquare, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest, ApiError } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, Input, Modal, PageHeader, Select, Textarea } from '@/components/ui/primitives';
import { formatDate } from '@/lib/utils';

interface TicketRow {
  id: string;
  ticketNumber: string;
  subject: string;
  description: string;
  categoryName?: string;
  status: string;
  priorityLevel: string;
  slaDueAt?: string;
  customer?: { id: string; name: string };
  assignedToUser?: { id: string; fullName: string };
  comments?: Array<{ id: string; body: string; isInternal: boolean; createdAt: string }>;
}

export default function SupportPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'TICKETS' | 'KB'>('TICKETS');
  const [ticketOpen, setTicketOpen] = useState(false);
  const [kbOpen, setKbOpen] = useState(false);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [kbSearch, setKbSearch] = useState('');

  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [priorityLevel, setPriorityLevel] = useState('MEDIUM');
  const [categoryName, setCategoryName] = useState('General Support');
  const [customerId, setCustomerId] = useState('');

  const [kbTitle, setKbTitle] = useState('');
  const [kbCategory, setKbCategory] = useState('General');
  const [kbContent, setKbContent] = useState('');

  const [commentBody, setCommentBody] = useState('');
  const [isInternal, setIsInternal] = useState(false);

  const { data: tickets } = useQuery({
    queryKey: ['tickets', activeOrgId],
    queryFn: () => apiRequest<TicketRow[]>('/tickets'),
    enabled: Boolean(activeOrgId),
  });

  const { data: customers } = useQuery({
    queryKey: ['support-customers', activeOrgId],
    queryFn: () => apiRequest<Array<{ id: string; name: string }>>('/customers?limit=100'),
    enabled: Boolean(activeOrgId),
    retry: false,
  });

  const { data: kb } = useQuery({
    queryKey: ['kb', activeOrgId],
    queryFn: () => apiRequest<Array<{ id: string; title: string; category: string; content: string }>>('/knowledge-base'),
    enabled: Boolean(activeOrgId) && tab === 'KB',
  });

  const createTicket = useMutation({
    mutationFn: () =>
      apiRequest('/tickets', {
        method: 'POST',
        body: JSON.stringify({
          subject,
          description,
          priorityLevel,
          categoryName: categoryName || 'General Support',
          customerId: customerId || null,
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      toast.success('Support ticket logged');
      setSubject('');
      setDescription('');
      setCustomerId('');
      setTicketOpen(false);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to create ticket'),
  });

  const escalateMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/tickets/${id}/escalate`, { method: 'POST', body: JSON.stringify({ reason: 'SLA attention required' }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      toast.warning('Ticket escalated');
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to escalate ticket'),
  });

  const resolveMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/tickets/${id}/resolve`, { method: 'POST', body: JSON.stringify({ resolutionNote: 'Resolved via Helpdesk' }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      toast.success('Ticket resolved');
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to resolve ticket'),
  });

  const commentMutation = useMutation({
    mutationFn: ({ id, body, internal }: { id: string; body: string; internal: boolean }) =>
      apiRequest(`/tickets/${id}/comments`, { method: 'POST', body: JSON.stringify({ body, isInternal: internal }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      setCommentBody('');
      toast.success('Reply posted to ticket');
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to post comment'),
  });

  const createKbMutation = useMutation({
    mutationFn: () =>
      apiRequest('/knowledge-base', {
        method: 'POST',
        body: JSON.stringify({ title: kbTitle, category: kbCategory || 'General', content: kbContent }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kb'] });
      toast.success('Knowledge base article published');
      setKbTitle('');
      setKbContent('');
      setKbOpen(false);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to publish KB article'),
  });

  const filteredTickets = (tickets || []).filter((t) => (!statusFilter ? true : t.status === statusFilter));
  const filteredKb = (kb || []).filter((a) => {
    const q = kbSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      a.title.toLowerCase().includes(q) ||
      a.category.toLowerCase().includes(q) ||
      a.content.toLowerCase().includes(q)
    );
  });
  const activeTicket = (tickets || []).find((t) => t.id === selectedTicketId) || null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customer Support & Helpdesk"
        subtitle="Manage support SLAs, escalations, customer replies, and self-service knowledge base."
        actions={
          tab === 'TICKETS' ? (
            <Button size="sm" onClick={() => setTicketOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New Ticket
            </Button>
          ) : (
            <Button size="sm" onClick={() => setKbOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New KB Article
            </Button>
          )
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <Button variant={tab === 'TICKETS' ? 'primary' : 'outline'} size="sm" onClick={() => setTab('TICKETS')}>
            Support Tickets
          </Button>
          <Button variant={tab === 'KB' ? 'primary' : 'outline'} size="sm" onClick={() => setTab('KB')}>
            Knowledge Base
          </Button>
        </div>
        {tab === 'TICKETS' ? (
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-8 w-44 text-xs">
            <option value="">All Ticket Statuses</option>
            <option value="OPEN">OPEN</option>
            <option value="ASSIGNED">ASSIGNED</option>
            <option value="IN_PROGRESS">IN_PROGRESS</option>
            <option value="ESCALATED">ESCALATED</option>
            <option value="RESOLVED">RESOLVED</option>
          </Select>
        ) : (
          <div className="relative w-64">
            <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-2.5" />
            <Input
              value={kbSearch}
              onChange={(e) => setKbSearch(e.target.value)}
              placeholder="Search knowledge base..."
              className="pl-8 h-8 text-xs"
            />
          </div>
        )}
      </div>

      {tab === 'TICKETS' ? (
        <Card className="divide-y divide-border">
          {filteredTickets.map((t) => (
            <div key={t.id} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <button
                  type="button"
                  onClick={() => setSelectedTicketId(t.id)}
                  className="text-left text-sm font-semibold hover:text-[#FF6B00] transition-colors"
                >
                  {t.ticketNumber} Â· {t.subject}
                </button>
                <p className="text-xs text-muted-foreground">
                  {t.customer?.name || 'General'} Â· {t.assignedToUser?.fullName || 'Unassigned'} Â· SLA Due {formatDate(t.slaDueAt)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={t.priorityLevel === 'CRITICAL' || t.priorityLevel === 'HIGH' ? 'danger' : 'info'}>
                  {t.priorityLevel}
                </Badge>
                <Badge variant={t.status === 'ESCALATED' ? 'danger' : t.status === 'RESOLVED' ? 'success' : 'warning'}>
                  {t.status}
                </Badge>
                <Button size="sm" variant="outline" onClick={() => setSelectedTicketId(t.id)}>
                  <MessageSquare className="h-3.5 w-3.5" /> Replies ({t.comments?.length || 0})
                </Button>
                {t.status !== 'RESOLVED' && t.status !== 'ESCALATED' && (
                  <Button size="sm" variant="outline" onClick={() => escalateMutation.mutate(t.id)}>
                    <AlertTriangle className="h-3.5 w-3.5" /> Escalate
                  </Button>
                )}
                {t.status !== 'RESOLVED' && (
                  <Button size="sm" variant="outline" onClick={() => resolveMutation.mutate(t.id)}>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Resolve
                  </Button>
                )}
              </div>
            </div>
          ))}
          {filteredTickets.length === 0 && (
            <p className="p-6 text-center text-xs text-muted-foreground">No support tickets match this filter.</p>
          )}
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filteredKb.map((a) => (
            <Card key={a.id} className="p-4 space-y-1.5">
              <Badge>{a.category}</Badge>
              <h3 className="text-sm font-semibold">{a.title}</h3>
              <p className="text-xs text-muted-foreground whitespace-pre-wrap">{a.content}</p>
            </Card>
          ))}
          {filteredKb.length === 0 && (
            <p className="text-xs text-muted-foreground col-span-full">No matching knowledge base articles found.</p>
          )}
        </div>
      )}

      <Modal open={ticketOpen} onClose={() => setTicketOpen(false)} title="Create Support Ticket">
        <div className="space-y-3">
          <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Ticket Subject *" />
          {customers && customers.length > 0 && (
            <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              <option value="">General / Unlinked Customer</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Select value={priorityLevel} onChange={(e) => setPriorityLevel(e.target.value)}>
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH">HIGH</option>
              <option value="CRITICAL">CRITICAL</option>
            </Select>
            <Input value={categoryName} onChange={(e) => setCategoryName(e.target.value)} placeholder="Category (e.g. Billing)" />
          </div>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe issue..." />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setTicketOpen(false)}>Cancel</Button>
            <Button onClick={() => createTicket.mutate()} disabled={!subject || !description || createTicket.isPending}>
              {createTicket.isPending ? 'Submitting...' : 'Submit Ticket'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={kbOpen} onClose={() => setKbOpen(false)} title="Publish Knowledge Base Article">
        <div className="space-y-3">
          <Input value={kbTitle} onChange={(e) => setKbTitle(e.target.value)} placeholder="Article Title *" />
          <Input value={kbCategory} onChange={(e) => setKbCategory(e.target.value)} placeholder="Category (e.g. Security, Billing)" />
          <Textarea value={kbContent} onChange={(e) => setKbContent(e.target.value)} placeholder="Step-by-step resolution guide..." />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setKbOpen(false)}>Cancel</Button>
            <Button onClick={() => createKbMutation.mutate()} disabled={!kbTitle || !kbContent || createKbMutation.isPending}>
              Publish
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(activeTicket)}
        onClose={() => setSelectedTicketId(null)}
        title={activeTicket ? `${activeTicket.ticketNumber} Â· ${activeTicket.subject}` : 'Ticket Details'}
      >
        {activeTicket && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge variant={activeTicket.priorityLevel === 'CRITICAL' || activeTicket.priorityLevel === 'HIGH' ? 'danger' : 'info'}>
                {activeTicket.priorityLevel}
              </Badge>
              <Badge variant={activeTicket.status === 'ESCALATED' ? 'danger' : activeTicket.status === 'RESOLVED' ? 'success' : 'warning'}>
                {activeTicket.status}
              </Badge>
              <span className="text-muted-foreground">
                {activeTicket.customer?.name || 'General'} Â· SLA Due {formatDate(activeTicket.slaDueAt)}
              </span>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs whitespace-pre-wrap">
              {activeTicket.description}
            </div>
            <div className="space-y-2 max-h-56 overflow-y-auto">
              <p className="text-xs font-semibold">Activity & Comments</p>
              {(activeTicket.comments || []).length === 0 ? (
                <p className="text-xs text-muted-foreground">No replies logged yet.</p>
              ) : (
                (activeTicket.comments || []).map((c) => (
                  <div key={c.id} className="rounded-lg border border-border p-2.5 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <Badge variant={c.isInternal ? 'warning' : 'info'}>
                        {c.isInternal ? 'Internal Note' : 'Customer Reply'}
                      </Badge>
                      <span className="text-[11px] text-muted-foreground">{formatDate(c.createdAt)}</span>
                    </div>
                    <p className="whitespace-pre-wrap">{c.body}</p>
                  </div>
                ))
              )}
            </div>
            <div className="space-y-2 border-t border-border pt-3">
              <Textarea
                rows={3}
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder="Write a customer reply or internal investigation note..."
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={isInternal} onChange={(e) => setIsInternal(e.target.checked)} />
                  Mark as Internal Note (hidden from Customer Portal)
                </label>
                <div className="flex gap-2">
                  {activeTicket.status !== 'RESOLVED' && (
                    <Button size="sm" variant="outline" onClick={() => resolveMutation.mutate(activeTicket.id)}>
                      Resolve Ticket
                    </Button>
                  )}
                  <Button
                    size="sm"
                    disabled={!commentBody.trim() || commentMutation.isPending}
                    onClick={() => commentMutation.mutate({ id: activeTicket.id, body: commentBody.trim(), internal: isInternal })}
                  >
                    Post Reply
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

