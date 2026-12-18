'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Mail, Send, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest, ApiError } from '@/lib/api-client';
import { Badge, Button, Card, Input, Modal, PageHeader, PasswordInput, Select, StatCard } from '@/components/ui/primitives';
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

  // Create platform/tenant user modal
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newOrgId, setNewOrgId] = useState('');
  const [newRoleCode, setNewRoleCode] = useState('EMPLOYEE');
  const [newIsAdmin, setNewIsAdmin] = useState(false);
  const [newSendMail, setNewSendMail] = useState(true);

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

  const createUserMutation = useMutation({
    mutationFn: () =>
      apiRequest<{ email: string }>('/admin/users', {
        method: 'POST',
        skipOrgHeader: true,
        body: JSON.stringify({
          fullName: newFullName,
          email: newEmail,
          password: newPassword,
          organizationId: newOrgId || undefined,
          roleCode: newOrgId ? newRoleCode : undefined,
          isPlatformAdmin: newIsAdmin,
          sendWelcomeEmail: newSendMail,
        }),
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['platform-admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['platform-admin-overview'] });
      queryClient.invalidateQueries({ queryKey: ['platform-admin-mail-logs'] });
      toast.success(`User ${res.email} created cleanly!`);
      setNewFullName('');
      setNewEmail('');
      setNewPassword('');
      setNewOrgId('');
      setNewIsAdmin(false);
      setUserModalOpen(false);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to create user'),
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
          <StatCard label="Registered Orgs" value={m.totalOrganizations} hint={`${m.activeOrganizations} active Â· ${m.suspendedOrganizations} suspended`} />
          <StatCard label="Total Platform Users" value={m.totalUsers} />
          <StatCard label="Sandbox MRR" value={`$${m.mrrUsd.toLocaleString()}`} hint={`${m.activeSubscriptions} active Â· ${m.trialSubscriptions} trials`} tone="success" />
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
                  <p className="text-muted-foreground">{org.industryCode} Â· {org.country} Â· {org._count.memberships} users</p>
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
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Manage all registered platform accounts or provision a new company/admin user directly.
            </p>
            <Button size="sm" onClick={() => setUserModalOpen(true)}>
              <UserPlus className="h-3.5 w-3.5" /> Create User
            </Button>
          </div>
          <Card className="divide-y divide-border">
            {(users || []).map((u) => (
              <div key={u.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-semibold">
                    {u.fullName} {u.isPlatformAdmin && <Badge variant="violet">Super Admin</Badge>}
                  </p>
                  <p className="text-muted-foreground">
                    {u.email} Â· {u._count.memberships} workspace(s) Â· {u.emailVerified ? 'Verified' : 'Unverified'}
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
        </div>
      )}

      {tab === 'MAIL' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Mail className="h-4 w-4 text-[#FF6B00]" /> Platform Global Mail Relay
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
                    {p.maxUsers} users Â· {p.maxLeads.toLocaleString()} leads Â· {p.maxAiTokensMonthly.toLocaleString()} AI tokens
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
                  <span className="text-muted-foreground">{a.entityType} Â· {formatDate(a.createdAt)}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      <Modal
        open={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        title="Create Platform or Tenant User"
        description="Provision a verified login and optionally assign them directly to any registered company workspace."
      >
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium">Full Name *</label>
            <Input value={newFullName} onChange={(e) => setNewFullName(e.target.value)} placeholder="e.g. Ananya Rao" className="mt-1" />
          </div>
          <div>
            <label className="text-xs font-medium">Email Address *</label>
            <Input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="ananya@company.com" className="mt-1" />
          </div>
          <div>
            <label className="text-xs font-medium">Password (min 8 characters) *</label>
            <PasswordInput value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Set secure initial password" className="mt-1" />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium">Assign to Organization</label>
              <Select value={newOrgId} onChange={(e) => setNewOrgId(e.target.value)} className="mt-1">
                <option value="">None (Platform-level only)</option>
                {(data?.organizations || []).map((org) => (
                  <option key={org.id} value={org.id}>{org.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium">Role in Organization</label>
              <Select value={newRoleCode} onChange={(e) => setNewRoleCode(e.target.value)} disabled={!newOrgId} className="mt-1">
                <option value="ORGANIZATION_OWNER">Organization Owner</option>
                <option value="ORGANIZATION_ADMIN">Organization Admin</option>
                <option value="DEPARTMENT_MANAGER">Department Manager</option>
                <option value="SALES_MANAGER">Sales Manager</option>
                <option value="SALES_EXECUTIVE">Sales Executive</option>
                <option value="MARKETING_MANAGER">Marketing Manager</option>
                <option value="SUPPORT_EXECUTIVE">Support Executive</option>
                <option value="FINANCE_MANAGER">Finance Manager</option>
                <option value="HR_TEAM_MANAGER">HR / Team Manager</option>
                <option value="EMPLOYEE">Employee</option>
                <option value="READ_ONLY_VIEWER">Read-Only Viewer</option>
                <option value="EXTERNAL_CUSTOMER">External Customer</option>
                <option value="PARTNER_VENDOR">Partner / Vendor</option>
              </Select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={newIsAdmin} onChange={(e) => setNewIsAdmin(e.target.checked)} />
            Grant Platform Super Admin privilege (`platform:admin`)
          </label>
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={newSendMail} onChange={(e) => setNewSendMail(e.target.checked)} />
            Send welcome email notification
          </label>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => setUserModalOpen(false)}>Cancel</Button>
            <Button
              onClick={() => createUserMutation.mutate()}
              disabled={!newFullName.trim() || !newEmail.trim() || newPassword.length < 8 || createUserMutation.isPending}
            >
              {createUserMutation.isPending ? 'Creating...' : 'Create User'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
