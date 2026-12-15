'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ExternalLink, Key, Mail, Plus, Send, Trash2, Webhook } from 'lucide-react';
import { toast } from 'sonner';
import { API_BASE_URL, apiRequest, ApiError } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, Input, Modal, PageHeader, PasswordInput, Select } from '@/components/ui/primitives';
import { formatDate } from '@/lib/utils';

interface IntegrationItem {
  providerCode: string;
  name: string;
  category: string;
  status: string;
  configJson?: Record<string, unknown>;
}

export default function IntegrationsPage() {
  const { activeOrgId, user } = useAuthStore();
  const queryClient = useQueryClient();
  const [keyName, setKeyName] = useState('');
  const [createdRawKey, setCreatedRawKey] = useState<string | null>(null);
  const [whOpen, setWhOpen] = useState(false);
  const [whName, setWhName] = useState('');
  const [whUrl, setWhUrl] = useState('https://example.com/webhooks/zyra');

  // SMTP setup & test state
  const [smtpOpen, setSmtpOpen] = useState(false);
  const [smtpHost, setSmtpHost] = useState('smtp.gmail.com');
  const [smtpPort, setSmtpPort] = useState('587');
  const [smtpSecure, setSmtpSecure] = useState(false);
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpPass, setSmtpPass] = useState('');
  const [smtpFrom, setSmtpFrom] = useState('');
  const [testToEmail, setTestToEmail] = useState(user?.email || '');

  // Generic integration modal
  const [editingProvider, setEditingProvider] = useState<IntegrationItem | null>(null);
  const [providerMode, setProviderMode] = useState<'SANDBOX' | 'LIVE'>('SANDBOX');
  const [providerSecret, setProviderSecret] = useState('');

  const { data: integrations } = useQuery({
    queryKey: ['integrations', activeOrgId],
    queryFn: () => apiRequest<IntegrationItem[]>('/integrations'),
    enabled: Boolean(activeOrgId),
  });

  const { data: smtpStatus } = useQuery({
    queryKey: ['smtp-status', activeOrgId],
    queryFn: () =>
      apiRequest<{
        configured: boolean;
        source: string | null;
        status: string;
        host: string;
        port: number;
        secure: boolean;
        user: string;
        fromEmail: string;
        hasPassword: boolean;
      }>('/integrations/smtp/status'),
    enabled: Boolean(activeOrgId),
  });

  const { data: mailLogs } = useQuery({
    queryKey: ['mail-logs', activeOrgId],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          to: string;
          subject: string;
          source: string;
          status: string;
          error?: string;
          messageId?: string;
          createdAt: string;
        }>
      >('/integrations/mail-logs'),
    enabled: Boolean(activeOrgId),
  });

  const { data: apiKeys } = useQuery({
    queryKey: ['api-keys', activeOrgId],
    queryFn: () =>
      apiRequest<Array<{ id: string; name: string; keyPrefix: string; createdAt: string }>>('/integrations/api-keys'),
    enabled: Boolean(activeOrgId),
  });

  const { data: webhooks } = useQuery({
    queryKey: ['webhooks', activeOrgId],
    queryFn: () =>
      apiRequest<
        Array<{ id: string; name: string; targetUrl: string; deliveries: Array<{ id: string; responseSnippet?: string }> }>
      >('/integrations/webhooks'),
    enabled: Boolean(activeOrgId),
  });

  const saveSmtpMutation = useMutation({
    mutationFn: () =>
      apiRequest('/integrations/SMTP/configure', {
        method: 'POST',
        body: JSON.stringify({
          mode: 'LIVE',
          config: {
            host: smtpHost,
            port: Number(smtpPort || 587),
            secure: smtpSecure,
            user: smtpUser,
            fromEmail: smtpFrom || smtpUser,
          },
          secrets: smtpPass.trim() ? { pass: smtpPass.trim() } : undefined,
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['smtp-status'] });
      queryClient.invalidateQueries({ queryKey: ['integrations'] });
      setSmtpPass('');
      toast.success('Organization SMTP Mail settings saved & encrypted');
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to save SMTP config'),
  });

  const testSmtpMutation = useMutation({
    mutationFn: () =>
      apiRequest<{ status: string; providerId?: string; error?: string }>('/integrations/smtp/test', {
        method: 'POST',
        body: JSON.stringify({
          toEmail: testToEmail,
          host: smtpHost,
          port: Number(smtpPort || 587),
          secure: smtpSecure,
          user: smtpUser,
          pass: smtpPass.trim() || undefined,
          fromEmail: smtpFrom || smtpUser,
        }),
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['mail-logs'] });
      if (res.status === 'SENT') {
        toast.success(`Live email sent! Message ID: ${res.providerId || 'OK'}`);
      } else {
        toast.error(res.error || 'SMTP test did not succeed');
      }
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'SMTP test failed'),
  });

  const configureProviderMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/integrations/${editingProvider!.providerCode}/configure`, {
        method: 'POST',
        body: JSON.stringify({
          mode: providerMode,
          config: { configuredViaUi: true },
          secrets: providerSecret.trim() ? { apiKey: providerSecret.trim() } : undefined,
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['integrations'] });
      toast.success(`${editingProvider?.name} configured (${providerMode})`);
      setProviderSecret('');
      setEditingProvider(null);
    },
  });

  const createKeyMutation = useMutation({
    mutationFn: () =>
      apiRequest<{ plainTextKeyOnce: string }>('/integrations/api-keys', {
        method: 'POST',
        body: JSON.stringify({ name: keyName }),
      }),
    onSuccess: (res) => {
      setCreatedRawKey(res.plainTextKeyOnce);
      setKeyName('');
      queryClient.invalidateQueries({ queryKey: ['api-keys'] });
      toast.success('API Key created');
    },
  });

  const revokeKeyMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/integrations/api-keys/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['api-keys'] });
      toast.success('API Key revoked');
    },
  });

  const createWhMutation = useMutation({
    mutationFn: () =>
      apiRequest('/integrations/webhooks', {
        method: 'POST',
        body: JSON.stringify({ name: whName, targetUrl: whUrl, events: ['lead.created', 'invoice.paid'] }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['webhooks'] });
      toast.success('Webhook endpoint registered');
      setWhOpen(false);
    },
  });

  const testWhMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/integrations/webhooks/${id}/test`, { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['webhooks'] });
      toast.success('Signed webhook test logged');
    },
  });

  const openSmtpModal = () => {
    if (smtpStatus) {
      setSmtpHost(smtpStatus.host || 'smtp.gmail.com');
      setSmtpPort(String(smtpStatus.port || 587));
      setSmtpSecure(Boolean(smtpStatus.secure));
      setSmtpUser(smtpStatus.user || '');
      setSmtpFrom(smtpStatus.fromEmail || smtpStatus.user || '');
    }
    setSmtpOpen(true);
  };

  const swaggerUrl = `${API_BASE_URL.replace(/\/api\/v1$/, '')}/api/docs`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Integrations, Mail Relay & Developer Platform"
        subtitle="Configure live SMTP email delivery, external provider credentials, REST API keys, and HMAC-SHA256 webhooks."
        actions={
          <>
            <Button size="sm" onClick={openSmtpModal}>
              <Mail className="h-3.5 w-3.5" /> Configure Live Mail (SMTP)
            </Button>
            <a href={swaggerUrl} target="_blank" rel="noreferrer">
              <Button variant="outline" size="sm">
                <ExternalLink className="h-3.5 w-3.5" /> Swagger Docs
              </Button>
            </a>
          </>
        }
      />

      {/* Live SMTP Status Banner */}
      <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs">
          <Mail className="h-5 w-5 text-[#B45309] dark:text-[#F59E0B]" />
          <div>
            <p className="font-semibold">
              Email Relay Status:{' '}
              {smtpStatus?.configured ? (
                <span className="text-emerald-600 dark:text-emerald-400">
                  Ready ({smtpStatus.host}:{smtpStatus.port} via {smtpStatus.source})
                </span>
              ) : (
                <span className="text-amber-600">Awaiting SMTP Credentials</span>
              )}
            </p>
            <p className="text-muted-foreground">
              Connect Gmail App Password, Brevo, Resend, or Outlook SMTP so CRM emails, campaigns, invoices, quotes & invitations deliver live.
            </p>
          </div>
        </div>
        <Button size="sm" variant="outline" onClick={openSmtpModal}>
          {smtpStatus?.configured ? 'Update / Test SMTP' : 'Setup SMTP Now'}
        </Button>
      </Card>

      {/* Integration Marketplace Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(integrations || []).map((intg) => (
          <Card key={intg.providerCode} className="p-4 flex flex-col justify-between gap-3 text-xs">
            <div>
              <div className="flex items-center justify-between">
                <Badge>{intg.category}</Badge>
                <Badge variant={intg.status.startsWith('CONNECTED') ? 'success' : 'warning'}>{intg.status}</Badge>
              </div>
              <p className="mt-2 text-sm font-semibold">{intg.name}</p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                if (intg.providerCode === 'SMTP') {
                  openSmtpModal();
                } else {
                  setEditingProvider(intg);
                }
              }}
            >
              {intg.providerCode === 'SMTP' ? 'Configure & Test Mail' : 'Configure Adapter'}
            </Button>
          </Card>
        ))}
      </div>

      {/* Email Delivery Outbox Logs */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold">Email Delivery Outbox & History</h2>
            <p className="text-xs text-muted-foreground">Live audit trail of CRM emails, campaigns, invoices, reports, and invitations.</p>
          </div>
          <Badge variant="violet">{mailLogs?.length || 0} recent</Badge>
        </div>
        <div className="overflow-x-auto max-h-64 border border-border rounded-lg">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/50 border-b border-border text-[11px] uppercase text-muted-foreground">
              <tr>
                <th className="p-2.5">Recipient</th>
                <th className="p-2.5">Subject</th>
                <th className="p-2.5">Source</th>
                <th className="p-2.5">Status</th>
                <th className="p-2.5">Detail</th>
                <th className="p-2.5">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(mailLogs || []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-muted-foreground">No email jobs dispatched yet.</td>
                </tr>
              ) : (
                (mailLogs || []).map((m) => (
                  <tr key={m.id}>
                    <td className="p-2.5 font-medium">{m.to}</td>
                    <td className="p-2.5 max-w-[200px] truncate">{m.subject}</td>
                    <td className="p-2.5 font-mono text-[11px]">{m.source}</td>
                    <td className="p-2.5">
                      <Badge variant={m.status === 'SENT' || m.status === 'COMPLETED' ? 'success' : m.status === 'FAILED' ? 'danger' : 'warning'}>
                        {m.status}
                      </Badge>
                    </td>
                    <td className="p-2.5 max-w-[220px] truncate text-muted-foreground">{m.error || m.messageId || 'OK'}</td>
                    <td className="p-2.5 whitespace-nowrap">{formatDate(m.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* API Keys & Webhooks */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Key className="h-4 w-4 text-[#B45309] dark:text-[#F59E0B]" />
            <h2 className="text-sm font-semibold">API Keys</h2>
          </div>
          <div className="flex gap-2">
            <Input value={keyName} onChange={(e) => setKeyName(e.target.value)} placeholder="Key label (e.g. ERP Sync)" />
            <Button size="sm" onClick={() => createKeyMutation.mutate()} disabled={!keyName}>Generate</Button>
          </div>
          {createdRawKey && (
            <div className="rounded-lg border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 p-3 text-xs">
              <p className="font-semibold">Copy API Key now (shown once):</p>
              <code className="block mt-1 break-all font-mono">{createdRawKey}</code>
            </div>
          )}
          <div className="space-y-2">
            {(apiKeys || []).map((k) => (
              <div key={k.id} className="flex items-center justify-between rounded-lg border border-border p-2.5 text-xs">
                <div>
                  <p className="font-medium">{k.name}</p>
                  <p className="font-mono text-muted-foreground">{k.keyPrefix}...</p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => revokeKeyMutation.mutate(k.id)}>
                  <Trash2 className="h-3.5 w-3.5 text-red-600" />
                </Button>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Webhook className="h-4 w-4 text-[#047857] dark:text-[#10B981]" />
              <h2 className="text-sm font-semibold">Outgoing Webhooks</h2>
            </div>
            <Button size="sm" variant="outline" onClick={() => setWhOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Add Endpoint
            </Button>
          </div>
          <div className="space-y-2">
            {(webhooks || []).map((w) => (
              <div key={w.id} className="rounded-lg border border-border p-3 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{w.name}</span>
                  <Button size="sm" variant="outline" onClick={() => testWhMutation.mutate(w.id)}>Test Signature</Button>
                </div>
                <p className="text-muted-foreground font-mono truncate">{w.targetUrl}</p>
                {w.deliveries?.[0]?.responseSnippet && (
                  <p className="text-[11px] text-emerald-600">{w.deliveries[0].responseSnippet}</p>
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* SMTP Configuration Modal */}
      <Modal
        open={smtpOpen}
        onClose={() => setSmtpOpen(false)}
        title="Configure Organization Email Relay (SMTP)"
        description="Use Gmail (smtp.gmail.com + App Password), Brevo, Resend, or company mail server."
      >
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="text-xs font-medium">SMTP Host *</label>
              <Input value={smtpHost} onChange={(e) => setSmtpHost(e.target.value)} placeholder="smtp.gmail.com" className="mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium">Port *</label>
              <Input type="number" value={smtpPort} onChange={(e) => setSmtpPort(e.target.value)} className="mt-1" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-medium">SMTP Username / Email *</label>
              <Input value={smtpUser} onChange={(e) => setSmtpUser(e.target.value)} placeholder="you@gmail.com" className="mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium">Password / App Password</label>
              <PasswordInput
                value={smtpPass}
                onChange={(e) => setSmtpPass(e.target.value)}
                placeholder={smtpStatus?.hasPassword ? 'Saved (leave blank to keep)' : '16-char app password'}
                className="mt-1"
              />
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex-1">
              <label className="text-xs font-medium">Sender From Email</label>
              <Input value={smtpFrom} onChange={(e) => setSmtpFrom(e.target.value)} placeholder="crm@company.com" className="mt-1" />
            </div>
            <label className="flex items-center gap-2 text-xs pt-5">
              <input type="checkbox" checked={smtpSecure} onChange={(e) => setSmtpSecure(e.target.checked)} />
              Use SSL (Port 465)
            </label>
          </div>
          <div className="rounded-lg border border-border p-3 space-y-2 bg-muted/30">
            <label className="text-xs font-medium">Send Live Test Email To</label>
            <div className="flex gap-2">
              <Input type="email" value={testToEmail} onChange={(e) => setTestToEmail(e.target.value)} placeholder="your.email@gmail.com" />
              <Button
                size="sm"
                variant="outline"
                onClick={() => testSmtpMutation.mutate()}
                disabled={!testToEmail || testSmtpMutation.isPending}
              >
                <Send className="h-3.5 w-3.5" /> Test Send
              </Button>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSmtpOpen(false)}>Close</Button>
            <Button onClick={() => saveSmtpMutation.mutate()} disabled={!smtpHost || saveSmtpMutation.isPending}>
              <CheckCircle2 className="h-3.5 w-3.5" /> Save SMTP Settings
            </Button>
          </div>
        </div>
      </Modal>

      {/* Generic Provider Modal */}
      <Modal
        open={Boolean(editingProvider)}
        onClose={() => setEditingProvider(null)}
        title={`Configure ${editingProvider?.name || ''}`}
      >
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium">Mode</label>
            <Select value={providerMode} onChange={(e) => setProviderMode(e.target.value as 'SANDBOX' | 'LIVE')} className="mt-1">
              <option value="SANDBOX">Sandbox Mode (Safe Testing)</option>
              <option value="LIVE">Live Production Mode</option>
            </Select>
          </div>
          <div>
            <label className="text-xs font-medium">API Key / Token (encrypted AES-256-GCM at rest)</label>
            <PasswordInput
              value={providerSecret}
              onChange={(e) => setProviderSecret(e.target.value)}
              placeholder="Paste key or leave blank for Sandbox"
              className="mt-1"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditingProvider(null)}>Cancel</Button>
            <Button onClick={() => configureProviderMutation.mutate()}>Save Configuration</Button>
          </div>
        </div>
      </Modal>

      <Modal open={whOpen} onClose={() => setWhOpen(false)} title="Register Webhook Endpoint">
        <div className="space-y-3">
          <Input value={whName} onChange={(e) => setWhName(e.target.value)} placeholder="Endpoint Name *" />
          <Input value={whUrl} onChange={(e) => setWhUrl(e.target.value)} placeholder="https://..." />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setWhOpen(false)}>Cancel</Button>
            <Button onClick={() => createWhMutation.mutate()} disabled={!whName || !whUrl}>Register</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
