'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, CheckCircle2, Kanban, List, Plus, GanttChart } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, Input, Modal, PageHeader, Select, Skeleton, Textarea } from '@/components/ui/primitives';
import { formatDate } from '@/lib/utils';

interface TaskRow {
  id: string;
  title: string;
  description?: string;
  priority: string;
  status: string;
  dueDate?: string;
  assignedToUser?: { fullName: string };
  customer?: { name: string };
}

const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'] as const;

export default function TasksPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [view, setView] = useState<'LIST' | 'KANBAN' | 'TIMELINE' | 'WORKLOAD'>('LIST');
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [dueDate, setDueDate] = useState('');

  const { data: tasks, isLoading } = useQuery({
    queryKey: ['tasks', activeOrgId],
    queryFn: () => apiRequest<TaskRow[]>('/tasks'),
    enabled: Boolean(activeOrgId),
  });

  const { data: workload } = useQuery({
    queryKey: ['tasks-workload', activeOrgId],
    queryFn: () => apiRequest<Array<{ userId: string; fullName: string; openCount: number; completedCount: number; overdueCount: number }>>('/tasks/workload'),
    enabled: Boolean(activeOrgId) && view === 'WORKLOAD',
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest('/tasks', {
        method: 'POST',
        body: JSON.stringify({ title, description, priority, dueDate: dueDate || null }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast.success('Task created');
      setTitle('');
      setDescription('');
      setModalOpen(false);
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiRequest(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast.success('Task updated');
    },
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tasks & Team Productivity"
        subtitle="Coordinate projects, dependencies, deadlines, and employee workloads."
        actions={
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> New Task
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'LIST' as const, label: 'List', icon: <List className="h-3.5 w-3.5" /> },
          { id: 'KANBAN' as const, label: 'Kanban', icon: <Kanban className="h-3.5 w-3.5" /> },
          { id: 'TIMELINE' as const, label: 'Timeline / Calendar', icon: <GanttChart className="h-3.5 w-3.5" /> },
          { id: 'WORKLOAD' as const, label: 'Team Workload', icon: <Calendar className="h-3.5 w-3.5" /> },
        ].map((t) => (
          <Button key={t.id} variant={view === t.id ? 'primary' : 'outline'} size="sm" onClick={() => setView(t.id)}>
            {t.icon} {t.label}
          </Button>
        ))}
      </div>

      {isLoading ? (
        <Skeleton className="h-72 w-full" />
      ) : view === 'LIST' ? (
        <Card className="divide-y divide-border">
          {(tasks || []).map((t) => (
            <div key={t.id} className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p className="text-sm font-medium">{t.title}</p>
                <p className="text-xs text-muted-foreground">
                  {t.assignedToUser?.fullName || 'Unassigned'} · Due {formatDate(t.dueDate)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={t.priority === 'URGENT' || t.priority === 'HIGH' ? 'danger' : 'neutral'}>{t.priority}</Badge>
                <Select
                  value={t.status}
                  onChange={(e) => statusMutation.mutate({ id: t.id, status: e.target.value })}
                  className="h-8 w-36 text-xs"
                >
                  {TASK_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </Select>
                {t.status !== 'DONE' && (
                  <Button size="sm" variant="outline" onClick={() => statusMutation.mutate({ id: t.id, status: 'DONE' })}>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                  </Button>
                )}
              </div>
            </div>
          ))}
        </Card>
      ) : view === 'KANBAN' ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {TASK_STATUSES.map((col) => (
            <div key={col} className="w-72 shrink-0 rounded-xl border border-border bg-muted/40 p-3 space-y-2.5">
              <p className="text-xs font-semibold">{col}</p>
              {(tasks || [])
                .filter((t) => t.status === col)
                .map((t) => (
                  <Card key={t.id} className="p-3 space-y-2">
                    <p className="text-xs font-semibold">{t.title}</p>
                    <div className="flex justify-between text-[11px] text-muted-foreground">
                      <span>{t.priority}</span>
                      <span>{formatDate(t.dueDate)}</span>
                    </div>
                  </Card>
                ))}
            </div>
          ))}
        </div>
      ) : view === 'TIMELINE' ? (
        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-semibold">Chronological Task Schedule</h2>
          {(tasks || []).map((t) => (
            <div key={t.id} className="flex items-center gap-4 text-xs border-l-2 border-[#4F46E5] pl-3 py-1">
              <span className="w-28 shrink-0 font-mono text-muted-foreground">{formatDate(t.dueDate)}</span>
              <span className="font-medium flex-1">{t.title}</span>
              <Badge>{t.status}</Badge>
            </div>
          ))}
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(workload || []).map((w) => (
            <Card key={w.userId} className="p-4 space-y-2">
              <p className="text-sm font-semibold">{w.fullName}</p>
              <div className="flex justify-between text-xs">
                <span>Open: {w.openCount}</span>
                <span>Done: {w.completedCount}</span>
                <span className="text-red-600">Overdue: {w.overdueCount}</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Task">
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium">Title *</label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-medium">Priority</label>
              <Select value={priority} onChange={(e) => setPriority(e.target.value)} className="mt-1">
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="URGENT">URGENT</option>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium">Due Date</label>
              <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="mt-1" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium">Description</label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={() => createMutation.mutate()} disabled={!title}>Save Task</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

