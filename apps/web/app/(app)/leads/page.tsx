'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowRightLeft,
  Download,
  Kanban,
  List,
  Plus,
  Search,
  Table2,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { createLeadSchema } from '@zyra/validation';
import { apiRequest, apiRequestWithMeta, ApiError } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  Textarea,
} from '@/components/ui/primitives';
import { downloadCsv, formatCurrency, formatDate } from '@/lib/utils';

type LeadForm = z.infer<typeof createLeadSchema>;

interface LeadRecord {
  id: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  companyName?: string;
  statusCode: string;
  estimatedValue: string | number;
  createdAt: string;
  assignedToUser?: { id: string; fullName: string };
  scores?: Array<{ score: number; grade: string }>;
}

const LEAD_STATUSES = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'CONVERTED', 'LOST'] as const;

export default function LeadsPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [view, setView] = useState<'TABLE' | 'KANBAN' | 'LIST'>('TABLE');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [csvText, setCsvText] = useState('firstName,lastName,email,companyName,estimatedValue\nElena,Brooks,elena@example.com,Nova Labs,18000');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeLead, setActiveLead] = useState<LeadRecord | null>(null);
  const [noteText, setNoteText] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['leads', activeOrgId, search, statusFilter],
    queryFn: () =>
      apiRequestWithMeta<LeadRecord[]>(
        `/leads?search=${encodeURIComponent(search)}&statusCode=${encodeURIComponent(statusFilter)}&limit=100`,
      ),
    enabled: Boolean(activeOrgId),
  });

  const leads = data?.data || [];

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<LeadForm>({
    resolver: zodResolver(createLeadSchema),
    defaultValues: { statusCode: 'NEW', sourceName: 'Website', estimatedValue: 0 },
  });

  const createMutation = useMutation({
    mutationFn: (payload: LeadForm) =>
      apiRequest<{ lead: LeadRecord; duplicateWarnings: unknown[] }>('/leads', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      if (res.duplicateWarnings?.length) {
        toast.warning(`Lead created, but ${res.duplicateWarnings.length} potential duplicate(s) detected.`);
      } else {
        toast.success('Lead created successfully');
      }
      reset();
      setCreateOpen(false);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to create lead'),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, statusCode }: { id: string; statusCode: string }) =>
      apiRequest(`/leads/${id}`, { method: 'PATCH', body: JSON.stringify({ statusCode, markContacted: true }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast.success('Lead status updated');
    },
  });

  const convertMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/leads/${id}/convert`, {
        method: 'POST',
        body: JSON.stringify({ createOpportunity: true }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
      toast.success('Lead converted to Customer & Pipeline Opportunity!');
      setActiveLead(null);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Conversion failed'),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: () =>
      apiRequest('/leads/bulk', {
        method: 'POST',
        body: JSON.stringify({ ids: selectedIds, action: 'DELETE' }),
      }),
    onSuccess: () => {
      setSelectedIds([]);
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast.success('Selected leads archived');
    },
  });

  const importMutation = useMutation({
    mutationFn: async () => {
      const lines = csvText.trim().split(/\r?\n/);
      const headers = lines[0].split(',').map((h) => h.trim());
      const rows = lines.slice(1).map((line) => {
        const cols = line.split(',');
        const obj: Record<string, unknown> = {};
        headers.forEach((h, i) => {
          obj[h] = h === 'estimatedValue' ? Number(cols[i] || 0) : (cols[i] || '').trim();
        });
        return obj;
      });
      return apiRequest<{ createdCount: number; duplicateCount: number }>('/leads/import', {
        method: 'POST',
        body: JSON.stringify({ rows }),
      });
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast.success(`Imported ${res.createdCount} leads (${res.duplicateCount} duplicates skipped)`);
      setImportOpen(false);
    },
  });

  const addActivity = async () => {
    if (!activeLead || !noteText.trim()) return;
    await apiRequest(`/leads/${activeLead.id}/activities`, {
      method: 'POST',
      body: JSON.stringify({ activityType: 'NOTE', summary: noteText }),
    });
    setNoteText('');
    toast.success('Follow-up note logged');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Lead Management"
        subtitle="Capture, score, qualify, and convert prospects into long-term customer relationships."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
              <Upload className="h-3.5 w-3.5" /> Import CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => downloadCsv('zyra-leads.csv', leads as unknown as Record<string, unknown>[])}
            >
              <Download className="h-3.5 w-3.5" /> Export
            </Button>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New Lead
            </Button>
          </>
        }
      />

      <Card className="p-3.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, company..."
              className="pl-9"
            />
          </div>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-44">
            <option value="">All Statuses</option>
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
          {selectedIds.length > 0 && (
            <Button variant="danger" size="sm" onClick={() => bulkDeleteMutation.mutate()}>
              Archive ({selectedIds.length})
            </Button>
          )}
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-border p-1 bg-background self-start">
          {[
            { id: 'TABLE' as const, icon: <Table2 className="h-3.5 w-3.5" />, label: 'Table' },
            { id: 'KANBAN' as const, icon: <Kanban className="h-3.5 w-3.5" />, label: 'Kanban' },
            { id: 'LIST' as const, icon: <List className="h-3.5 w-3.5" />, label: 'List' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setView(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
                view === t.id ? 'bg-[#FF6B00] text-white' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </Card>

      {isLoading ? (
        <Skeleton className="h-72 w-full" />
      ) : leads.length === 0 ? (
        <EmptyState
          title="No leads found"
          description="Create your first lead or import a CSV batch to start tracking conversion velocity."
          action={<Button onClick={() => setCreateOpen(true)}>Create First Lead</Button>}
        />
      ) : view === 'TABLE' ? (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-muted/50 text-[11px] uppercase text-muted-foreground">
              <tr>
                <th className="p-3 w-8">
                  <input
                    type="checkbox"
                    checked={selectedIds.length === leads.length && leads.length > 0}
                    onChange={(e) => setSelectedIds(e.target.checked ? leads.map((l) => l.id) : [])}
                  />
                </th>
                <th className="p-3">Lead</th>
                <th className="p-3">Company</th>
                <th className="p-3">Status</th>
                <th className="p-3">Score</th>
                <th className="p-3">Est. Value</th>
                <th className="p-3">Owner</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {leads.map((lead) => {
                const sc = lead.scores?.[0];
                return (
                  <tr key={lead.id} className="hover:bg-muted/40">
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(lead.id)}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked ? [...prev, lead.id] : prev.filter((id) => id !== lead.id),
                          )
                        }
                      />
                    </td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => setActiveLead(lead)}
                        className="font-medium text-[#FF6B00] dark:text-[#FF8A2B] hover:underline text-left"
                      >
                        {lead.firstName} {lead.lastName}
                      </button>
                      <p className="text-muted-foreground">{lead.email || lead.phone || 'â€”'}</p>
                    </td>
                    <td className="p-3">{lead.companyName || 'â€”'}</td>
                    <td className="p-3">
                      <Select
                        value={lead.statusCode}
                        onChange={(e) => statusMutation.mutate({ id: lead.id, statusCode: e.target.value })}
                        className="h-7 text-xs w-36"
                      >
                        {LEAD_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </Select>
                    </td>
                    <td className="p-3">
                      <Badge variant={sc?.grade === 'A' ? 'success' : sc?.grade === 'B' ? 'info' : 'neutral'}>
                        {sc ? `${sc.score} (${sc.grade})` : 'â€”'}
                      </Badge>
                    </td>
                    <td className="p-3 tabular-nums font-medium">{formatCurrency(lead.estimatedValue)}</td>
                    <td className="p-3">{lead.assignedToUser?.fullName || 'Unassigned'}</td>
                    <td className="p-3 text-right">
                      {lead.statusCode !== 'CONVERTED' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => convertMutation.mutate(lead.id)}
                          disabled={convertMutation.isPending}
                        >
                          <ArrowRightLeft className="h-3 w-3" /> Convert
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      ) : view === 'KANBAN' ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {LEAD_STATUSES.map((col) => {
            const colLeads = leads.filter((l) => l.statusCode === col);
            return (
              <div
                key={col}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const leadId = e.dataTransfer.getData('text/plain');
                  if (leadId) statusMutation.mutate({ id: leadId, statusCode: col });
                }}
                className="w-72 shrink-0 rounded-xl border border-border bg-muted/40 p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">{col}</span>
                  <Badge>{colLeads.length}</Badge>
                </div>
                {colLeads.map((lead) => (
                  <Card
                    key={lead.id}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData('text/plain', lead.id)}
                    className="p-3 cursor-grab active:cursor-grabbing"
                  >
                    <p className="text-xs font-semibold">
                      {lead.firstName} {lead.lastName}
                    </p>
                    <p className="text-[11px] text-muted-foreground">{lead.companyName || lead.email}</p>
                    <div className="mt-2 flex items-center justify-between text-[11px]">
                      <span className="font-medium tabular-nums">{formatCurrency(lead.estimatedValue)}</span>
                      <button
                        type="button"
                        onClick={() => setActiveLead(lead)}
                        className="text-[#FF6B00] dark:text-[#FF8A2B] hover:underline"
                      >
                        Details
                      </button>
                    </div>
                  </Card>
                ))}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2.5">
          {leads.map((lead) => (
            <Card key={lead.id} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">
                  {lead.firstName} {lead.lastName} Â· <span className="text-muted-foreground font-normal">{lead.companyName}</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {lead.email} Â· Created {formatDate(lead.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="primary">{lead.statusCode}</Badge>
                <span className="text-sm font-medium tabular-nums">{formatCurrency(lead.estimatedValue)}</span>
                <Button variant="outline" size="sm" onClick={() => setActiveLead(lead)}>
                  Inspect
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create Lead Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create New Lead">
        <form onSubmit={handleSubmit((v) => createMutation.mutate(v))} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium">First Name *</label>
              <Input {...register('firstName')} className="mt-1" />
              {errors.firstName && <p className="text-xs text-[#E05A00] mt-1">{errors.firstName.message}</p>}
            </div>
            <div>
              <label className="text-xs font-medium">Last Name</label>
              <Input {...register('lastName')} className="mt-1" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium">Email</label>
              <Input type="email" {...register('email')} className="mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium">Phone</label>
              <Input {...register('phone')} className="mt-1" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium">Company</label>
              <Input {...register('companyName')} className="mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium">Estimated Value</label>
              <Input type="number" step="0.01" {...register('estimatedValue')} className="mt-1" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium">Source</label>
            <Input {...register('sourceName')} className="mt-1" />
          </div>
          <div>
            <label className="text-xs font-medium">Notes</label>
            <Textarea {...register('notes')} className="mt-1" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Saving...' : 'Save Lead'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Import Modal */}
      <Modal open={importOpen} onClose={() => setImportOpen(false)} title="Import Leads from CSV">
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Paste CSV with headers: <code>firstName,lastName,email,companyName,estimatedValue</code>. Duplicates are automatically skipped.
          </p>
          <Textarea value={csvText} onChange={(e) => setCsvText(e.target.value)} className="font-mono text-xs min-h-[140px]" />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setImportOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => importMutation.mutate()} disabled={importMutation.isPending}>
              Run Import
            </Button>
          </div>
        </div>
      </Modal>

      {/* Lead Detail & Convert Modal */}
      <Modal
        open={Boolean(activeLead)}
        onClose={() => setActiveLead(null)}
        title={activeLead ? `${activeLead.firstName} ${activeLead.lastName}` : 'Lead'}
        description={activeLead?.companyName || activeLead?.email}
      >
        {activeLead && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3">
              <div>
                <p className="font-medium">Status: {activeLead.statusCode}</p>
                <p className="text-muted-foreground">Estimated Value: {formatCurrency(activeLead.estimatedValue)}</p>
              </div>
              {activeLead.statusCode !== 'CONVERTED' && (
                <Button size="sm" onClick={() => convertMutation.mutate(activeLead.id)}>
                  Convert to Customer & Deal
                </Button>
              )}
            </div>
            <div className="space-y-2">
              <label className="font-medium">Log Follow-up Activity</label>
              <Textarea
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Call outcome or follow-up summary..."
              />
              <Button size="sm" variant="outline" onClick={addActivity}>
                Log Note
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

