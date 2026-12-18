'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, LogOut, Plus, Shield, SlidersHorizontal, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { CRM_SIDEBAR_MODULES, DEPARTMENT_MODULE_PRESETS } from '@zyra/shared-types';
import { apiRequest, ApiError } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, Input, Modal, PageHeader, PasswordInput, Select } from '@/components/ui/primitives';
import { formatDate } from '@/lib/utils';

type OrgTab = 'ORG' | 'TEAM' | 'ROLES' | 'SECURITY' | 'AUDIT';

export default function OrganizationSettingsPage() {
  const { activeOrgId, setOrganizations, clearSession } = useAuthStore();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<OrgTab>('ORG');

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('EMPLOYEE');
  const [branchName, setBranchName] = useState('');
  const [branchCode, setBranchCode] = useState('');
  const [deptName, setDeptName] = useState('');
  const [deptCode, setDeptCode] = useState('');
  const [deptPresetId, setDeptPresetId] = useState('ALL');

  // Department side menu modal
  const [editingDept, setEditingDept] = useState<{ id: string; name: string; code: string } | null>(null);
  const [deptInheritAll, setDeptInheritAll] = useState(true);
  const [deptSelectedModules, setDeptSelectedModules] = useState<string[]>([]);

  // Org edit fields
  const [orgName, setOrgName] = useState('');
  const [orgCountry, setOrgCountry] = useState('');
  const [orgCurrency, setOrgCurrency] = useState('');
  const [gstEnabled, setGstEnabled] = useState(false);
  const [taxRegNo, setTaxRegNo] = useState('');

  // Custom role modal
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleScope, setNewRoleScope] = useState('DEPARTMENT');
  const [selectedPerms, setSelectedPerms] = useState<string[]>([
    'dashboard:view',
    'leads:view',
    'customers:view',
    'reports:view',
  ]);

  // Create direct user modal
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPass, setNewUserPass] = useState('');
  const [newUserRoleId, setNewUserRoleId] = useState('');
  const [newUserBranchId, setNewUserBranchId] = useState('');
  const [newUserDeptId, setNewUserDeptId] = useState('');
  const [newUserSendMail, setNewUserSendMail] = useState(true);

  const [mfaSetup, setMfaSetup] = useState<{ secret: string; qrCodeDataUrl: string; backupCodes: string[] } | null>(null);
  const [mfaCode, setMfaCode] = useState('');

  const { data: org } = useQuery({
    queryKey: ['org-settings', activeOrgId],
    queryFn: async () => {
      const res = await apiRequest<{
        id: string;
        name: string;
        country: string;
        timezone: string;
        currencyCode: string;
        branches: Array<{ id: string; name: string; code: string }>;
        departments: Array<{ id: string; name: string; code: string; enabledModulesJson?: string[] | null }>;
        settings?: { gstEnabled: boolean; taxRegistrationNo?: string };
      }>(`/organizations/${activeOrgId}`);
      setOrgName(res.name);
      setOrgCountry(res.country);
      setOrgCurrency(res.currencyCode);
      setGstEnabled(Boolean(res.settings?.gstEnabled));
      setTaxRegNo(res.settings?.taxRegistrationNo || '');
      return res;
    },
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
          department?: { id: string; name: string; code: string } | null;
          roleAssignments: Array<{ role: { id: string; name: string; code: string } }>;
        }>
      >(`/organizations/${activeOrgId}/members`),
    enabled: Boolean(activeOrgId) && tab === 'TEAM',
  });

  const { data: invitations } = useQuery({
    queryKey: ['org-invitations', activeOrgId],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          email: string;
          token: string;
          status: string;
          expiresAt: string;
          role: { name: string; code: string };
        }>
      >(`/organizations/${activeOrgId}/invitations`),
    enabled: Boolean(activeOrgId) && tab === 'TEAM',
  });

  const { data: rolesData } = useQuery({
    queryKey: ['org-roles', activeOrgId],
    queryFn: () =>
      apiRequest<{
        roles: Array<{
          id: string;
          name: string;
          code: string;
          recordScope: string;
          isSystem: boolean;
          rolePermissions: Array<{ permission: { key: string } }>;
        }>;
        permissions: Array<{ id: string; key: string; module: string }>;
      }>(`/organizations/${activeOrgId}/roles`),
    enabled: Boolean(activeOrgId) && (tab === 'ROLES' || tab === 'TEAM'),
  });

  const { data: sessions } = useQuery({
    queryKey: ['auth-sessions'],
    queryFn: () =>
      apiRequest<Array<{ id: string; ipAddress?: string; userAgent?: string; createdAt: string }>>('/auth/sessions', {
        skipOrgHeader: true,
      }),
    enabled: tab === 'SECURITY',
  });

  const { data: auditLogs } = useQuery({
    queryKey: ['org-audit-logs', activeOrgId],
    queryFn: () =>
      apiRequest<Array<{ id: string; action: string; entityType: string; createdAt: string; details?: unknown }>>(
        `/organizations/${activeOrgId}/audit-logs`,
      ),
    enabled: Boolean(activeOrgId) && tab === 'AUDIT',
  });

  const updateOrgMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/organizations/${activeOrgId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: orgName,
          country: orgCountry,
          currencyCode: orgCurrency,
          gstEnabled,
          taxRegistrationNo: taxRegNo,
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['org-settings'] });
      toast.success('Organization profile & tax settings updated');
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to update settings'),
  });

  const inviteMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/organizations/${activeOrgId}/invitations`, {
        method: 'POST',
        body: JSON.stringify({ email: inviteEmail, roleCode: inviteRole }),
      }),
    onSuccess: () => {
      setInviteEmail('');
      queryClient.invalidateQueries({ queryKey: ['org-invitations'] });
      toast.success('Employee invitation created & queued for delivery');
    },
  });

  const createUserMutation = useMutation({
    mutationFn: () =>
      apiRequest<{ createdNewUser: boolean; mailStatus: string }>(`/organizations/${activeOrgId}/members`, {
        method: 'POST',
        body: JSON.stringify({
          fullName: newUserName,
          email: newUserEmail,
          password: newUserPass || undefined,
          roleId: newUserRoleId || undefined,
          roleCode: newUserRoleId ? undefined : 'EMPLOYEE',
          branchId: newUserBranchId || undefined,
          departmentId: newUserDeptId || undefined,
          sendWelcomeEmail: newUserSendMail,
        }),
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['org-members'] });
      queryClient.invalidateQueries({ queryKey: ['tasks-workload'] });
      toast.success(res.createdNewUser ? 'User account created & ready to sign in!' : 'Existing user added to workspace');
      setNewUserName('');
      setNewUserEmail('');
      setNewUserPass('');
      setUserModalOpen(false);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to create user'),
  });

  const assignRoleMutation = useMutation({
    mutationFn: ({ membershipId, roleId }: { membershipId: string; roleId: string }) =>
      apiRequest(`/organizations/${activeOrgId}/members/${membershipId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ roleId }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['org-members'] });
      toast.success('Member role updated');
    },
  });

  const createRoleMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/organizations/${activeOrgId}/roles`, {
        method: 'POST',
        body: JSON.stringify({
          name: newRoleName,
          recordScope: newRoleScope,
          permissionKeys: selectedPerms,
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['org-roles'] });
      toast.success('Custom RBAC role created');
      setNewRoleName('');
      setRoleModalOpen(false);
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

  const refreshSessionOrgs = async () => {
    try {
      const me = await apiRequest<{ organizations: Parameters<typeof setOrganizations>[0] }>('/auth/me', {
        skipOrgHeader: true,
      });
      if (me?.organizations) {
        setOrganizations(me.organizations);
      }
      queryClient.invalidateQueries({ queryKey: ['auth-me'] });
    } catch {
      // Ignore background refresh error
    }
  };

  const assignDeptMutation = useMutation({
    mutationFn: ({ membershipId, departmentId }: { membershipId: string; departmentId: string }) =>
      apiRequest(`/organizations/${activeOrgId}/members/${membershipId}/department`, {
        method: 'PATCH',
        body: JSON.stringify({ departmentId: departmentId || null }),
      }),
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['org-members'] });
      await refreshSessionOrgs();
      toast.success('Member department updated');
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to update department'),
  });

  const createDeptMutation = useMutation({
    mutationFn: () => {
      const preset = DEPARTMENT_MODULE_PRESETS.find((p) => p.id === deptPresetId);
      return apiRequest(`/organizations/${activeOrgId}/departments`, {
        method: 'POST',
        body: JSON.stringify({
          name: deptName,
          code: deptCode,
          enabledModules: preset?.modules ?? null,
        }),
      });
    },
    onSuccess: () => {
      setDeptName('');
      setDeptCode('');
      setDeptPresetId('ALL');
      queryClient.invalidateQueries({ queryKey: ['org-settings'] });
      toast.success('Department added');
    },
  });

  const updateDeptModulesMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/organizations/${activeOrgId}/departments/${editingDept!.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          enabledModules: deptInheritAll ? null : deptSelectedModules,
        }),
      }),
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['org-settings'] });
      await refreshSessionOrgs();
      toast.success('Department side-menu visibility saved');
      setEditingDept(null);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to save department menus'),
  });

  const openDeptMenuModal = (d: { id: string; name: string; code: string; enabledModulesJson?: string[] | null }) => {
    setEditingDept({ id: d.id, name: d.name, code: d.code });
    if (Array.isArray(d.enabledModulesJson) && d.enabledModulesJson.length > 0) {
      setDeptInheritAll(false);
      setDeptSelectedModules(d.enabledModulesJson);
    } else {
      setDeptInheritAll(true);
      setDeptSelectedModules(CRM_SIDEBAR_MODULES.map((m) => m.key));
    }
  };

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
        subtitle="Manage company profile, India GST / currency, branches, departments, invitations, custom RBAC roles, 2FA, and audit logs."
      />

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'ORG' as const, label: 'Company, Branches & Departments' },
          { id: 'TEAM' as const, label: 'Employees & Invitations' },
          { id: 'ROLES' as const, label: 'Roles & Custom Permissions' },
          { id: 'SECURITY' as const, label: '2FA & Sessions' },
          { id: 'AUDIT' as const, label: 'Audit Logs' },
        ].map((t) => (
          <Button key={t.id} variant={tab === t.id ? 'primary' : 'outline'} size="sm" onClick={() => setTab(t.id)}>
            {t.label}
          </Button>
        ))}
      </div>

      {tab === 'ORG' && org && (
        <div className="space-y-6">
          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold">Company Profile & Tax Settings</h2>
            <div className="grid gap-3 sm:grid-cols-4 text-xs">
              <div>
                <label className="font-medium">Organization Name</label>
                <Input value={orgName} onChange={(e) => setOrgName(e.target.value)} className="mt-1" />
              </div>
              <div>
                <label className="font-medium">Country</label>
                <Input value={orgCountry} onChange={(e) => setOrgCountry(e.target.value)} className="mt-1" />
              </div>
              <div>
                <label className="font-medium">Currency</label>
                <Select value={orgCurrency} onChange={(e) => setOrgCurrency(e.target.value)} className="mt-1">
                  {['USD', 'EUR', 'GBP', 'INR', 'AED', 'SGD', 'CAD', 'AUD'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="font-medium">Tax / GSTIN No.</label>
                <Input value={taxRegNo} onChange={(e) => setTaxRegNo(e.target.value)} placeholder="e.g. 27AABCU9603R1ZM" className="mt-1" />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={gstEnabled} onChange={(e) => setGstEnabled(e.target.checked)} />
                Enable India GST tax breakdown (CGST / SGST / IGST)
              </label>
              <Button size="sm" onClick={() => updateOrgMutation.mutate()} disabled={updateOrgMutation.isPending}>
                <Check className="h-3.5 w-3.5" /> Save Company Profile
              </Button>
            </div>
          </Card>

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
              <div>
                <h2 className="text-sm font-semibold">Departments ({org.departments.length})</h2>
                <p className="text-[11px] text-muted-foreground">
                  Choose which sidebar menus each department sees so teams focus only on what they need.
                </p>
              </div>
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Input value={deptName} onChange={(e) => setDeptName(e.target.value)} placeholder="Department Name" />
                  <Input value={deptCode} onChange={(e) => setDeptCode(e.target.value)} placeholder="Code" className="w-24" />
                  <Button size="sm" onClick={() => createDeptMutation.mutate()} disabled={!deptName || !deptCode}>
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <Select value={deptPresetId} onChange={(e) => setDeptPresetId(e.target.value)} className="text-xs">
                  {DEPARTMENT_MODULE_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      Starter Side-Menu Preset: {p.label}
                    </option>
                  ))}
                </Select>
              </div>
              {org.departments.map((d) => {
                const customCount = Array.isArray(d.enabledModulesJson) && d.enabledModulesJson.length > 0
                  ? d.enabledModulesJson.length
                  : null;
                return (
                  <div key={d.id} className="rounded-lg border border-border p-2.5 text-xs flex flex-wrap items-center justify-between gap-2 transition-colors hover:border-[#FF6B00]/40">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{d.name}</span>
                      <Badge variant="neutral">{d.code}</Badge>
                      <Badge variant={customCount ? 'primary' : 'success'}>
                        {customCount ? `${customCount} Side Menus` : 'All Org Menus'}
                      </Badge>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => openDeptMenuModal(d)}>
                      <SlidersHorizontal className="h-3.5 w-3.5" /> Side Menus
                    </Button>
                  </div>
                );
              })}
            </Card>
          </div>
        </div>
      )}

      {tab === 'TEAM' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Card className="p-4 flex flex-wrap gap-2 items-center flex-1">
              <Input value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="Invite employee email..." className="max-w-xs" />
              <Select value={inviteRole} onChange={(e) => setInviteRole(e.target.value)} className="w-52">
                <option value="EMPLOYEE">Employee</option>
                <option value="SALES_EXECUTIVE">Sales Executive</option>
                <option value="SALES_MANAGER">Sales Manager</option>
                <option value="MARKETING_MANAGER">Marketing Manager</option>
                <option value="SUPPORT_EXECUTIVE">Support Executive</option>
                <option value="FINANCE_MANAGER">Finance Manager</option>
                <option value="HR_TEAM_MANAGER">HR / Team Manager</option>
                <option value="DEPARTMENT_MANAGER">Department Manager</option>
                <option value="READ_ONLY_VIEWER">Read-Only Viewer</option>
                <option value="ORGANIZATION_ADMIN">Organization Admin</option>
              </Select>
              <Button size="sm" variant="outline" onClick={() => inviteMutation.mutate()} disabled={!inviteEmail}>
                Send Invitation
              </Button>
            </Card>
            <Button size="sm" onClick={() => setUserModalOpen(true)}>
              <UserPlus className="h-3.5 w-3.5" /> Create User Directly
            </Button>
          </div>

          <Card className="divide-y divide-border">
            <div className="p-3 bg-muted/40 text-xs font-semibold">Active Team Members</div>
            {(members || []).map((m) => (
              <div key={m.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-semibold">{m.user.fullName}</p>
                  <p className="text-muted-foreground">{m.user.email}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {org?.departments && (
                    <Select
                      value={m.department?.id || ''}
                      onChange={(e) => assignDeptMutation.mutate({ membershipId: m.id, departmentId: e.target.value })}
                      className="h-8 w-44 text-xs"
                      aria-label={`Department for ${m.user.fullName}`}
                    >
                      <option value="">No Department (All Menus)</option>
                      {org.departments.map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </Select>
                  )}
                  {rolesData?.roles && (
                    <Select
                      value={m.roleAssignments[0]?.role.id || ''}
                      onChange={(e) => assignRoleMutation.mutate({ membershipId: m.id, roleId: e.target.value })}
                      className="h-8 w-44 text-xs"
                    >
                      {rolesData.roles.map((r) => (
                        <option key={r.id} value={r.id}>{r.name}</option>
                      ))}
                    </Select>
                  )}
                  <Badge variant="success">{m.status}</Badge>
                </div>
              </div>
            ))}
          </Card>

          {(invitations || []).length > 0 && (
            <Card className="divide-y divide-border">
              <div className="p-3 bg-muted/40 text-xs font-semibold">Sent Invitations (Copy Token if SMTP offline)</div>
              {(invitations || []).map((inv) => (
                <div key={inv.id} className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-semibold">{inv.email} Â· {inv.role.name}</p>
                    <p className="font-mono text-[11px] text-muted-foreground">Token: {inv.token}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={inv.status === 'ACCEPTED' ? 'success' : 'warning'}>{inv.status}</Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        navigator.clipboard?.writeText(inv.token);
                        toast.success('Invite token copied');
                      }}
                    >
                      <Copy className="h-3 w-3" /> Copy Token
                    </Button>
                  </div>
                </div>
              ))}
            </Card>
          )}
        </div>
      )}

      {tab === 'ROLES' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => setRoleModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Create Custom Role
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {(rolesData?.roles || []).map((r) => (
              <Card key={r.id} className="p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{r.name}</span>
                  <div className="flex gap-1.5">
                    <Badge variant="violet">Scope: {r.recordScope}</Badge>
                    {r.isSystem ? <Badge>System</Badge> : <Badge variant="primary">Custom</Badge>}
                  </div>
                </div>
                <p className="text-muted-foreground">{r.rolePermissions.length} granular permissions granted</p>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === 'SECURITY' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#FF6B00] dark:text-[#FF8A2B]" />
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
                <p className="text-muted-foreground">IP: {s.ipAddress || 'local'} Â· Started {formatDate(s.createdAt)}</p>
              </div>
            ))}
          </Card>
        </div>
      )}

      {tab === 'AUDIT' && (
        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-semibold">Tenant Security & Operations Audit Trail</h2>
          <div className="space-y-2 max-h-96 overflow-y-auto text-xs">
            {(auditLogs || []).map((a) => (
              <div key={a.id} className="flex flex-wrap justify-between rounded-lg border border-border p-2.5 gap-2">
                <span className="font-mono font-semibold">{a.action}</span>
                <span className="text-muted-foreground">{a.entityType} Â· {formatDate(a.createdAt)}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Modal open={roleModalOpen} onClose={() => setRoleModalOpen(false)} title="Create Custom RBAC Role" maxWidth="max-w-xl">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Input value={newRoleName} onChange={(e) => setNewRoleName(e.target.value)} placeholder="Role Name (e.g. Regional Auditor) *" />
            <Select value={newRoleScope} onChange={(e) => setNewRoleScope(e.target.value)}>
              <option value="ALL">Scope: All Organization Records</option>
              <option value="BRANCH">Scope: Branch Records</option>
              <option value="DEPARTMENT">Scope: Department Records</option>
              <option value="OWN">Scope: Own Records Only</option>
            </Select>
          </div>
          <div className="max-h-56 overflow-y-auto grid grid-cols-2 gap-1.5 border border-border rounded-lg p-3 text-xs">
            {(rolesData?.permissions || []).map((p) => (
              <label key={p.key} className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedPerms.includes(p.key)}
                  onChange={(e) => {
                    if (e.target.checked) setSelectedPerms((prev) => [...prev, p.key]);
                    else setSelectedPerms((prev) => prev.filter((k) => k !== p.key));
                  }}
                />
                <span className="font-mono text-[11px]">{p.key}</span>
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRoleModalOpen(false)}>Cancel</Button>
            <Button onClick={() => createRoleMutation.mutate()} disabled={!newRoleName || selectedPerms.length === 0}>
              Save Custom Role
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        title="Create Team User Account"
        description="Provision a login directly (verified immediately) or attach an existing ZYRA CRM user to this organization."
      >
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium">Full Name *</label>
            <Input
              value={newUserName}
              onChange={(e) => setNewUserName(e.target.value)}
              placeholder="e.g. Priya Verma"
              className="mt-1"
            />
          </div>
          <div>
            <label className="text-xs font-medium">Work Email *</label>
            <Input
              type="email"
              value={newUserEmail}
              onChange={(e) => setNewUserEmail(e.target.value)}
              placeholder="priya@company.com"
              className="mt-1"
            />
          </div>
          <div>
            <label className="text-xs font-medium">Initial Password (min 8 chars for new users) *</label>
            <PasswordInput
              value={newUserPass}
              onChange={(e) => setNewUserPass(e.target.value)}
              placeholder="At least 8 characters"
              className="mt-1"
            />
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <div>
              <label className="text-xs font-medium">Workspace Role</label>
              <Select value={newUserRoleId} onChange={(e) => setNewUserRoleId(e.target.value)} className="mt-1">
                <option value="">Employee (Default)</option>
                {(rolesData?.roles || [])
                  .filter((r) => r.code !== 'PLATFORM_SUPER_ADMIN')
                  .map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium">Branch</label>
              <Select value={newUserBranchId} onChange={(e) => setNewUserBranchId(e.target.value)} className="mt-1">
                <option value="">Default / None</option>
                {(org?.branches || []).map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium">Department</label>
              <Select value={newUserDeptId} onChange={(e) => setNewUserDeptId(e.target.value)} className="mt-1">
                <option value="">Default / None</option>
                {(org?.departments || []).map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </Select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={newUserSendMail}
              onChange={(e) => setNewUserSendMail(e.target.checked)}
            />
            Send welcome notification email (via configured Global / Org Mail Relay)
          </label>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => setUserModalOpen(false)}>Cancel</Button>
            <Button
              onClick={() => createUserMutation.mutate()}
              disabled={!newUserEmail.trim() || (!newUserName.trim() && !newUserPass) || createUserMutation.isPending}
            >
              {createUserMutation.isPending ? 'Creating...' : 'Create User Account'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(editingDept)}
        onClose={() => setEditingDept(null)}
        title={`Configure Side Menus â€” ${editingDept?.name || ''}`}
        description="Control which CRM modules appear in the left sidebar for users assigned to this department."
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Quick Department Presets
            </p>
            <div className="flex flex-wrap gap-1.5">
              {DEPARTMENT_MODULE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    if (preset.modules === null) {
                      setDeptInheritAll(true);
                      setDeptSelectedModules(CRM_SIDEBAR_MODULES.map((m) => m.key));
                    } else {
                      setDeptInheritAll(false);
                      setDeptSelectedModules([...preset.modules]);
                    }
                  }}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    (preset.modules === null && deptInheritAll) ||
                    (preset.modules !== null &&
                      !deptInheritAll &&
                      preset.modules.length === deptSelectedModules.length &&
                      preset.modules.every((k) => deptSelectedModules.includes(k)))
                      ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                      : 'border-border bg-background hover:border-[#FF6B00]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 rounded-lg border border-border p-3 text-xs cursor-pointer hover:border-[#FF6B00]">
            <input
              type="checkbox"
              checked={deptInheritAll}
              onChange={(e) => {
                setDeptInheritAll(e.target.checked);
                if (!e.target.checked && deptSelectedModules.length === 0) {
                  setDeptSelectedModules(['dashboard', 'tasks', 'calendar']);
                }
              }}
            />
            <div>
              <p className="font-semibold">Show All Organization Menus (Default / Inherit)</p>
              <p className="text-[11px] text-muted-foreground">
                Uncheck to restrict this department&apos;s sidebar to only the selected modules below.
              </p>
            </div>
          </label>

          {!deptInheritAll && (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Selected Sidebar Modules ({deptSelectedModules.length} of {CRM_SIDEBAR_MODULES.length})
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-60 overflow-y-auto rounded-lg border border-border p-2.5 text-xs">
                {CRM_SIDEBAR_MODULES.map((mod) => {
                  const checked = deptSelectedModules.includes(mod.key);
                  return (
                    <label
                      key={mod.key}
                      className="flex items-center gap-2 rounded-md p-1.5 hover:bg-muted cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setDeptSelectedModules((prev) => Array.from(new Set([...prev, mod.key])));
                          } else {
                            setDeptSelectedModules((prev) => prev.filter((k) => k !== mod.key));
                          }
                        }}
                      />
                      <span className="truncate font-medium">{mod.label}</span>
                      <span className="ml-auto text-[10px] text-muted-foreground">{mod.group}</span>
                    </label>
                  );
                })}
              </div>
              {deptSelectedModules.length === 0 && (
                <p className="text-xs text-[#FF6B00] font-medium">
                  Select at least 1 sidebar module, or check &ldquo;Show All Organization Menus&rdquo;.
                </p>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => setEditingDept(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => updateDeptModulesMutation.mutate()}
              disabled={(!deptInheritAll && deptSelectedModules.length === 0) || updateDeptModulesMutation.isPending}
            >
              {updateDeptModulesMutation.isPending ? 'Saving...' : 'Save Side Menus'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
