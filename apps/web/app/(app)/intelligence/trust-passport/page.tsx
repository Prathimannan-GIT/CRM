'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Plus, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, Input, Modal, PageHeader, Select } from '@/components/ui/primitives';
import { formatDate } from '@/lib/utils';

export default function TrustPassportPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [consentOpen, setConsentOpen] = useState(false);
  const [dsrOpen, setDsrOpen] = useState(false);
  const [customerId, setCustomerId] = useState('');
  const [purpose, setPurpose] = useState('MARKETING_EMAIL');
  const [granted, setGranted] = useState(true);
  const [source, setSource] = useState('Customer Portal Preference');
  const [requestType, setRequestType] = useState<'ACCESS' | 'CORRECTION' | 'EXPORT' | 'DELETION'>('EXPORT');

  const { data: consents } = useQuery({
    queryKey: ['privacy-consents', activeOrgId],
    queryFn: () =>
      apiRequest<Array<{ id: string; purpose: string; granted: boolean; source: string; jurisdiction: string; recordedAt: string; customer: { name: string } }>>('/privacy/consents'),
    enabled: Boolean(activeOrgId),
  });

  const { data: dsrs } = useQuery({
    queryKey: ['privacy-dsrs', activeOrgId],
    queryFn: () =>
      apiRequest<Array<{ id: string; requestType: string; status: string; resolutionNote?: string; requestedAt: string; customer: { name: string } }>>('/privacy/data-requests'),
    enabled: Boolean(activeOrgId),
  });

  const { data: customers } = useQuery({
    queryKey: ['customers-trust', activeOrgId],
    queryFn: () => apiRequest<Array<{ id: string; name: string }>>('/customers?limit=100'),
    enabled: Boolean(activeOrgId),
  });

  const addConsent = useMutation({
    mutationFn: () =>
      apiRequest('/privacy/consents', {
        method: 'POST',
        body: JSON.stringify({ customerId, purpose, granted, source }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['privacy-consents'] });
      toast.success('Consent audit entry recorded');
      setConsentOpen(false);
    },
  });

  const addDsr = useMutation({
    mutationFn: () =>
      apiRequest('/privacy/data-requests', {
        method: 'POST',
        body: JSON.stringify({ customerId, requestType }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['privacy-dsrs'] });
      toast.success('Data Subject Request created');
      setDsrOpen(false);
    },
  });

  const processDsr = useMutation({
    mutationFn: (id: string) => apiRequest(`/privacy/data-requests/${id}/process`, { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['privacy-dsrs'] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      toast.success('Privacy request executed & audited');
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Zara Customer Trust Passport"
        subtitle="Consent ledger, privacy preferences, and GDPR/CCPA data-subject access, export, and erasure workflows."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setConsentOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Record Consent
            </Button>
            <Button size="sm" onClick={() => setDsrOpen(true)}>
              <ShieldCheck className="h-3.5 w-3.5" /> New Privacy Request
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-semibold">Consent Audit Ledger</h2>
          {(consents || []).map((c) => (
            <div key={c.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-xs">
              <div>
                <p className="font-semibold">{c.customer.name} · {c.purpose}</p>
                <p className="text-muted-foreground">Source: {c.source} · {c.jurisdiction} · {formatDate(c.recordedAt)}</p>
              </div>
              <Badge variant={c.granted ? 'success' : 'danger'}>{c.granted ? 'GRANTED' : 'REVOKED'}</Badge>
            </div>
          ))}
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-semibold">Data Subject Requests</h2>
          {(dsrs || []).map((r) => (
            <div key={r.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-xs gap-3">
              <div>
                <p className="font-semibold">{r.requestType} · {r.customer.name}</p>
                <p className="text-muted-foreground">{r.resolutionNote || `Requested ${formatDate(r.requestedAt)}`}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge variant={r.status === 'COMPLETED' ? 'success' : 'warning'}>{r.status}</Badge>
                {r.status === 'PENDING' && (
                  <Button size="sm" variant="outline" onClick={() => processDsr.mutate(r.id)}>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Process
                  </Button>
                )}
              </div>
            </div>
          ))}
        </Card>
      </div>

      <Modal open={consentOpen} onClose={() => setConsentOpen(false)} title="Record Customer Consent">
        <div className="space-y-3">
          <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
            <option value="">Select customer...</option>
            {(customers || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Select value={purpose} onChange={(e) => setPurpose(e.target.value)}>
            <option value="MARKETING_EMAIL">Marketing Email</option>
            <option value="MARKETING_SMS">Marketing SMS</option>
            <option value="WHATSAPP_UPDATES">WhatsApp Updates</option>
            <option value="PRODUCT_ANALYTICS">Product Analytics</option>
            <option value="DATA_PROCESSING">Data Processing</option>
          </Select>
          <Input value={source} onChange={(e) => setSource(e.target.value)} placeholder="Consent Source" />
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={granted} onChange={(e) => setGranted(e.target.checked)} />
            Consent Granted
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConsentOpen(false)}>Cancel</Button>
            <Button onClick={() => addConsent.mutate()} disabled={!customerId}>Save Consent</Button>
          </div>
        </div>
      </Modal>

      <Modal open={dsrOpen} onClose={() => setDsrOpen(false)} title="Create Data Subject Privacy Request">
        <div className="space-y-3">
          <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
            <option value="">Select customer...</option>
            {(customers || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Select value={requestType} onChange={(e) => setRequestType(e.target.value as typeof requestType)}>
            <option value="EXPORT">Data Export (JSON Package)</option>
            <option value="ACCESS">Data Access Request</option>
            <option value="CORRECTION">Data Correction</option>
            <option value="DELETION">Data Deletion / Anonymization</option>
          </Select>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDsrOpen(false)}>Cancel</Button>
            <Button onClick={() => addDsr.mutate()} disabled={!customerId}>Log Request</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

