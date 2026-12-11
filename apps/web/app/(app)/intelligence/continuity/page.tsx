'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, Input, Modal, PageHeader, Select } from '@/components/ui/primitives';
import { formatDate } from '@/lib/utils';

export default function KnowledgeContinuityPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [handoverType, setHandoverType] = useState<'CUSTOMER' | 'EMPLOYEE_DEPARTURE' | 'PROJECT'>('CUSTOMER');
  const [subjectTitle, setSubjectTitle] = useState('');

  const { data: handovers } = useQuery({
    queryKey: ['handovers', activeOrgId],
    queryFn: () =>
      apiRequest<Array<{ id: string; handoverType: string; subjectTitle: string; summaryMarkdown: string; createdAt: string }>>('/intelligence/handovers'),
    enabled: Boolean(activeOrgId),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest('/intelligence/handovers', {
        method: 'POST',
        body: JSON.stringify({ handoverType, subjectTitle }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['handovers'] });
      toast.success('Handover briefing generated from live CRM records');
      setSubjectTitle('');
      setModalOpen(false);
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Zara Knowledge Continuity"
        subtitle="Preserve customer context, unresolved issues, and strategic decisions during team transitions."
        actions={
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Generate Handover
          </Button>
        }
      />

      <div className="space-y-3">
        {(handovers || []).map((h) => (
          <Card key={h.id} className="p-5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">{h.subjectTitle}</h2>
              <div className="flex items-center gap-2">
                <Badge variant="violet">{h.handoverType}</Badge>
                <span className="text-muted-foreground">{formatDate(h.createdAt)}</span>
              </div>
            </div>
            <pre className="whitespace-pre-wrap rounded-lg bg-muted p-3 font-sans text-xs">{h.summaryMarkdown}</pre>
          </Card>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Generate Knowledge Handover">
        <div className="space-y-3">
          <Select value={handoverType} onChange={(e) => setHandoverType(e.target.value as typeof handoverType)}>
            <option value="CUSTOMER">Customer Relationship Transfer</option>
            <option value="EMPLOYEE_DEPARTURE">Employee Departure Handover</option>
            <option value="PROJECT">Project Transition</option>
          </Select>
          <Input value={subjectTitle} onChange={(e) => setSubjectTitle(e.target.value)} placeholder="Handover Title *" />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={() => createMutation.mutate()} disabled={!subjectTitle}>Generate Package</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

