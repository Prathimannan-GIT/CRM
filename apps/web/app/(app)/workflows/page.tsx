'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, Play, Plus, Power, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, Input, Modal, PageHeader, Select } from '@/components/ui/primitives';
import { formatDate } from '@/lib/utils';

interface WorkflowRow {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
  currentVersion: number;
  triggerType: string;
  entityType: string;
  conditions: Array<{ field: string; operator: string; value: string }>;
  actions: Array<{ actionType: string; configJson: Record<string, unknown> }>;
  versions: Array<{ id: string; version: number; changeNote?: string; createdAt: string }>;
  _count?: { executions: number };
}

export default function WorkflowsPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [triggerType, setTriggerType] = useState('RECORD_CREATED');
  const [actionType, setActionType] = useState('CREATE_TASK');
  const [actionTitle, setActionTitle] = useState('Follow up within 24 hours');
  const [actionEmailTo, setActionEmailTo] = useState('');
  const [execTarget, setExecTarget] = useState<WorkflowRow | null>(null);
  const [execLogs, setExecLogs] = useState<Array<{ id: string; status: string; isTestMode: boolean; startedAt: string; logs: Array<{ stepName: string; message: string }> }>>([]);
  const [replayResult, setReplayResult] = useState<{
    workflowName: string;
    events: Array<{ stepIndex: number; stepName: string; beforeJson: unknown; afterJson: unknown; outcome: string }>;
  } | null>(null);

  const { data: workflows } = useQuery({
    queryKey: ['workflows', activeOrgId],
    queryFn: () => apiRequest<WorkflowRow[]>('/workflows'),
    enabled: Boolean(activeOrgId),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest('/workflows', {
        method: 'POST',
        body: JSON.stringify({
          name,
          triggerType,
          entityType: 'LEAD',
          conditionLogic: 'AND',
          conditions: [{ field: 'estimatedValue', operator: 'GREATER_THAN', value: '5000' }],
          actions: [{ type: actionType, config: { title: actionTitle, body: actionTitle, ...(actionEmailTo ? { to: actionEmailTo } : {}) } }],
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workflows'] });
      toast.success('Workflow created');
      setName('');
      setModalOpen(false);
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      apiRequest(`/workflows/${id}/${active ? 'activate' : 'deactivate'}`, { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workflows'] });
      toast.success('Workflow status updated');
    },
  });

  const testMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/workflows/${id}/test`, {
        method: 'POST',
        body: JSON.stringify({ payload: { estimatedValue: 25000, statusCode: 'NEW' } }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workflows'] });
      toast.success('Workflow executed cleanly in Test Mode (no external side effects)');
    },
  });

  const replayTimeMachine = async (wf: WorkflowRow) => {
    const res = await apiRequest<{
      events: Array<{ stepIndex: number; stepName: string; beforeJson: unknown; afterJson: unknown; outcome: string }>;
    }>(`/workflows/${wf.id}/replay`, {
      method: 'POST',
      body: JSON.stringify({ sandboxMode: true }),
    });
    setReplayResult({ workflowName: wf.name, events: res.events });
  };

  const rollback = async (wfId: string, version: number) => {
    await apiRequest(`/workflows/${wfId}/rollback/${version}`, { method: 'POST' });
    queryClient.invalidateQueries({ queryKey: ['workflows'] });
    toast.success(`Rolled back workflow to v${version}`);
  };

  const viewExecutions = async (wf: WorkflowRow) => {
    const res = await apiRequest<Array<{ id: string; status: string; isTestMode: boolean; startedAt: string; logs: Array<{ stepName: string; message: string }> }>>(`/workflows/${wf.id}/executions`);
    setExecTarget(wf);
    setExecLogs(res);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workflow Automation & Time Machine"
        subtitle="Visual rule engine with loop protection, test mode, version history, and sandbox replay."
        actions={
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> New Workflow
          </Button>
        }
      />

      <div className="space-y-4">
        {(workflows || []).map((wf) => (
          <Card key={wf.id} className="p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold">{wf.name}</h2>
                  <Badge variant={wf.isActive ? 'success' : 'neutral'}>{wf.isActive ? 'ACTIVE' : 'PAUSED'}</Badge>
                  <Badge variant="violet">v{wf.currentVersion}</Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Trigger: {wf.triggerType} on {wf.entityType} · {wf._count?.executions || 0} execution(s)
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => toggleMutation.mutate({ id: wf.id, active: !wf.isActive })}>
                  <Power className="h-3.5 w-3.5" /> {wf.isActive ? 'Disable' : 'Activate'}
                </Button>
                <Button size="sm" variant="outline" onClick={() => testMutation.mutate(wf.id)}>
                  <Play className="h-3.5 w-3.5" /> Test Mode
                </Button>
                <Button size="sm" variant="outline" onClick={() => viewExecutions(wf)}>
                  Logs ({wf._count?.executions || 0})
                </Button>
                <Button size="sm" variant="secondary" onClick={() => replayTimeMachine(wf)}>
                  <Clock className="h-3.5 w-3.5" /> Time Machine Replay
                </Button>
              </div>
            </div>

            {wf.versions.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2 border-t border-border text-[11px]">
                <span className="text-muted-foreground">Versions:</span>
                {wf.versions.slice(0, 4).map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => rollback(wf.id, v.version)}
                    className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 hover:bg-muted"
                  >
                    <RotateCcw className="h-2.5 w-2.5" /> v{v.version} ({formatDate(v.createdAt)})
                  </button>
                ))}
              </div>
            )}
          </Card>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create No-Code Automation Workflow">
        <div className="space-y-3">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Workflow Name *" />
          <Select value={triggerType} onChange={(e) => setTriggerType(e.target.value)}>
            <option value="RECORD_CREATED">Record Created</option>
            <option value="STATUS_CHANGED">Status Changed</option>
            <option value="INVOICE_OVERDUE">Invoice Overdue</option>
            <option value="TICKET_CREATED">Support Ticket Created</option>
            <option value="PAYMENT_RECEIVED">Payment Received</option>
          </Select>
          <Select value={actionType} onChange={(e) => setActionType(e.target.value)}>
            <option value="CREATE_TASK">Create Task</option>
            <option value="SEND_NOTIFICATION">Send Notification</option>
            <option value="SEND_EMAIL">Send Email (SMTP)</option>
            <option value="CREATE_FOLLOW_UP">Create Follow-up</option>
          </Select>
          {actionType === 'SEND_EMAIL' && (
            <Input type="email" value={actionEmailTo} onChange={(e) => setActionEmailTo(e.target.value)} placeholder="Recipient Email (e.g. alerts@company.com)" />
          )}
          <Input value={actionTitle} onChange={(e) => setActionTitle(e.target.value)} placeholder="Task / Notification / Email Subject" />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={() => createMutation.mutate()} disabled={!name}>Save Workflow</Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(replayResult)}
        onClose={() => setReplayResult(null)}
        title={`Workflow Time Machine — ${replayResult?.workflowName || ''}`}
        description="Safe Sandbox Replay inspecting step-by-step before/after state transitions."
        maxWidth="max-w-2xl"
      >
        {replayResult && (
          <div className="space-y-3">
            {replayResult.events.map((ev) => (
              <div key={ev.stepIndex} className="rounded-lg border border-border p-3 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="font-semibold">Step {ev.stepIndex}: {ev.stepName}</span>
                  <Badge variant="violet">{ev.outcome}</Badge>
                </div>
                <div className="grid sm:grid-cols-2 gap-2 font-mono text-[10px]">
                  <div className="rounded bg-muted p-2">Before: {JSON.stringify(ev.beforeJson)}</div>
                  <div className="rounded bg-muted p-2">After: {JSON.stringify(ev.afterJson)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(execTarget)}
        onClose={() => setExecTarget(null)}
        title={`Execution Logs — ${execTarget?.name || ''}`}
        maxWidth="max-w-xl"
      >
        <div className="space-y-2.5 max-h-80 overflow-y-auto text-xs">
          {execLogs.length === 0 ? (
            <p className="text-muted-foreground text-center py-6">No executions yet. Click Test Mode to run one safely.</p>
          ) : (
            execLogs.map((ex) => (
              <div key={ex.id} className="rounded-lg border border-border p-3 space-y-1">
                <div className="flex justify-between">
                  <Badge variant={ex.status === 'FAILED' ? 'danger' : 'success'}>{ex.status}</Badge>
                  <span className="text-muted-foreground">{formatDate(ex.startedAt)}</span>
                </div>
                {ex.logs?.map((l, idx) => (
                  <p key={idx} className="text-[11px] text-muted-foreground">• {l.stepName}: {l.message}</p>
                ))}
              </div>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
}

