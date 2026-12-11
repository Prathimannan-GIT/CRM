'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, Input, Modal, PageHeader, Textarea } from '@/components/ui/primitives';
import { formatDate } from '@/lib/utils';

export default function DecisionJournalPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [reviewTargetId, setReviewTargetId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [context, setContext] = useState('');
  const [problem, setProblem] = useState('');
  const [expectedOutcome, setExpectedOutcome] = useState('');
  const [actualOutcome, setActualOutcome] = useState('');
  const [lessons, setLessons] = useState('');

  const { data: decisions } = useQuery({
    queryKey: ['decisions', activeOrgId, search],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          title: string;
          businessContext: string;
          problem: string;
          expectedOutcome: string;
          decisionDate: string;
          status: string;
          tags: string[];
          reviews: Array<{ id: string; actualOutcome: string; lessonsLearned: string; outcomeRating: number }>;
        }>
      >(`/decisions?search=${encodeURIComponent(search)}`),
    enabled: Boolean(activeOrgId),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest('/decisions', {
        method: 'POST',
        body: JSON.stringify({ title, businessContext: context, problem, expectedOutcome, tags: ['Strategy'] }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['decisions'] });
      toast.success('Decision logged to journal');
      setTitle('');
      setContext('');
      setProblem('');
      setExpectedOutcome('');
      setModalOpen(false);
    },
  });

  const reviewMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/decisions/${reviewTargetId}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ actualOutcome, lessonsLearned: lessons, outcomeRating: 4 }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['decisions'] });
      toast.success('Decision outcome review recorded');
      setReviewTargetId(null);
      setActualOutcome('');
      setLessons('');
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Zara Decision Journal"
        subtitle="Institutional memory capturing executive decisions, alternatives, expected results, and post-decision outcome reviews."
        actions={
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Record Decision
          </Button>
        }
      />

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search decisions..." className="pl-9" />
      </div>

      <div className="space-y-4">
        {(decisions || []).map((d) => (
          <Card key={d.id} className="p-5 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">{d.title}</h2>
              <div className="flex items-center gap-2">
                <Badge variant={d.status === 'REVIEWED' ? 'success' : 'violet'}>{d.status}</Badge>
                <span className="text-muted-foreground">{formatDate(d.decisionDate)}</span>
              </div>
            </div>
            <p><span className="font-semibold">Context:</span> {d.businessContext}</p>
            <p><span className="font-semibold">Problem:</span> {d.problem}</p>
            <p><span className="font-semibold">Expected Outcome:</span> {d.expectedOutcome}</p>

            {d.reviews.map((r) => (
              <div key={r.id} className="rounded-lg border border-emerald-200 bg-emerald-50/40 dark:bg-emerald-950/20 p-3 space-y-1">
                <p><span className="font-semibold">Actual Outcome:</span> {r.actualOutcome}</p>
                <p><span className="font-semibold">Lessons Learned:</span> {r.lessonsLearned}</p>
              </div>
            ))}

            <div>
              <Button size="sm" variant="outline" onClick={() => setReviewTargetId(d.id)}>
                Add Outcome Review
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Log Management Decision">
        <div className="space-y-3">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Decision Title *" />
          <Textarea value={context} onChange={(e) => setContext(e.target.value)} placeholder="Business Context *" />
          <Textarea value={problem} onChange={(e) => setProblem(e.target.value)} placeholder="Problem Statement *" />
          <Textarea value={expectedOutcome} onChange={(e) => setExpectedOutcome(e.target.value)} placeholder="Expected Outcome *" />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={() => createMutation.mutate()} disabled={!title || !context || !problem || !expectedOutcome}>
              Save Decision
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={Boolean(reviewTargetId)} onClose={() => setReviewTargetId(null)} title="Record Decision Outcome Review">
        <div className="space-y-3">
          <Textarea value={actualOutcome} onChange={(e) => setActualOutcome(e.target.value)} placeholder="Actual Outcome *" />
          <Textarea value={lessons} onChange={(e) => setLessons(e.target.value)} placeholder="Lessons Learned *" />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReviewTargetId(null)}>Cancel</Button>
            <Button onClick={() => reviewMutation.mutate()} disabled={!actualOutcome || !lessons}>Save Review</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

