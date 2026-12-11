'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, Input, Modal, PageHeader, Select, Textarea } from '@/components/ui/primitives';
import { formatDate } from '@/lib/utils';

export default function SupportPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'TICKETS' | 'KB'>('TICKETS');
  const [ticketOpen, setTicketOpen] = useState(false);
  const [kbOpen, setKbOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [priorityLevel, setPriorityLevel] = useState('MEDIUM');
  const [kbTitle, setKbTitle] = useState('');
  const [kbContent, setKbContent] = useState('');

  const { data: tickets } = useQuery({
    queryKey: ['tickets', activeOrgId],
    queryFn: () =>
      apiRequest<Array<{ id: string; ticketNumber: string; subject: string; status: string; priorityLevel: string; slaDueAt?: string; customer?: { name: string } }>>('/tickets'),
    enabled: Boolean(activeOrgId),
  });

  const { data: kb } = useQuery({
    queryKey: ['kb', activeOrgId],
    queryFn: () => apiRequest<Array<{ id: string; title: string; category: string; content: string }>>('/knowledge-base'),
    enabled: Boolean(activeOrgId) && tab === 'KB',
  });

  const createTicket = useMutation({
    mutationFn: () =>
      apiRequest('/tickets', { method: 'POST', body: JSON.stringify({ subject, description, priorityLevel }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      toast.success('Support ticket logged');
      setSubject('');
      setDescription('');
      setTicketOpen(false);
    },
  });

  const escalateMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/tickets/${id}/escalate`, { method: 'POST', body: JSON.stringify({ reason: 'SLA attention required' }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      toast.warning('Ticket escalated');
    },
  });

  const resolveMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/tickets/${id}/resolve`, { method: 'POST', body: JSON.stringify({ resolutionNote: 'Resolved via Helpdesk' }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      toast.success('Ticket resolved');
    },
  });

  const createKbMutation = useMutation({
    mutationFn: () =>
      apiRequest('/knowledge-base', { method: 'POST', body: JSON.stringify({ title: kbTitle, content: kbContent }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kb'] });
      toast.success('Knowledge base article published');
      setKbTitle('');
      setKbContent('');
      setKbOpen(false);
    },
  });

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

      <div className="flex gap-2">
        <Button variant={tab === 'TICKETS' ? 'primary' : 'outline'} size="sm" onClick={() => setTab('TICKETS')}>
          Support Tickets
        </Button>
        <Button variant={tab === 'KB' ? 'primary' : 'outline'} size="sm" onClick={() => setTab('KB')}>
          Knowledge Base
        </Button>
      </div>

      {tab === 'TICKETS' ? (
        <Card className="divide-y divide-border">
          {(tickets || []).map((t) => (
            <div key={t.id} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">
                  {t.ticketNumber} · {t.subject}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t.customer?.name || 'General'} · SLA Due {formatDate(t.slaDueAt)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={t.priorityLevel === 'CRITICAL' || t.priorityLevel === 'HIGH' ? 'danger' : 'info'}>
                  {t.priorityLevel}
                </Badge>
                <Badge variant={t.status === 'ESCALATED' ? 'danger' : t.status === 'RESOLVED' ? 'success' : 'warning'}>
                  {t.status}
                </Badge>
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
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {(kb || []).map((a) => (
            <Card key={a.id} className="p-4 space-y-1.5">
              <Badge>{a.category}</Badge>
              <h3 className="text-sm font-semibold">{a.title}</h3>
              <p className="text-xs text-muted-foreground">{a.content}</p>
            </Card>
          ))}
        </div>
      )}

      <Modal open={ticketOpen} onClose={() => setTicketOpen(false)} title="Create Support Ticket">
        <div className="space-y-3">
          <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Ticket Subject *" />
          <Select value={priorityLevel} onChange={(e) => setPriorityLevel(e.target.value)}>
            <option value="LOW">LOW</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="HIGH">HIGH</option>
            <option value="CRITICAL">CRITICAL</option>
          </Select>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe issue..." />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setTicketOpen(false)}>Cancel</Button>
            <Button onClick={() => createTicket.mutate()} disabled={!subject || !description}>Submit Ticket</Button>
          </div>
        </div>
      </Modal>

      <Modal open={kbOpen} onClose={() => setKbOpen(false)} title="Publish Knowledge Base Article">
        <div className="space-y-3">
          <Input value={kbTitle} onChange={(e) => setKbTitle(e.target.value)} placeholder="Article Title *" />
          <Textarea value={kbContent} onChange={(e) => setKbContent(e.target.value)} placeholder="Step-by-step resolution guide..." />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setKbOpen(false)}>Cancel</Button>
            <Button onClick={() => createKbMutation.mutate()} disabled={!kbTitle || !kbContent}>Publish</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

