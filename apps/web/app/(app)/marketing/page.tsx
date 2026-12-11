'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Send } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, Input, Modal, PageHeader, Select, Textarea } from '@/components/ui/primitives';
import { formatCurrency } from '@/lib/utils';

export default function MarketingPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [channel, setChannel] = useState('EMAIL');
  const [budget, setBudget] = useState('2500');
  const [subject, setSubject] = useState('');
  const [formName, setFormName] = useState('');

  const { data: campaigns } = useQuery({
    queryKey: ['campaigns', activeOrgId],
    queryFn: () => apiRequest<Array<{ id: string; name: string; channel: string; status: string; budget: string; attributedRev: string }>>('/marketing/campaigns'),
    enabled: Boolean(activeOrgId),
  });

  const { data: forms } = useQuery({
    queryKey: ['marketing-forms', activeOrgId],
    queryFn: () => apiRequest<Array<{ id: string; name: string; slug: string; submissions: number }>>('/marketing/forms'),
    enabled: Boolean(activeOrgId),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest('/marketing/campaigns', {
        method: 'POST',
        body: JSON.stringify({ name, channel, budget: Number(budget), subject }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      toast.success('Campaign created');
      setName('');
      setModalOpen(false);
    },
  });

  const createFormMutation = useMutation({
    mutationFn: () => apiRequest('/marketing/forms', { method: 'POST', body: JSON.stringify({ name: formName }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-forms'] });
      toast.success('Lead capture form created');
      setFormName('');
      setFormModalOpen(false);
    },
  });

  const launchMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/marketing/campaigns/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status: 'ACTIVE' }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      toast.success('Campaign activated');
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Marketing & Lead Generation"
        subtitle="Manage multi-channel campaigns, lead capture forms, landing pages, and attribution."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setFormModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New Capture Form
            </Button>
            <Button size="sm" onClick={() => setModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New Campaign
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-semibold">Campaigns</h2>
          {(campaigns || []).map((c) => (
            <div key={c.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-xs">
              <div>
                <p className="font-semibold">{c.name}</p>
                <p className="text-muted-foreground">{c.channel} · Budget {formatCurrency(c.budget)}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={c.status === 'ACTIVE' ? 'success' : 'neutral'}>{c.status}</Badge>
                {c.status !== 'ACTIVE' && (
                  <Button size="sm" variant="outline" onClick={() => launchMutation.mutate(c.id)}>
                    <Send className="h-3 w-3" /> Launch
                  </Button>
                )}
              </div>
            </div>
          ))}
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-semibold">Lead Capture Forms</h2>
          {(forms || []).map((f) => (
            <div key={f.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-xs">
              <div>
                <p className="font-semibold">{f.name}</p>
                <p className="text-muted-foreground font-mono">/api/v1/public/forms/{f.slug}/submit</p>
              </div>
              <Badge variant="violet">{f.submissions} submissions</Badge>
            </div>
          ))}
        </Card>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Campaign">
        <div className="space-y-3">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Campaign Name *" />
          <Select value={channel} onChange={(e) => setChannel(e.target.value)}>
            <option value="EMAIL">Email Campaign</option>
            <option value="SMS">SMS Campaign</option>
            <option value="REFERRAL">Referral Program</option>
            <option value="LOYALTY">Loyalty Campaign</option>
          </Select>
          <Input type="number" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="Budget" />
          <Textarea value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Campaign subject / message..." />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={() => createMutation.mutate()} disabled={!name}>Save Campaign</Button>
          </div>
        </div>
      </Modal>

      <Modal open={formModalOpen} onClose={() => setFormModalOpen(false)} title="Create Public Lead Capture Form">
        <div className="space-y-3">
          <Input value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="Form Name (e.g. Demo Request)" />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setFormModalOpen(false)}>Cancel</Button>
            <Button onClick={() => createFormMutation.mutate()} disabled={!formName}>Create Form</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

