'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { INDUSTRY_DNA_PACKS } from '@zara/shared-types';
import { ZaraLogo } from '@/components/brand/zara-logo';
import { Button, Card, Input, Select, Badge } from '@/components/ui/primitives';
import { apiRequest, ApiError } from '@/lib/api-client';
import { OrgSummary, useAuthStore } from '@/store/auth.store';

export default function OnboardingPage() {
  const router = useRouter();
  const { setOrganizations, setActiveOrgId } = useAuthStore();
  const [loading, setLoading] = useState(false);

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
    setLoading(true);
    try {
      const departments = departmentsRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const created = await apiRequest<{ id: string }>('/organizations', {
        method: 'POST',
        skipOrgHeader: true,
        body: JSON.stringify({
          name,
          industryCode,
          companySize,
          country,
          timezone,
          currencyCode,
          departments: departments.length ? departments : ['Operations'],
          inviteEmails: inviteEmail.trim()
            ? [{ email: inviteEmail.trim(), roleCode: 'EMPLOYEE' }]
            : [],
        }),
      });

      const me = await apiRequest<{ organizations: OrgSummary[] }>('/auth/me', { skipOrgHeader: true });
      setOrganizations(me.organizations || []);
      setActiveOrgId(created.id);
      toast.success('Organization workspace generated with Industry DNA!');
      router.push('/dashboard');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Onboarding failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 px-4 py-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <ZaraLogo size="md" showTagline />
          <Badge variant="violet">Workspace Onboarding</Badge>
        </div>

        <Card className="p-6 sm:p-8">
          <h1 className="text-xl font-semibold">Configure Your Organization Workspace</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Zara Industry DNA automatically provisions pipelines, custom fields, modules, workflows, and executive widgets tailored to your industry.
          </p>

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
        </Card>
      </div>
    </div>
  );
}

