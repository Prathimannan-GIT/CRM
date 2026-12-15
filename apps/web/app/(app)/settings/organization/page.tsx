'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LogOut, Plus, Shield } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, Input, PageHeader, Select } from '@/components/ui/primitives';
import { formatDate } from '@/lib/utils';

export default function OrganizationSettingsPage() {
  const { activeOrgId, clearSession } = useAuthStore();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'ORG' | 'TEAM' | 'ROLES' | 'SECURITY'>('ORG');

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('EMPLOYEE');
  const [branchName, setBranchName] = useState('');
  const [branchCode, setBranchCode] = useState('');
  const [deptName, setDeptName] = useState('');
  const [deptCode, setDeptCode] = useState('');

  const [mfaSetup, setMfaSetup] = useState<{ secret: string; qrCodeDataUrl: string; backupCodes: string[] } | null>(null);
  const [mfaCode, setMfaCode] = useState('');

  const { data: org } = useQuery({
    queryKey: ['org-settings', activeOrgId],
    queryFn: () =>
      apiRequest<{
        id: string;
        name: string;
        country: string;
        timezone: string;
        currencyCode: string;
        branches: Array<{ id: string; name: string; code: string }>;
        departments: Array<{ id: string; name: string; code: string }>;
        settings?: { gstEnabled: boolean; taxRegistrationNo?: string };
      }>(`/organizations/${activeOrgId}`),
    enabled: Boolean(activeOrgId),
  });

  const { data: members } = useQuery({
    queryKey: ['org-members', activeOrgId],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          status: string;
          user: { fullName: string; email: string };
          roleAssignments: Array<{ role: { name: string; code: string } }>;
        }>
      >(`/organizations/${activeOrgId}/members`),
    enabled: Boolean(activeOrgId) && tab === 'TEAM',
  });

  const { data: rolesData } = useQuery({
    queryKey: ['org-roles', activeOrgId],
    queryFn: () =>
      apiRequest<{ roles: Array<{ id: string; name: string; code: string; recordScope: string; isSystem: boolean; rolePermissions: Array<{ permission: { key: string } }> }> }>(
        `/organizations/${activeOrgId}/roles`,
      ),
    enabled: Boolean(activeOrgId) && tab === 'ROLES',
  });

  const { data: sessions } = useQuery({
    queryKey: ['auth-sessions'],
    queryFn: () => apiRequest<Array<{ id: string; ipAddress?: string; userAgent?: string; createdAt: string }>>('/auth/sessions', { skipOrgHeader: true }),
    enabled: tab === 'SECURITY',
  });

  const inviteMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/organizations/${activeOrgId}/invitations`, {
        method: 'POST',
        body: JSON.stringify({ email: inviteEmail, roleCode: inviteRole }),
      }),
    onSuccess: () => {
      setInviteEmail('');
      toast.success('Employee invitation sent');
    },
  });

  const createBranchMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/organizations/${activeOrgId}/branches`, {
        method: 'POST',
        body: JSON.stringify({ name: branchName, code: branchCode }),
      }),
    onSuccess: () => {
      setBranchName('');
      setBranchCode('');
      queryClient.invalidateQueries({ queryKey: ['org-settings'] });
      toast.success('Branch added');
    },
  });

  const createDeptMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/organizations/${activeOrgId}/departments`, {
        method: 'POST',
        body: JSON.stringify({ name: deptName, code: deptCode }),
      }),
    onSuccess: () => {
      setDeptName('');
      setDeptCode('');
      queryClient.invalidateQueries({ queryKey: ['org-settings'] });
      toast.success('Department added');
    },
  });

  const initMfa = async () => {
    const res = await apiRequest<{ secret: string; qrCodeDataUrl: string; backupCodes: string[] }>('/auth/mfa/setup', {
      method: 'POST',
      skipOrgHeader: true,
    });
    setMfaSetup(res);
  };

  const confirmMfa = async () => {
    await apiRequest('/auth/mfa/verify', {
      method: 'POST',
      skipOrgHeader: true,
      body: JSON.stringify({ code: mfaCode }),
    });
    setMfaSetup(null);
    setMfaCode('');
    toast.success('2FA Two-Factor Authentication enabled!');
  };

  const logoutAll = async () => {
    await apiRequest('/auth/logout-all', { method: 'POST', skipOrgHeader: true });
    clearSession();
    window.location.href = '/login';
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Organization, Roles & Account Security"
        subtitle="Manage branches, departments, employee invitations, granular RBAC roles, 2FA, and active sessions."
      />

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'ORG' as const, label: 'Branches & Departments' },
          { id: 'TEAM' as const, label: 'Employees & Invitations' },
          { id: 'ROLES' as const, label: 'Roles & Permissions' },
          { id: 'SECURITY' as const, label: '2FA & Sessions' },
        ].map((t) => (
          <Button key={t.id} variant={tab === t.id ? 'primary' : 'outline'} size="sm" onClick={() => setTab(t.id)}>
            {t.label}
          </Button>
        ))}
      </div>

      {tab === 'ORG' && org && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold">Branches ({org.branches.length})</h2>
            <div className="flex gap-2">
              <Input value={branchName} onChange={(e) => setBranchName(e.target.value)} placeholder="Branch Name" />
              <Input value={branchCode} onChange={(e) => setBranchCode(e.target.value)} placeholder="Code" className="w-24" />
              <Button size="sm" onClick={() => createBranchMutation.mutate()} disabled={!branchName || !branchCode}>
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </div>
            {org.branches.map((b) => (
              <div key={b.id} className="rounded-lg border border-border p-2.5 text-xs flex justify-between">
                <span className="font-medium">{b.name}</span>
                <Badge>{b.code}</Badge>
              </div>
            ))}
          </Card>

          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold">Departments ({org.departments.length})</h2>
            <div className="flex gap-2">
              <Input value={deptName} onChange={(e) => setDeptName(e.target.value)} placeholder="Department Name" />
              <Input value={deptCode} onChange={(e) => setDeptCode(e.target.value)} placeholder="Code" className="w-24" />
              <Button size="sm" onClick={() => createDeptMutation.mutate()} disabled={!deptName || !deptCode}>
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </div>
            {org.departments.map((d) => (
              <div key={d.id} className="rounded-lg border border-border p-2.5 text-xs flex justify-between">
                <span className="font-medium">{d.name}</span>
                <Badge variant="violet">{d.code}</Badge>
              </div>
            ))}
          </Card>
        </div>
      )}

      {tab === 'TEAM' && (
        <div className="space-y-4">
          <Card className="p-4 flex flex-wrap gap-2 items-center">
            <Input value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="Invite employee email..." className="max-w-xs" />
            <Select value={inviteRole} onChange={(e) => setInviteRole(e.target.value)} className="w-52">
              <option value="EMPLOYEE">Employee</option>
              <option value="SALES_EXECUTIVE">Sales Executive</option>
              <option value="SALES_MANAGER">Sales Manager</option>
              <option value="MARKETING_MANAGER">Marketing Manager</option>
              <option value="SUPPORT_EXECUTIVE">Support Executive</option>
              <option value="FINANCE_MANAGER">Finance Manager</option>
              <option value="ORGANIZATION_ADMIN">Organization Admin</option>
            </Select>
            <Button size="sm" onClick={() => inviteMutation.mutate()} disabled={!inviteEmail}>
              Send Invitation
            </Button>
          </Card>
          <Card className="divide-y divide-border">
            {(members || []).map((m) => (
              <div key={m.id} className="p-3.5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold">{m.user.fullName}</p>
                  <p className="text-muted-foreground">{m.user.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  {m.roleAssignments.map((r) => (
                    <Badge key={r.role.code} variant="primary">{r.role.name}</Badge>
                  ))}
                  <Badge variant="success">{m.status}</Badge>
                </div>
              </div>
            ))}
          </Card>
        </div>
      )}

      {tab === 'ROLES' && (
        <div className="grid gap-4 sm:grid-cols-2">
          {(rolesData?.roles || []).map((r) => (
            <Card key={r.id} className="p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{r.name}</span>
                <div className="flex gap-1.5">
                  <Badge variant="violet">Scope: {r.recordScope}</Badge>
                  {r.isSystem && <Badge>System</Badge>}
                </div>
              </div>
              <p className="text-muted-foreground">{r.rolePermissions.length} granular permissions granted</p>
            </Card>
          ))}
        </div>
      )}

      {tab === 'SECURITY' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#B45309] dark:text-[#F59E0B]" />
              <h2 className="text-sm font-semibold">Two-Factor Authentication (TOTP)</h2>
            </div>
            {!mfaSetup ? (
              <Button size="sm" onClick={initMfa}>Setup Authenticator 2FA</Button>
            ) : (
              <div className="space-y-3 text-xs">
                <img src={mfaSetup.qrCodeDataUrl} alt="MFA QR Code" className="h-36 w-36 rounded border border-border" />
                <p className="font-mono text-[11px]">Secret: {mfaSetup.secret}</p>
                <div className="flex gap-2">
                  <Input value={mfaCode} onChange={(e) => setMfaCode(e.target.value)} placeholder="Enter 6-digit code" className="w-40" />
                  <Button size="sm" onClick={confirmMfa}>Verify & Enable</Button>
                </div>
              </div>
            )}
          </Card>

          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Active Sessions ({sessions?.length || 0})</h2>
              <Button size="sm" variant="danger" onClick={logoutAll}>
                <LogOut className="h-3.5 w-3.5" /> Logout All Devices
              </Button>
            </div>
            {(sessions || []).map((s) => (
              <div key={s.id} className="rounded-lg border border-border p-2.5 text-xs">
                <p className="font-medium truncate">{s.userAgent || 'Browser / API Session'}</p>
                <p className="text-muted-foreground">IP: {s.ipAddress || 'local'} · Started {formatDate(s.createdAt)}</p>
              </div>
            ))}
          </Card>
        </div>
      )}
    </div>
  );
}

