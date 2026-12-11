'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, Input, Modal, PageHeader, Select, StatCard } from '@/components/ui/primitives';
import { formatDate } from '@/lib/utils';

export default function PromisesPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [type, setType] = useState('DELIVERY');
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 3 * 86400_000).toISOString().slice(0, 10));

  const { data } = useQuery({
    queryKey: ['commitments', activeOrgId],
    queryFn: () =>
      apiRequest<{
        items: Array<{ id: string; title: string; type: string; priority: string; status: string; dueDate: string; customer: { name: string }; responsibleUser?: { fullName: string } }>;
        metrics: { total: number; completed: number; overdue: number; active: number; fulfilmentRate: number };
      }>('/commitments'),
    enabled: Boolean(activeOrgId),
  });

  const { data: customers } = useQuery({
    queryKey: ['customers-prom', activeOrgId],
    queryFn: () => apiRequest<Array<{ id: string; name: string }>>('/customers?limit=100'),
    enabled: Boolean(activeOrgId),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest('/commitments', {
        method: 'POST',
        body: JSON.stringify({ title, customerId, type, dueDate }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['commitments'] });
      toast.success('Customer promise logged');
      setTitle('');
      setModalOpen(false);
    },
  });

  const completeMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/commitments/${id}/complete`, { method: 'POST', body: JSON.stringify({ completionEvidence: 'Verified fulfilled' }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['commitments'] });
      toast.success('Commitment fulfilled!');
    },
  });

  const escalateMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/commitments/${id}/escalate`, { method: 'POST', body: JSON.stringify({ notes: 'Escalated to management' }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['commitments'] });
      toast.warning('Commitment escalated');
    },
  });

  const m = data?.metrics;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Zara Promise Tracker"
        subtitle="Capture, track, and guarantee every delivery, callback, proposal, and payment promise made to customers."
        actions={
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Log Customer Promise
          </Button>
        }
      />

      {m && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Fulfilment Rate" value={`${m.fulfilmentRate}%`} tone="success" />
          <StatCard label="Active Promises" value={m.active} />
          <StatCard label="Overdue / Escalated" value={m.overdue} tone={m.overdue > 0 ? 'danger' : 'default'} />
          <StatCard label="Completed Total" value={m.completed} />
        </div>
      )}

      <Card className="divide-y divide-border">
        {(data?.items || []).map((c) => (
          <div key={c.id} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
            <div>
              <p className="text-sm font-semibold">{c.title}</p>
              <p className="text-muted-foreground">
                {c.customer.name} · {c.type} · Owner: {c.responsibleUser?.fullName || 'Unassigned'} · Due {formatDate(c.dueDate)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={c.status === 'COMPLETED' ? 'success' : c.status === 'OVERDUE' || c.status === 'ESCALATED' ? 'danger' : 'violet'}>
                {c.status}
              </Badge>
              {c.status !== 'COMPLETED' && (
                <>
                  <Button size="sm" variant="outline" onClick={() => completeMutation.mutate(c.id)}>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Fulfil
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => escalateMutation.mutate(c.id)}>
                    <AlertTriangle className="h-3.5 w-3.5" /> Escalate
                  </Button>
                </>
              )}
            </div>
          </div>
        ))}
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Log Customer Commitment">
        <div className="space-y-3">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Promise title (e.g. Deliver updated proposal) *" />
          <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
            <option value="">Select customer...</option>
            {(customers || []).map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
          <div className="grid grid-cols-2 gap-2">
            <Select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="DELIVERY">Delivery</option>
              <option value="PAYMENT">Payment</option>
              <option value="CALLBACK">Callback</option>
              <option value="PROPOSAL">Proposal Delivery</option>
              <option value="ISSUE_RESOLUTION">Issue Resolution</option>
              <option value="REFUND">Refund</option>
              <option value="PROJECT_COMPLETION">Project Completion</option>
            </Select>
            <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={() => createMutation.mutate()} disabled={!title || !customerId}>Save Promise</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

