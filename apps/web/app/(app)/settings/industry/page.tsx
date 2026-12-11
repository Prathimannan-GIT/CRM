'use client';

import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Save } from 'lucide-react';
import { toast } from 'sonner';
import { INDUSTRY_DNA_PACKS } from '@zara/shared-types';
import { apiRequest } from '@/lib/api-client';
import { OrgSummary, useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, Input, PageHeader, Select } from '@/components/ui/primitives';

const ALL_MODULES = [
  'dashboard', 'leads', 'customers', 'sales', 'marketing', 'support', 'tasks',
  'finance', 'reports', 'calendar', 'documents', 'communications', 'inventory',
  'workflows', 'ai', 'integrations',
];

export default function IndustryDnaPage() {
  const { activeOrgId, setOrganizations } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: config } = useQuery({
    queryKey: ['industry-config', activeOrgId],
    queryFn: () =>
      apiRequest<{
        org: { industryCode: string };
        settings: { terminologyJson: Record<string, string>; enabledModulesJson: string[] };
        customFields: Array<{ id: string; entityType: string; key: string; label: string; fieldType: string }>;
      }>('/industry/configuration'),
    enabled: Boolean(activeOrgId),
  });

  const [industryCode, setIndustryCode] = useState('CUSTOM');
  const [leadLabel, setLeadLabel] = useState('Lead');
  const [customerLabel, setCustomerLabel] = useState('Customer');
  const [dealLabel, setDealLabel] = useState('Opportunity');
  const [enabledModules, setEnabledModules] = useState<string[]>(ALL_MODULES);

  const [cfEntity, setCfEntity] = useState('CUSTOMER');
  const [cfKey, setCfKey] = useState('');
  const [cfLabel, setCfLabel] = useState('');
  const [cfType, setCfType] = useState('TEXT');

  useEffect(() => {
    if (config) {
      setIndustryCode(config.org.industryCode || 'CUSTOM');
      setLeadLabel(config.settings?.terminologyJson?.leadLabel || 'Lead');
      setCustomerLabel(config.settings?.terminologyJson?.customerLabel || 'Customer');
      setDealLabel(config.settings?.terminologyJson?.dealLabel || 'Opportunity');
      if (Array.isArray(config.settings?.enabledModulesJson)) {
        setEnabledModules(config.settings.enabledModulesJson);
      }
    }
  }, [config]);

  const applyPackPreset = (code: string) => {
    setIndustryCode(code);
    const pack = INDUSTRY_DNA_PACKS.find((p) => p.code === code);
    if (pack) {
      setLeadLabel(pack.terminology.leadLabel);
      setCustomerLabel(pack.terminology.customerLabel);
      setDealLabel(pack.terminology.dealLabel);
      setEnabledModules(pack.enabledModules);
    }
  };

  const saveMutation = useMutation({
    mutationFn: () =>
      apiRequest('/industry/configuration', {
        method: 'PATCH',
        body: JSON.stringify({
          industryCode,
          terminology: { leadLabel, customerLabel, dealLabel },
          enabledModules,
        }),
      }),
    onSuccess: async () => {
      const me = await apiRequest<{ organizations: OrgSummary[] }>('/auth/me', { skipOrgHeader: true });
      setOrganizations(me.organizations || []);
      queryClient.invalidateQueries({ queryKey: ['industry-config'] });
      toast.success('Industry DNA configuration saved');
    },
  });

  const addFieldMutation = useMutation({
    mutationFn: () =>
      apiRequest('/industry/custom-fields', {
        method: 'POST',
        body: JSON.stringify({ entityType: cfEntity, key: cfKey || cfLabel, label: cfLabel, fieldType: cfType }),
      }),
    onSuccess: () => {
      setCfKey('');
      setCfLabel('');
      queryClient.invalidateQueries({ queryKey: ['industry-config'] });
      toast.success('Custom field added');
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Zara Industry DNA Configuration"
        subtitle="Tailor active modules, CRM terminology, and custom data fields to your exact industry workflow."
        actions={
          <Button size="sm" onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
            <Save className="h-3.5 w-3.5" /> Save Configuration
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5 space-y-4">
          <h2 className="text-sm font-semibold">Industry Template & Terminology</h2>
          <div>
            <label className="text-xs font-medium">Industry Pack</label>
            <Select value={industryCode} onChange={(e) => applyPackPreset(e.target.value)} className="mt-1">
              {INDUSTRY_DNA_PACKS.map((p) => (
                <option key={p.code} value={p.code}>{p.name}</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-xs font-medium">Lead Term</label>
              <Input value={leadLabel} onChange={(e) => setLeadLabel(e.target.value)} className="mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium">Customer Term</label>
              <Input value={customerLabel} onChange={(e) => setCustomerLabel(e.target.value)} className="mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium">Deal Term</label>
              <Input value={dealLabel} onChange={(e) => setDealLabel(e.target.value)} className="mt-1" />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium block mb-2">Active Workspace Modules</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              {ALL_MODULES.map((m) => {
                const checked = enabledModules.includes(m);
                return (
                  <label key={m} className="flex items-center gap-2 rounded border border-border px-2.5 py-1.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setEnabledModules((prev) =>
                          e.target.checked ? [...prev, m] : prev.filter((item) => item !== m),
                        )
                      }
                    />
                    <span className="capitalize">{m}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <h2 className="text-sm font-semibold">Custom Fields</h2>
          <div className="grid grid-cols-2 gap-2">
            <Select value={cfEntity} onChange={(e) => setCfEntity(e.target.value)}>
              <option value="CUSTOMER">Customer</option>
              <option value="LEAD">Lead</option>
              <option value="OPPORTUNITY">Opportunity</option>
              <option value="TICKET">Support Ticket</option>
            </Select>
            <Select value={cfType} onChange={(e) => setCfType(e.target.value)}>
              <option value="TEXT">Text</option>
              <option value="NUMBER">Number</option>
              <option value="DATE">Date</option>
              <option value="BOOLEAN">Boolean</option>
            </Select>
          </div>
          <div className="flex gap-2">
            <Input value={cfLabel} onChange={(e) => setCfLabel(e.target.value)} placeholder="Field Label (e.g. Site Code)" />
            <Button size="sm" onClick={() => addFieldMutation.mutate()} disabled={!cfLabel}>
              <Plus className="h-3.5 w-3.5" /> Add
            </Button>
          </div>

          <div className="space-y-2 pt-2">
            {(config?.customFields || []).map((f) => (
              <div key={f.id} className="flex items-center justify-between rounded-lg border border-border p-2.5 text-xs">
                <span>
                  <span className="font-semibold">{f.label}</span> <span className="text-muted-foreground font-mono">({f.key})</span>
                </span>
                <div className="flex gap-1.5">
                  <Badge>{f.entityType}</Badge>
                  <Badge variant="violet">{f.fieldType}</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

