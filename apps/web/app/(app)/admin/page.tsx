'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Mail, Send } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest, ApiError } from '@/lib/api-client';
import { Badge, Button, Card, Input, PageHeader, StatCard } from '@/components/ui/primitives';
import { MailProviderFields, type MailTransport } from '@/components/mail/mail-provider-fields';
import { formatDate } from '@/lib/utils';

type AdminTab = 'TENANTS' | 'USERS' | 'MAIL' | 'PLANS';

export default function PlatformSuperAdminPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<AdminTab>('TENANTS');

  // Platform Mail Relay state
  const [mailTransport, setMailTransport] = useState<MailTransport>('BREVO_API');
  const [smtpHost, setSmtpHost] = useState('api.brevo.com');
  const [smtpPort, setSmtpPort] = useState('443');
  const [smtpSecure, setSmtpSecure] = useState(true);
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpPass, setSmtpPass] = useState('');
  const [smtpFrom, setSmtpFrom] = useState('');
  const [testEmail, setTestEmail] = useState('');

  const handleTransportChange = (next: MailTransport) => {
    setMailTransport(next);
    if (next === 'BREVO_API') {
      setSmtpHost('api.brevo.com');
      setSmtpPort('443');
      setSmtpSecure(true);
    } else if (next === 'RESEND_API') {
      setSmtpHost('api.resend.com');
      setSmtpPort('443');
      setSmtpSecure(true);
    } else {
      if (!smtpHost || smtpHost === 'api.brevo.com' || smtpHost === 'api.resend.com') {
        setSmtpHost('smtp.gmail.com');
      }
      setSmtpPort('587');
      setSmtpSecure(false);
    }
  };

  const { data } = useQuery({
    queryKey: ['platform-admin-overview'],
    queryFn: () =>
      apiRequest<{
        metrics: {
          totalOrganizations: number;
          activeOrganizations: number;
          suspendedOrganizations: number;
          totalUsers: number;
          activeSubscriptions: number;
          trialSubscriptions: number;
          mrrUsd: number;
          aiRequestsCount: number;
          aiTotalTokens: number;
        };
        organizations: Array<{
          id: string;
          name: string;
          industryCode: string;
          status: string;
          country: string;
          _count: { memberships: number };
        }>;
        featureFlags: Array<{ key: string; description: string; enabled: boolean }>;
        plans: Array<{
          id: string;
          code: string;
          name: string;
          monthlyPriceCents: number;
          maxUsers: number;
          maxLeads: number;
          maxAiTokensMonthly: number;
        }>;
        recentAudit: Array<{ id: string; action: string; entityType: string; createdAt: string }>;
      }>('/admin/overview', { skipOrgHeader: true }),
  });

  const { data: users } = useQuery({
    queryKey: ['platform-admin-users'],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          email: string;
          fullName: string;
          emailVerified: boolean;
          isPlatformAdmin: boolean;
          status: string;
          lastLoginAt?: string;
          _count: { memberships: number };
        }>
      >('/admin/users', { skipOrgHeader: true }),
    enabled: tab === 'USERS',
  });

  const { data: smtp } = useQuery({
    queryKey: ['platform-admin-smtp'],
    queryFn: async () => {
      const res = await apiRequest<{
        configured: boolean;
        source: string | null;
        transport?: MailTransport;
        host: string;
        port: number;
        secure: boolean;
        user: string;
        fromEmail: string;
        hasPassword: boolean;
      }>('/admin/smtp', { skipOrgHeader: true });
      if (res.configured) {
        setMailTransport(res.transport || 'SMTP');
        setSmtpHost(res.host || 'api.brevo.com');
        setSmtpPort(String(res.port || 443));
        setSmtpSecure(Boolean(res.secure));
        setSmtpUser(res.user || '');
        setSmtpFrom(res.fromEmail || '');
      }
      return res;
    },
    enabled: tab === 'MAIL',
  });

  const { data: mailLogs } = useQuery({
    queryKey: ['platform-admin-mail-logs'],
    queryFn: () =>
      apiRequest<
        Array<{ id: string; to: string; subject: string; status: string; error?: string; createdAt: string }>
      >('/admin/mail-logs', { skipOrgHeader: true }),
    enabled: tab === 'MAIL',
  });

  const toggleOrgStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'ACTIVE' | 'SUSPENDED' }) =>
      apiRequest(`/admin/organizations/${id}/status`, {
        method: 'PATCH',
        skipOrgHeader: true,
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platform-admin-overview'] });
      toast.success('Organization workspace status updated');
    },
  });

  const toggleUserStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'ACTIVE' | 'SUSPENDED' }) =>
      apiRequest(`/admin/users/${id}/status`, {
        method: 'PATCH',
        skipOrgHeader: true,
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platform-admin-users'] });
      toast.success('User status updated');
    },
  });

  const toggleFlag = useMutation({
    mutationFn: ({ key, enabled }: { key: string; enabled: boolean }) =>
      apiRequest(`/admin/feature-flags/${key}`, {
        method: 'PATCH',
        skipOrgHeader: true,
        body: JSON.stringify({ enabled }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platform-admin-overview'] });
      toast.success('Feature flag updated');
    },
  });

  const resolvedHost =
    mailTransport === 'BREVO_API' ? 'api.brevo.com' : mailTransport === 'RESEND_API' ? 'api.resend.com' : smtpHost;

  const saveSmtpMutation = useMutation({
    mutationFn: () =>
      apiRequest('/admin/smtp', {
        method: 'POST',
        skipOrgHeader: true,
        body: JSON.stringify({
          transport: mailTransport,
          host: resolvedHost,
          port: mailTransport === 'SMTP' ? Number(smtpPort || 587) : 443,
          secure: mailTransport === 'SMTP' ? smtpSecure : true,
          user: smtpUser,
          pass: smtpPass.trim() || undefined,
          fromEmail: smtpFrom || smtpUser,
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platform-admin-smtp'] });
      setSmtpPass('');
      toast.success('Platform Mail relay saved for signups, resets & all org fallback');
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to save mail settings'),
  });

  const testSmtpMutation = useMutation({
    mutationFn: () =>
      apiRequest<{ status: string; providerId?: string; error?: string }>('/admin/smtp/test', {
        method: 'POST',
        skipOrgHeader: true,
        body: JSON.stringify({
          toEmail: testEmail,
          transport: mailTransport,
          host: resolvedHost || undefined,
          port: mailTransport === 'SMTP' ? Number(smtpPort || 587) : 443,
          secure: mailTransport === 'SMTP' ? smtpSecure : true,
          user: smtpUser || undefined,
          pass: smtpPass.trim() || undefined,
          fromEmail: smtpFrom || smtpUser || undefined,
        }),
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['platform-admin-mail-logs'] });
      if (res.status === 'SENT') toast.success(`Platform email sent (${res.providerId})`);
      else toast.error(res.error || 'Platform SMTP check failed');
    },
  });

  const m = data?.metrics;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Super Admin Console"
        subtitle="Global SaaS telemetry, tenant lifecycle controls, platform SMTP relay, users, plans, and feature flags (tenant CRM content strictly isolated)."
      />

      {m && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Registered Orgs" value={m.totalOrganizations} hint={`${m.activeOrganizations} active · ${m.suspendedOrganizations} suspended`} />
          <StatCard label="Total Platform Users" value={m.totalUsers} />
          <StatCard label="Sandbox MRR" value={`$${m.mrrUsd.toLocaleString()}`} hint={`${m.activeSubscriptions} active · ${m.trialSubscriptions} trials`} tone="success" />
          <StatCard label="AI Usage Metering" value={`${m.aiRequestsCount} reqs`} hint={`${m.aiTotalTokens.toLocaleString()} tokens`} tone="violet" />
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-border pb-2">
        {[
          { id: 'TENANTS' as const, label: 'Organizations & Feature Flags' },
          { id: 'USERS' as const, label: 'Platform Users' },
          { id: 'MAIL' as const, label: 'Platform Mail (SMTP & Outbox)' },
          { id: 'PLANS' as const, label: 'Subscription Plans & Audit' },
        ].map((t) => (
          <Button key={t.id} variant={tab === t.id ? 'primary' : 'ghost'} size="sm" onClick={() => setTab(t.id)}>
            {t.label}
          </Button>
        ))}
      </div>

      {tab === 'TENANTS' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold">Tenant Organizations</h2>
            {(data?.organizations || []).map((org) => (
              <div key={org.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-xs">
                <div>
                  <p className="font-semibold">{org.name}</p>
                  <p className="text-muted-foreground">{org.industryCode} · {org.country} · {org._count.memberships} users</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={org.status === 'ACTIVE' ? 'success' : 'danger'}>{org.status}</Badge>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      toggleOrgStatus.mutate({ id: org.id, status: org.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' })
                    }
                  >
                    {org.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                  </Button>
                </div>
              </div>
            ))}
          </Card>

          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold">Global Feature Flags</h2>
            {(data?.featureFlags || []).map((flag) => (
              <div key={flag.key} className="flex items-center justify-between rounded-lg border border-border p-3 text-xs">
                <div>
                  <p className="font-mono font-semibold">{flag.key}</p>
                  <p className="text-muted-foreground">{flag.description}</p>
                </div>
                <Button
                  size="sm"
                  variant={flag.enabled ? 'primary' : 'outline'}
                  onClick={() => toggleFlag.mutate({ key: flag.key, enabled: !flag.enabled })}
                >
                  {flag.enabled ? 'Enabled' : 'Disabled'}
                </Button>
              </div>
            ))}
          </Card>
        </div>
      )}

      {tab === 'USERS' && (
        <Card className="divide-y divide-border">
          {(users || []).map((u) => (
            <div key={u.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <p className="font-semibold">
                  {u.fullName} {u.isPlatformAdmin && <Badge variant="violet">Super Admin</Badge>}
                </p>
                <p className="text-muted-foreground">
                  {u.email} · {u._count.memberships} workspace(s) · {u.emailVerified ? 'Verified' : 'Unverified'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={u.status === 'ACTIVE' ? 'success' : 'danger'}>{u.status}</Badge>
                {!u.isPlatformAdmin && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => toggleUserStatus.mutate({ id: u.id, status: u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' })}
                  >
                    {u.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </Card>
      )}

      {tab === 'MAIL' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Mail className="h-4 w-4 text-[#B45309]" /> Platform Global Mail Relay
              </h2>
              <Badge variant={smtp?.configured ? 'success' : 'warning'}>
                {smtp?.configured ? `Active (${smtp.transport || 'SMTP'})` : 'Not Configured'}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Used for registration email verification, password reset links, and global default email delivery for all companies.
            </p>
            <MailProviderFields
              transport={mailTransport}
              onTransportChange={handleTransportChange}
              host={smtpHost}
              onHostChange={setSmtpHost}
              port={smtpPort}
              onPortChange={setSmtpPort}
              secure={smtpSecure}
              onSecureChange={setSmtpSecure}
              user={smtpUser}
              onUserChange={setSmtpUser}
              pass={smtpPass}
              onPassChange={setSmtpPass}
              fromEmail={smtpFrom}
              onFromEmailChange={setSmtpFrom}
              hasSavedSecret={smtp?.hasPassword}
            />
            <Button
              size="sm"
              onClick={() => saveSmtpMutation.mutate()}
              disabled={
                saveSmtpMutation.isPending ||
                (mailTransport === 'SMTP' ? !smtpHost : !(smtpFrom || smtpUser) || (!smtpPass.trim() && !smtp?.hasPassword))
              }
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Save Platform Mail Settings
            </Button>

            <div className="pt-3 border-t border-border flex gap-2">
              <Input type="email" value={testEmail} onChange={(e) => setTestEmail(e.target.value)} placeholder="Test recipient email..." />
              <Button size="sm" variant="outline" onClick={() => testSmtpMutation.mutate()} disabled={!testEmail || testSmtpMutation.isPending}>
                <Send className="h-3.5 w-3.5" /> Test
              </Button>
            </div>
          </Card>

          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold">Recent Global Email Logs (Metadata Only)</h2>
            <div className="space-y-2 max-h-96 overflow-y-auto text-xs">
              {(mailLogs || []).length === 0 ? (
                <p className="py-6 text-center text-muted-foreground">No email logs yet.</p>
              ) : (
                (mailLogs || []).map((l) => (
                  <div key={l.id} className="rounded-lg border border-border p-2.5">
                    <div className="flex justify-between">
                      <span className="font-semibold">{l.to}</span>
                      <Badge variant={l.status === 'SENT' || l.status === 'COMPLETED' ? 'success' : l.status === 'FAILED' ? 'danger' : 'warning'}>
                        {l.status}
                      </Badge>
                    </div>
                    <p className="text-muted-foreground truncate">{l.subject}</p>
                    {l.error && <p className="text-[11px] text-amber-600 mt-0.5">{l.error}</p>}
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}

      {tab === 'PLANS' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold">SaaS Subscription Tiers</h2>
            {(data?.plans || []).map((p) => (
              <div key={p.id} className="rounded-lg border border-border p-3 text-xs flex justify-between items-center">
                <div>
                  <p className="font-semibold">{p.name} ({p.code})</p>
                  <p className="text-muted-foreground">
                    {p.maxUsers} users · {p.maxLeads.toLocaleString()} leads · {p.maxAiTokensMonthly.toLocaleString()} AI tokens
                  </p>
                </div>
                <Badge variant="primary">${(p.monthlyPriceCents / 100).toFixed(0)}/mo</Badge>
              </div>
            ))}
          </Card>

          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold">Platform Security Audit Stream</h2>
            <div className="space-y-2 max-h-80 overflow-y-auto text-xs">
              {(data?.recentAudit || []).map((a) => (
                <div key={a.id} className="flex justify-between rounded border border-border p-2.5">
                  <span className="font-mono font-medium">{a.action}</span>
                  <span className="text-muted-foreground">{a.entityType} · {formatDate(a.createdAt)}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
