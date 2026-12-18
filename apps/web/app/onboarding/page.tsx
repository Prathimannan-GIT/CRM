'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { INDUSTRY_DNA_PACKS } from '@zyra/shared-types';
import { ZyraLogo } from '@/components/brand/zyra-logo';
import { Button, Card, Input, Select, Badge } from '@/components/ui/primitives';
import { apiRequest, ApiError } from '@/lib/api-client';
import { OrgSummary, useAuthStore } from '@/store/auth.store';

export default function OnboardingPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { accessToken, organizations, setOrganizations, setActiveOrgId } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'CREATE' | 'JOIN'>('CREATE');
  const [inviteToken, setInviteToken] = useState('');

  useEffect(() => {
    if (!accessToken) {
      router.replace('/login');
    }
  }, [accessToken, router]);

  const [name, setName] = useState('');
  const [industryCode, setIndustryCode] = useState('IT_SOFTWARE');
  const [companySize, setCompanySize] = useState<'1-10' | '11-50' | '51-200' | '201-1000' | '1000+'>('11-50');
  const [country, setCountry] = useState('United States');
  const [timezone, setTimezone] = useState('America/New_York');
  const [currencyCode, setCurrencyCode] = useState('USD');
  const [departmentsRaw, setDepartmentsRaw] = useState('Sales, Customer Success, Finance');
  const [inviteEmail, setInviteEmail] = useState('');

  const selectedPack = INDUSTRY_DNA_PACKS.find((p) => p.code === industryCode) || INDUSTRY_DNA_PACKS[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      toast.error('Company name must be at least 2 characters');
      return;
    }

    const inviteEmails = inviteEmail
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .map((email) => ({ email, roleCode: 'EMPLOYEE' }));

    for (const inv of inviteEmails) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inv.email)) {
        toast.error(`Invalid team member email: ${inv.email}`);
        return;
      }
    }

    setLoading(true);
    try {
      const departments = departmentsRaw
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length >= 2);

      const created = await apiRequest<{ id: string }>('/organizations', {
        method: 'POST',
        skipOrgHeader: true,
        body: JSON.stringify({
          name: trimmedName,
          industryCode,
          companySize,
          country: country.trim() || 'United States',
          timezone,
          currencyCode,
          departments: departments.length ? departments : ['Operations'],
          inviteEmails,
        }),
      });

      const me = await apiRequest<{ organizations: OrgSummary[] }>('/auth/me', { skipOrgHeader: true });
      setOrganizations(me.organizations || []);
      setActiveOrgId(created.id);
      queryClient.invalidateQueries();
      toast.success('Organization workspace generated with Industry DNA!');
      router.push('/dashboard');
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.errors?.[0]?.message || err.message
          : 'Onboarding failed';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = inviteToken.trim();
    if (!token) {
      toast.error('Please enter your invitation token');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ organizationId: string }>('/organizations/invitations/accept', {
        method: 'POST',
        skipOrgHeader: true,
        body: JSON.stringify({ token }),
      });
      const me = await apiRequest<{ organizations: OrgSummary[] }>('/auth/me', { skipOrgHeader: true });
      setOrganizations(me.organizations || []);
      if (res.organizationId) {
        setActiveOrgId(res.organizationId);
      }
      queryClient.invalidateQueries();
      toast.success('Joined organization workspace!');
      router.push('/dashboard');
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.errors?.[0]?.message || err.message
          : 'Unable to accept invitation';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  if (!accessToken) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#FAF9F7] dark:bg-[#141619] px-4 py-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <ZyraLogo size="md" showTagline />
          <div className="flex items-center gap-2">
            {organizations.length > 0 && (
              <Link href="/dashboard">
                <Button variant="outline" size="sm">
                  Back to Dashboard
                </Button>
              </Link>
            )}
            <Badge variant="violet">Workspace Onboarding</Badge>
          </div>
        </div>

        <Card className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-semibold">
                {mode === 'CREATE' ? 'Configure Your Organization Workspace' : 'Join an Existing Workspace'}
              </h1>
              <p className="mt-1 text-xs text-muted-foreground">
                {mode === 'CREATE'
                  ? 'Zyra Industry DNA automatically provisions pipelines, custom fields, modules, workflows, and executive widgets tailored to your industry.'
                  : 'Paste the invitation token sent by your organization administrator.'}
              </p>
            </div>
            <div className="flex rounded-lg border border-border p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setMode('CREATE')}
                className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                  mode === 'CREATE' ? 'bg-[#FF6B00] text-[#FAF9F7]' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Create Workspace
              </button>
              <button
                type="button"
                onClick={() => setMode('JOIN')}
                className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                  mode === 'JOIN' ? 'bg-[#FF6B00] text-[#FAF9F7]' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Join with Invite
              </button>
            </div>
          </div>

          {mode === 'JOIN' ? (
            <form onSubmit={handleJoinWorkspace} className="mt-6 space-y-4">
              <div>
                <label className="text-xs font-medium">Invitation Token *</label>
                <Input
                  required
                  value={inviteToken}
                  onChange={(e) => setInviteToken(e.target.value)}
                  placeholder="Paste workspace invitation token"
                  className="mt-1 font-mono text-xs"
                />
              </div>
              <div className="flex justify-end">
                <Button type="submit" size="lg" disabled={loading}>
                  {loading ? 'Joining Workspace...' : 'Accept Invitation & Launch Dashboard'}
                </Button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium">Company Name *</label>
                <Input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Acme Technologies Inc."
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-xs font-medium">Company Size</label>
                <Select
                  value={companySize}
                  onChange={(e) => setCompanySize(e.target.value as typeof companySize)}
                  className="mt-1"
                >
                  <option value="1-10">1-10 employees</option>
                  <option value="11-50">11-50 employees</option>
                  <option value="51-200">51-200 employees</option>
                  <option value="201-1000">201-1000 employees</option>
                  <option value="1000+">1000+ employees</option>
                </Select>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium">Industry DNA Selection *</label>
              <Select
                value={industryCode}
                onChange={(e) => setIndustryCode(e.target.value)}
                className="mt-1"
              >
                {INDUSTRY_DNA_PACKS.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.name}
                  </option>
                ))}
              </Select>
              <div className="mt-2 rounded-lg border border-border bg-muted/50 p-3 text-xs">
                <p className="font-medium text-foreground">{selectedPack.description}</p>
                <p className="mt-1 text-muted-foreground">
                  Terminology: {selectedPack.terminology.leadLabel} → {selectedPack.terminology.customerLabel} →{' '}
                  {selectedPack.terminology.dealLabel} · Stages: {selectedPack.pipelineStages.map((s) => s.name).join(' → ')}
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="text-xs font-medium">Country</label>
                <Input value={country} onChange={(e) => setCountry(e.target.value)} className="mt-1" />
              </div>
              <div>
                <label className="text-xs font-medium">Timezone</label>
                <Select value={timezone} onChange={(e) => setTimezone(e.target.value)} className="mt-1">
                  <option value="America/New_York">America/New_York</option>
                  <option value="Europe/London">Europe/London</option>
                  <option value="Asia/Kolkata">Asia/Kolkata</option>
                  <option value="Asia/Dubai">Asia/Dubai</option>
                  <option value="Asia/Singapore">Asia/Singapore</option>
                  <option value="UTC">UTC</option>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium">Currency</label>
                <Select value={currencyCode} onChange={(e) => setCurrencyCode(e.target.value)} className="mt-1">
                  <option value="USD">USD ($)</option>
                  <option value="INR">INR (₹)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="AED">AED</option>
                  <option value="SGD">SGD</option>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium">Initial Departments (comma separated)</label>
                <Input value={departmentsRaw} onChange={(e) => setDepartmentsRaw(e.target.value)} className="mt-1" />
              </div>
              <div>
                <label className="text-xs font-medium">Invite First Team Member (optional)</label>
                <Input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="teammate@company.com"
                  className="mt-1"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="submit" size="lg" disabled={loading}>
                {loading ? 'Provisioning Workspace...' : 'Generate Workspace & Launch Dashboard'}
              </Button>
            </div>
          </form>
          )}
        </Card>
      </div>
    </div>
  );
}

