'use client';

import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Bot, RefreshCw, Send, ShieldAlert, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest, ApiError } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, Input, PageHeader, Textarea } from '@/components/ui/primitives';

interface AiChatReply {
  requiresConfirmation: boolean;
  answer: string;
  facts: string[];
  predictions: string[];
  citations: Array<{ entityType: string; entityId: string; label: string }>;
  providerUsed: string;
}

const SUGGESTED_PROMPTS = [
  'Show me the leads that have not received a follow-up in seven days.',
  'Which customers are at risk of leaving?',
  'Which pending deals should our sales team prioritize?',
  'Create a report showing revenue and overdue invoices.',
];

export default function ZyraAiPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string; meta?: AiChatReply }>>([]);
  const [draftPurpose, setDraftPurpose] = useState('');
  const [draftResult, setDraftResult] = useState('');

  const { data: usageData, refetch: refetchUsage } = useQuery({
    queryKey: ['ai-usage', activeOrgId],
    queryFn: () =>
      apiRequest<{
        logs: Array<{ id: string; provider: string; feature: string; promptTokens: number; completionTokens: number; createdAt: string }>;
        configs: Array<{ provider: string; model: string; isDefault: boolean }>;
      }>('/ai/usage'),
    enabled: Boolean(activeOrgId),
  });

  const chatMutation = useMutation({
    mutationFn: (q: string) =>
      apiRequest<AiChatReply>('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ prompt: q }),
      }),
    onSuccess: (res, q) => {
      setMessages((prev) => [...prev, { role: 'user', content: q }, { role: 'assistant', content: res.answer, meta: res }]);
      setPrompt('');
      refetchUsage();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'AI query rejected'),
  });

  const reindexMutation = useMutation({
    mutationFn: () => apiRequest<{ indexedCount: number }>('/ai/reindex', { method: 'POST' }),
    onSuccess: (res) => toast.success(`Indexed ${res.indexedCount} CRM records into RAG vector store`),
  });

  const draftMutation = useMutation({
    mutationFn: () =>
      apiRequest<{ draft: string }>('/ai/draft', {
        method: 'POST',
        body: JSON.stringify({ purpose: draftPurpose }),
      }),
    onSuccess: (res) => setDraftResult(res.draft),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Zyra AI Intelligence"
        subtitle="Permission-aware CRM analyst with RAG record citations, prompt-injection guardrails, and fact/prediction separation."
        actions={
          <Button variant="outline" size="sm" onClick={() => reindexMutation.mutate()}>
            <RefreshCw className="h-3.5 w-3.5" /> Refresh RAG Index
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-5 flex flex-col justify-between min-h-[480px]">
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => chatMutation.mutate(q)}
                  className="rounded-full border border-border bg-muted/40 px-3 py-1 text-xs hover:border-[#171717] text-left"
                >
                  <Sparkles className="inline h-3 w-3 mr-1 text-[#DC2626] dark:text-[#EF4444]" />
                  {q}
                </button>
              ))}
            </div>

            <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
              {messages.length === 0 ? (
                <div className="py-12 text-center text-xs text-muted-foreground">
                  <Bot className="mx-auto h-8 w-8 mb-2 text-[#DC2626] dark:text-[#EF4444] opacity-70" />
                  Ask Zyra AI about leads, churn risk, pipeline priority, or revenue performance.
                </div>
              ) : (
                messages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl p-3.5 text-xs ${
                      m.role === 'user'
                        ? 'bg-[#DC2626] text-white ml-8'
                        : 'border border-border bg-muted/30 mr-4 space-y-2'
                    }`}
                  >
                    <p className="whitespace-pre-line">{m.content}</p>
                    {m.meta && (
                      <div className="pt-2 border-t border-border/60 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <Badge variant="violet">Provider: {m.meta.providerUsed}</Badge>
                          {m.meta.requiresConfirmation && (
                            <Badge variant="warning">
                              <ShieldAlert className="h-3 w-3 mr-1" /> Confirmation Gate
                            </Badge>
                          )}
                        </div>
                        {m.meta.citations.length > 0 && (
                          <div>
                            <p className="font-semibold text-[11px] text-muted-foreground">Cited CRM Records:</p>
                            <ul className="list-disc pl-4 text-[11px]">
                              {m.meta.citations.map((c, ci) => (
                                <li key={ci}>
                                  [{c.entityType}] {c.label}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (prompt.trim()) chatMutation.mutate(prompt);
            }}
            className="mt-4 flex gap-2 pt-3 border-t border-border"
          >
            <Input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask Zyra AI a question about your organization's data..."
            />
            <Button type="submit" disabled={chatMutation.isPending || !prompt.trim()}>
              <Send className="h-4 w-4" /> Ask
            </Button>
          </form>
        </Card>

        <div className="space-y-5">
          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold">Email & Proposal Drafter</h2>
            <Input
              value={draftPurpose}
              onChange={(e) => setDraftPurpose(e.target.value)}
              placeholder="e.g. Q4 Renewal Proposal"
            />
            <Button size="sm" variant="outline" onClick={() => draftMutation.mutate()} disabled={!draftPurpose}>
              Generate Draft
            </Button>
            {draftResult && <Textarea value={draftResult} readOnly className="text-xs min-h-[140px]" />}
          </Card>

          <Card className="p-5 space-y-2.5">
            <h2 className="text-sm font-semibold">AI Request Metering</h2>
            <p className="text-xs text-muted-foreground">
              {usageData?.logs?.length || 0} logged request(s) in current tenant workspace.
            </p>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {(usageData?.logs || []).slice(0, 6).map((l) => (
                <div key={l.id} className="flex justify-between text-[11px] border-b border-border pb-1">
                  <span>{l.feature} ({l.provider})</span>
                  <span className="tabular-nums">{l.promptTokens + l.completionTokens} tok</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

