'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Key, Plus, Trash2, Webhook } from 'lucide-react';
import { toast } from 'sonner';
import { API_BASE_URL, apiRequest } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, Input, Modal, PageHeader } from '@/components/ui/primitives';

export default function IntegrationsPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [keyName, setKeyName] = useState('');
  const [createdRawKey, setCreatedRawKey] = useState<string | null>(null);
  const [whOpen, setWhOpen] = useState(false);
  const [whName, setWhName] = useState('');
  const [whUrl, setWhUrl] = useState('https://example.com/webhooks/zara');

  const { data: integrations } = useQuery({
    queryKey: ['integrations', activeOrgId],
    queryFn: () =>
      apiRequest<Array<{ providerCode: string; name: string; category: string; status: string }>>('/integrations'),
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
      apiRequest<Array<{ id: string; name: string; targetUrl: string; deliveries: Array<{ id: string; responseSnippet?: string }> }>>(
        '/integrations/webhooks',
      ),
    enabled: Boolean(activeOrgId),
  });

  const configureSandboxMutation = useMutation({
    mutationFn: (providerCode: string) =>
      apiRequest(`/integrations/${providerCode}/configure`, {
        method: 'POST',
        body: JSON.stringify({ mode: 'SANDBOX', config: { configuredViaUi: true } }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['integrations'] });
      toast.success('Provider connected in Sandbox Mode');
    },
  });

  const createKeyMutation = useMutation({
    mutationFn: () => apiRequest<{ plainTextKeyOnce: string }>('/integrations/api-keys', { method: 'POST', body: JSON.stringify({ name: keyName }) }),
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

  const swaggerUrl = `${API_BASE_URL.replace(/\/api\/v1$/, '')}/api/docs`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Integrations & Developer Platform"
        subtitle="Manage external adapters, versioned REST API keys, and HMAC-SHA256 signed webhooks."
        actions={
          <a href={swaggerUrl} target="_blank" rel="noreferrer">
            <Button variant="outline" size="sm">
              <ExternalLink className="h-3.5 w-3.5" /> OpenAPI / Swagger Docs
            </Button>
          </a>
        }
      />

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
            <Button size="sm" variant="outline" onClick={() => configureSandboxMutation.mutate(intg.providerCode)}>
              Configure Sandbox Adapter
            </Button>
          </Card>
        ))}
      </div>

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

