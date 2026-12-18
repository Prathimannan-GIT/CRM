'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar as CalIcon, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, Input, Modal, PageHeader, Skeleton } from '@/components/ui/primitives';
import { formatDate } from '@/lib/utils';

export default function CalendarPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [viewMode, setViewMode] = useState<'DAY' | 'WEEK' | 'MONTH'>('MONTH');
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('Video Call');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');

  const { data: appointments, isLoading } = useQuery({
    queryKey: ['appointments', activeOrgId],
    queryFn: () =>
      apiRequest<Array<{ id: string; title: string; location?: string; startTime: string; endTime: string; status: string; customer?: { name: string } }>>(
        '/calendar/appointments',
      ),
    enabled: Boolean(activeOrgId),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest('/calendar/appointments', {
        method: 'POST',
        body: JSON.stringify({ title, location, startTime, endTime: endTime || startTime }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      toast.success('Appointment scheduled');
      setTitle('');
      setModalOpen(false);
    },
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Calendar & Appointments"
        subtitle="Schedule customer consultations, QBRs, and team meetings."
        actions={
          <>
            {(['DAY', 'WEEK', 'MONTH'] as const).map((m) => (
              <Button key={m} variant={viewMode === m ? 'secondary' : 'outline'} size="sm" onClick={() => setViewMode(m)}>
                {m}
              </Button>
            ))}
            <Button size="sm" onClick={() => setModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Schedule Appointment
            </Button>
          </>
        }
      />

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(appointments || []).map((a) => (
            <Card key={a.id} className="p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CalIcon className="h-4 w-4 text-[#FF6B00] dark:text-[#FF8A2B]" />
                  <p className="text-sm font-semibold">{a.title}</p>
                </div>
                <Badge variant="info">{a.status}</Badge>
              </div>
              <p className="text-xs text-muted-foreground">{a.customer?.name || 'Internal'} Â· {a.location}</p>
              <p className="text-xs font-medium">{formatDate(a.startTime)}</p>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Schedule Appointment">
        <div className="space-y-3">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Meeting Title *" />
          <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location or Meeting Link" />
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-medium">Start</label>
              <Input type="datetime-local" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium">End</label>
              <Input type="datetime-local" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="mt-1" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={() => createMutation.mutate()} disabled={!title || !startTime}>Schedule</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

