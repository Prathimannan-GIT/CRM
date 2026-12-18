'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Globe, Pause, Play, Plus, Send } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest, ApiError } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, Input, Modal, PageHeader, Select, Textarea } from '@/components/ui/primitives';
import { formatCurrency } from '@/lib/utils';

type MarketingTab = 'CAMPAIGNS' | 'FORMS' | 'PAGES' | 'LOYALTY';

export default function MarketingPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<MarketingTab>('CAMPAIGNS');

  // Campaign modal
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [channel, setChannel] = useState('EMAIL');
  const [budget, setBudget] = useState('2500');
  const [subject, setSubject] = useState('');
  const [content, setContent] = useState('Hello {{name}},\n\nDiscover what Zyra CRM can automate for your team this quarter.');

  // Form modal & live form tester
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [formName, setFormName] = useState('');
  const [testFormSlug, setTestFormSlug] = useState<string | null>(null);
  const [leadFirst, setLeadFirst] = useState('');
  const [leadLast, setLeadLast] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadCompany, setLeadCompany] = useState('');

  // Landing Page & Referral modals
  const [lpOpen, setLpOpen] = useState(false);
  const [lpTitle, setLpTitle] = useState('');
  const [refOpen, setRefOpen] = useState(false);
  const [refName, setRefName] = useState('');
  const [refRewardVal, setRefRewardVal] = useState('100');

  const { data: campaigns } = useQuery({
    queryKey: ['campaigns', activeOrgId],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          name: string;
          channel: string;
          status: string;
          budget: string;
          attributedRev: string;
          subject?: string;
          _count?: { events: number };
        }>
      >('/marketing/campaigns'),
    enabled: Boolean(activeOrgId),
  });

  const { data: forms } = useQuery({
    queryKey: ['marketing-forms', activeOrgId],
    queryFn: () => apiRequest<Array<{ id: string; name: string; slug: string; submissions: number }>>('/marketing/forms'),
    enabled: Boolean(activeOrgId),
  });

  const { data: landingPages } = useQuery({
    queryKey: ['marketing-pages', activeOrgId],
    queryFn: () => apiRequest<Array<{ id: string; title: string; slug: string; isPublished: boolean }>>('/marketing/landing-pages'),
    enabled: Boolean(activeOrgId) && tab === 'PAGES',
  });

  const { data: loyaltyData } = useQuery({
    queryKey: ['marketing-loyalty', activeOrgId],
    queryFn: () =>
      apiRequest<{
        referrals: Array<{ id: string; name: string; rewardType: string; rewardValue: string }>;
        loyalty: Array<{ id: string; pointsBalance: number; tier: string; customer: { name: string } }>;
      }>('/marketing/loyalty'),
    enabled: Boolean(activeOrgId) && tab === 'LOYALTY',
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest('/marketing/campaigns', {
        method: 'POST',
        body: JSON.stringify({ name, channel, budget: Number(budget), subject, content }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      toast.success('Campaign created');
      setName('');
      setSubject('');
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

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiRequest<{
        emailDelivery?: { attempted: number; sent: number; awaitingSmtp: number; failed: number; skippedOptOut: number };
      }>(`/marketing/campaigns/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    onSuccess: (res, vars) => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      const d = res?.emailDelivery;
      if (vars.status === 'ACTIVE' && d && d.attempted > 0) {
        if (d.sent > 0) {
          toast.success(`Campaign launched! Sent ${d.sent}/${d.attempted} emails (skipped ${d.skippedOptOut} opt-outs).`);
        } else {
          toast.info(`Campaign active. ${d.awaitingSmtp} emails awaiting SMTP setup in Integrations.`);
        }
      } else {
        toast.success(`Campaign marked ${vars.status}`);
      }
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Campaign update failed'),
  });

  const testFormSubmitMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/public/forms/${testFormSlug}/submit`, {
        method: 'POST',
        skipOrgHeader: true,
        body: JSON.stringify({ firstName: leadFirst, lastName: leadLast, email: leadEmail, companyName: leadCompany }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-forms'] });
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast.success('Public form submitted! A new Lead was created in Lead Management.');
      setLeadFirst('');
      setLeadLast('');
      setLeadEmail('');
      setLeadCompany('');
      setTestFormSlug(null);
    },
  });

  const createLpMutation = useMutation({
    mutationFn: () => apiRequest('/marketing/landing-pages', { method: 'POST', body: JSON.stringify({ title: lpTitle }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-pages'] });
      toast.success('Landing page created');
      setLpTitle('');
      setLpOpen(false);
    },
  });

  const createRefMutation = useMutation({
    mutationFn: () =>
      apiRequest('/marketing/referrals', {
        method: 'POST',
        body: JSON.stringify({ name: refName, rewardType: 'CREDIT', rewardValue: Number(refRewardVal) }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-loyalty'] });
      toast.success('Referral program created');
      setRefName('');
      setRefOpen(false);
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Marketing & Lead Generation"
        subtitle="Launch multi-channel email campaigns, test live public capture forms, build landing pages, and manage loyalty."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setFormModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New Form
            </Button>
            <Button size="sm" onClick={() => setModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New Campaign
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap gap-2 border-b border-border pb-2">
        {[
          { id: 'CAMPAIGNS' as const, label: 'Campaigns' },
          { id: 'FORMS' as const, label: 'Lead Capture Forms' },
          { id: 'PAGES' as const, label: 'Landing Pages' },
          { id: 'LOYALTY' as const, label: 'Referrals & Loyalty' },
        ].map((t) => (
          <Button key={t.id} variant={tab === t.id ? 'primary' : 'ghost'} size="sm" onClick={() => setTab(t.id)}>
            {t.label}
          </Button>
        ))}
      </div>

      {tab === 'CAMPAIGNS' && (
        <div className="grid gap-4 sm:grid-cols-2">
          {(campaigns || []).length === 0 ? (
            <Card className="p-8 col-span-full text-center text-xs text-muted-foreground">No marketing campaigns yet.</Card>
          ) : (
            (campaigns || []).map((c) => (
              <Card key={c.id} className="p-4 flex flex-col justify-between gap-3 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">{c.name}</p>
                    <p className="text-muted-foreground">
                      {c.channel} Â· Budget {formatCurrency(c.budget)} Â· {c._count?.events || 0} events
                    </p>
                    {c.subject && <p className="mt-1 text-muted-foreground">Subject: {c.subject}</p>}
                  </div>
                  <Badge variant={c.status === 'ACTIVE' ? 'success' : c.status === 'COMPLETED' ? 'primary' : 'neutral'}>
                    {c.status}
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-2">
                  {c.status !== 'ACTIVE' && (
                    <Button size="sm" variant="outline" onClick={() => statusMutation.mutate({ id: c.id, status: 'ACTIVE' })}>
                      <Send className="h-3 w-3" /> Launch & Dispatch
                    </Button>
                  )}
                  {c.status === 'ACTIVE' && (
                    <Button size="sm" variant="outline" onClick={() => statusMutation.mutate({ id: c.id, status: 'PAUSED' })}>
                      <Pause className="h-3 w-3" /> Pause
                    </Button>
                  )}
                  {c.status !== 'COMPLETED' && (
                    <Button size="sm" variant="ghost" onClick={() => statusMutation.mutate({ id: c.id, status: 'COMPLETED' })}>
                      <CheckCircle2 className="h-3 w-3" /> Complete
                    </Button>
                  )}
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'FORMS' && (
        <div className="grid gap-4 sm:grid-cols-2">
          {(forms || []).map((f) => (
            <Card key={f.id} className="p-4 flex items-center justify-between gap-3 text-xs">
              <div className="min-w-0">
                <p className="text-sm font-semibold">{f.name}</p>
                <p className="text-muted-foreground font-mono truncate">/api/v1/public/forms/{f.slug}/submit</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge variant="violet">{f.submissions} leads</Badge>
                <Button size="sm" variant="outline" onClick={() => setTestFormSlug(f.slug)}>
                  <Play className="h-3 w-3" /> Test Form
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'PAGES' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => setLpOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New Landing Page
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {(landingPages || []).length === 0 ? (
              <Card className="p-8 col-span-full text-center text-xs text-muted-foreground">No landing pages created yet.</Card>
            ) : (
              (landingPages || []).map((p) => (
                <Card key={p.id} className="p-4 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5">
                    <Globe className="h-4 w-4 text-[#FF6B00]" />
                    <div>
                      <p className="font-semibold">{p.title}</p>
                      <p className="font-mono text-muted-foreground">/lp/{p.slug}</p>
                    </div>
                  </div>
                  <Badge variant={p.isPublished ? 'success' : 'neutral'}>{p.isPublished ? 'PUBLISHED' : 'DRAFT'}</Badge>
                </Card>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'LOYALTY' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => setRefOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New Referral Program
            </Button>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5 space-y-3">
              <h2 className="text-sm font-semibold">Referral Programs</h2>
              {(loyaltyData?.referrals || []).length === 0 ? (
                <p className="text-xs text-muted-foreground">No referral programs configured yet.</p>
              ) : (
                (loyaltyData?.referrals || []).map((r) => (
                  <div key={r.id} className="flex justify-between rounded-lg border border-border p-3 text-xs">
                    <span className="font-semibold">{r.name}</span>
                    <Badge variant="success">{r.rewardType} {r.rewardValue}</Badge>
                  </div>
                ))
              )}
            </Card>
            <Card className="p-5 space-y-3">
              <h2 className="text-sm font-semibold">Customer Loyalty Accounts</h2>
              {(loyaltyData?.loyalty || []).length === 0 ? (
                <p className="text-xs text-muted-foreground">No loyalty accounts enrolled yet.</p>
              ) : (
                (loyaltyData?.loyalty || []).map((l) => (
                  <div key={l.id} className="flex justify-between rounded-lg border border-border p-3 text-xs">
                    <span className="font-semibold">{l.customer.name}</span>
                    <Badge variant="violet">{l.tier} Â· {l.pointsBalance} pts</Badge>
                  </div>
                ))
              )}
            </Card>
          </div>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Campaign">
        <div className="space-y-3">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Campaign Name *" />
          <div className="grid grid-cols-2 gap-2">
            <Select value={channel} onChange={(e) => setChannel(e.target.value)}>
              <option value="EMAIL">Email Campaign</option>
              <option value="SMS">SMS Campaign</option>
              <option value="REFERRAL">Referral Program</option>
              <option value="LOYALTY">Loyalty Campaign</option>
            </Select>
            <Input type="number" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="Budget" />
          </div>
          <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Email Subject Line *" />
          <Textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Email / campaign body..." rows={4} />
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

      <Modal
        open={Boolean(testFormSlug)}
        onClose={() => setTestFormSlug(null)}
        title="Test Public Lead Capture Submission"
        description="Simulates a visitor submitting this public web form right into Lead Management."
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Input value={leadFirst} onChange={(e) => setLeadFirst(e.target.value)} placeholder="First Name *" />
            <Input value={leadLast} onChange={(e) => setLeadLast(e.target.value)} placeholder="Last Name" />
          </div>
          <Input type="email" value={leadEmail} onChange={(e) => setLeadEmail(e.target.value)} placeholder="Work Email *" />
          <Input value={leadCompany} onChange={(e) => setLeadCompany(e.target.value)} placeholder="Company Name" />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setTestFormSlug(null)}>Cancel</Button>
            <Button onClick={() => testFormSubmitMutation.mutate()} disabled={!leadFirst || !leadEmail}>Submit Enquiry</Button>
          </div>
        </div>
      </Modal>

      <Modal open={lpOpen} onClose={() => setLpOpen(false)} title="Create Landing Page">
        <div className="space-y-3">
          <Input value={lpTitle} onChange={(e) => setLpTitle(e.target.value)} placeholder="Page Title *" />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setLpOpen(false)}>Cancel</Button>
            <Button onClick={() => createLpMutation.mutate()} disabled={!lpTitle}>Save Page</Button>
          </div>
        </div>
      </Modal>

      <Modal open={refOpen} onClose={() => setRefOpen(false)} title="Create Referral Program">
        <div className="space-y-3">
          <Input value={refName} onChange={(e) => setRefName(e.target.value)} placeholder="Program Name (e.g. Partner $250 Bonus) *" />
          <Input type="number" value={refRewardVal} onChange={(e) => setRefRewardVal(e.target.value)} placeholder="Reward Value" />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRefOpen(false)}>Cancel</Button>
            <Button onClick={() => createRefMutation.mutate()} disabled={!refName}>Create</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
