'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, CheckCircle2, GanttChart, Kanban, List, MessageSquare, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest, ApiError } from '@/lib/api-client';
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
  assignedToUserId?: string;
  assignedToUser?: { id: string; fullName: string };
  customer?: { name: string };
  project?: { name: string };
  comments?: Array<{ id: string; body: string; createdAt: string }>;
}

const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'] as const;

export default function TasksPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [view, setView] = useState<'LIST' | 'KANBAN' | 'TIMELINE' | 'WORKLOAD'>('LIST');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [dueDate, setDueDate] = useState('');
  const [assignedToUserId, setAssignedToUserId] = useState('');
  const [commentBody, setCommentBody] = useState('');

  const { data: tasks, isLoading } = useQuery({
    queryKey: ['tasks', activeOrgId],
    queryFn: () => apiRequest<TaskRow[]>('/tasks'),
    enabled: Boolean(activeOrgId),
  });

  const { data: workload } = useQuery({
    queryKey: ['tasks-workload', activeOrgId],
    queryFn: () => apiRequest<Array<{ userId: string; fullName: string; openCount: number; completedCount: number; overdueCount: number }>>('/tasks/workload'),
    enabled: Boolean(activeOrgId),
    retry: false,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest('/tasks', {
        method: 'POST',
        body: JSON.stringify({
          title,
          description,
          priority,
          dueDate: dueDate || null,
          assignedToUserId: assignedToUserId || undefined,
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['tasks-workload'] });
      toast.success('Task created');
      setTitle('');
      setDescription('');
      setAssignedToUserId('');
      setModalOpen(false);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to create task'),
  });

  const assignMutation = useMutation({
    mutationFn: ({ id, userId }: { id: string; userId: string }) =>
      apiRequest(`/tasks/${id}/assign`, { method: 'POST', body: JSON.stringify({ assignedToUserId: userId }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['tasks-workload'] });
      toast.success('Task reassigned');
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to assign task'),
  });

  const commentMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: string }) =>
      apiRequest(`/tasks/${id}/comments`, { method: 'POST', body: JSON.stringify({ body }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setCommentBody('');
      toast.success('Comment added');
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to add comment'),
  });

  const activeTask = (tasks || []).find((t) => t.id === selectedTaskId) || null;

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
                <button
                  type="button"
                  onClick={() => setSelectedTaskId(t.id)}
                  className="text-left text-sm font-medium hover:text-[#FF6B00] transition-colors"
                >
                  {t.title}
                </button>
                <p className="text-xs text-muted-foreground">
                  {t.assignedToUser?.fullName || 'Unassigned'} Â· Due {formatDate(t.dueDate)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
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
                <Button size="sm" variant="outline" onClick={() => setSelectedTaskId(t.id)}>
                  <MessageSquare className="h-3.5 w-3.5" /> {t.comments?.length || 0}
                </Button>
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
                    <button
                      type="button"
                      onClick={() => setSelectedTaskId(t.id)}
                      className="text-left text-xs font-semibold hover:text-[#FF6B00]"
                    >
                      {t.title}
                    </button>
                    <div className="flex justify-between text-[11px] text-muted-foreground">
                      <span>{t.priority} Â· {t.assignedToUser?.fullName || 'Unassigned'}</span>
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
            <div key={t.id} className="flex items-center gap-4 text-xs border-l-2 border-[#FF6B00] pl-3 py-1">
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
                <span className="text-[#E05A00]">Overdue: {w.overdueCount}</span>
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
          {workload && workload.length > 0 && (
            <div>
              <label className="text-xs font-medium">Assign To</label>
              <Select value={assignedToUserId} onChange={(e) => setAssignedToUserId(e.target.value)} className="mt-1">
                <option value="">Assign to myself (Default)</option>
                {workload.map((m) => (
                  <option key={m.userId} value={m.userId}>{m.fullName} ({m.openCount} open)</option>
                ))}
              </Select>
            </div>
          )}
          <div>
            <label className="text-xs font-medium">Description</label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={() => createMutation.mutate()} disabled={!title || createMutation.isPending}>Save Task</Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(activeTask)}
        onClose={() => setSelectedTaskId(null)}
        title={activeTask ? activeTask.title : 'Task Details'}
      >
        {activeTask && (
          <div className="space-y-4">
            <div className="grid gap-2 sm:grid-cols-2 text-xs">
              <div>
                <label className="font-medium text-muted-foreground">Status</label>
                <Select
                  value={activeTask.status}
                  onChange={(e) => statusMutation.mutate({ id: activeTask.id, status: e.target.value })}
                  className="mt-1"
                >
                  {TASK_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </Select>
              </div>
              {workload && workload.length > 0 && (
                <div>
                  <label className="font-medium text-muted-foreground">Assignee</label>
                  <Select
                    value={activeTask.assignedToUser?.id || activeTask.assignedToUserId || ''}
                    onChange={(e) => assignMutation.mutate({ id: activeTask.id, userId: e.target.value })}
                    className="mt-1"
                  >
                    <option value="" disabled>Select assignee...</option>
                    {workload.map((m) => (
                      <option key={m.userId} value={m.userId}>{m.fullName}</option>
                    ))}
                  </Select>
                </div>
              )}
            </div>
            {activeTask.description && (
              <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs whitespace-pre-wrap">
                {activeTask.description}
              </div>
            )}
            <div className="space-y-2 max-h-48 overflow-y-auto">
              <p className="text-xs font-semibold">Task Comments</p>
              {(activeTask.comments || []).length === 0 ? (
                <p className="text-xs text-muted-foreground">No comments on this task yet.</p>
              ) : (
                (activeTask.comments || []).map((c) => (
                  <div key={c.id} className="rounded-lg border border-border p-2.5 text-xs">
                    <p className="text-[11px] text-muted-foreground mb-0.5">{formatDate(c.createdAt)}</p>
                    <p>{c.body}</p>
                  </div>
                ))
              )}
            </div>
            <div className="space-y-2 border-t border-border pt-3">
              <Textarea
                rows={2}
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder="Add progress note or team handoff comment..."
              />
              <div className="flex justify-end">
                <Button
                  size="sm"
                  disabled={!commentBody.trim() || commentMutation.isPending}
                  onClick={() => commentMutation.mutate({ id: activeTask.id, body: commentBody.trim() })}
                >
                  Post Comment
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

