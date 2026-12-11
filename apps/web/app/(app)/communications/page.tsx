'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare, Plus, Send } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, Input, Modal, PageHeader, Select, Textarea } from '@/components/ui/primitives';
import { formatDate } from '@/lib/utils';

export default function CommunicationsPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [channelType, setChannelType] = useState('EMAIL');
  const [subject, setSubject] = useState('');
  const [initialMessage, setInitialMessage] = useState('');

  const { data: conversations } = useQuery({
    queryKey: ['conversations', activeOrgId],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          channelType: string;
          subject: string;
          status: string;
          lastMessageAt: string;
          customer?: { name: string };
          messages: Array<{ id: string; body: string; isInternalNote: boolean; deliveryStatus: string; providerError?: string; createdAt: string }>;
        }>
      >('/communications/conversations'),
    enabled: Boolean(activeOrgId),
  });

  const activeConv = (conversations || []).find((c) => c.id === selectedId) || conversations?.[0] || null;

  const createConvMutation = useMutation({
    mutationFn: () =>
      apiRequest('/communications/conversations', {
        method: 'POST',
        body: JSON.stringify({ channelType, subject, initialMessage }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      toast.success('Conversation thread started');
      setSubject('');
      setInitialMessage('');
      setNewOpen(false);
    },
  });

  const sendReplyMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/communications/conversations/${activeConv!.id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body: replyText, isInternalNote: isInternal }),
      }),
    onSuccess: (res: unknown) => {
      setReplyText('');
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      const msg = res as { deliveryStatus?: string };
      if (msg.deliveryStatus === 'AWAITING_PROVIDER_CONFIG') {
        toast.info('Saved in thread. External provider awaiting configuration in Integrations.');
      } else {
        toast.success('Message dispatched');
      }
    },
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Unified Communication Hub"
        subtitle="Centralized inbox across Email, WhatsApp, SMS, and Call Logs showing authentic provider delivery states."
        actions={
          <Button size="sm" onClick={() => setNewOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> New Thread
          </Button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="p-3 space-y-2 max-h-[540px] overflow-y-auto">
          {(conversations || []).length === 0 ? (
            <p className="p-4 text-xs text-muted-foreground text-center">No conversation threads yet.</p>
          ) : (
            (conversations || []).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedId(c.id)}
                className={`w-full rounded-lg border p-3 text-left text-xs transition-colors ${
                  activeConv?.id === c.id ? 'border-[#4F46E5] bg-indigo-50/50 dark:bg-indigo-950/30' : 'border-border hover:bg-muted/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="primary">{c.channelType}</Badge>
                  <span className="text-[10px] text-muted-foreground">{formatDate(c.lastMessageAt)}</span>
                </div>
                <p className="mt-1.5 font-semibold truncate">{c.subject}</p>
                <p className="text-muted-foreground truncate">{c.customer?.name || 'Direct Thread'}</p>
              </button>
            ))
          )}
        </Card>

        <Card className="lg:col-span-2 p-5 flex flex-col justify-between min-h-[420px]">
          {activeConv ? (
            <>
              <div className="space-y-3">
                <div className="border-b border-border pb-3 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold">{activeConv.subject}</h2>
                    <p className="text-xs text-muted-foreground">{activeConv.channelType} · {activeConv.status}</p>
                  </div>
                </div>
                <div className="space-y-2.5 max-h-72 overflow-y-auto">
                  {activeConv.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-lg border p-3 text-xs ${
                        m.isInternalNote ? 'border-amber-200 bg-amber-50/40 dark:bg-amber-950/20' : 'border-border'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <Badge variant={m.isInternalNote ? 'warning' : m.deliveryStatus === 'SENT' ? 'success' : 'neutral'}>
                          {m.isInternalNote ? 'INTERNAL NOTE' : m.deliveryStatus}
                        </Badge>
                        <span className="text-[10px] text-muted-foreground">{formatDate(m.createdAt)}</span>
                      </div>
                      <p>{m.body}</p>
                      {m.providerError && <p className="mt-1 text-[10px] text-amber-600">{m.providerError}</p>}
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-border space-y-2">
                <Textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write message or internal note..."
                />
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-xs">
                    <input type="checkbox" checked={isInternal} onChange={(e) => setIsInternal(e.target.checked)} />
                    Internal team note
                  </label>
                  <Button size="sm" onClick={() => sendReplyMutation.mutate()} disabled={!replyText.trim()}>
                    <Send className="h-3.5 w-3.5" /> Send
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-xs text-muted-foreground py-16">
              <MessageSquare className="h-8 w-8 mb-2 opacity-40" />
              Select or start a conversation thread.
            </div>
          )}
        </Card>
      </div>

      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="Start Conversation">
        <div className="space-y-3">
          <Select value={channelType} onChange={(e) => setChannelType(e.target.value)}>
            <option value="EMAIL">Email</option>
            <option value="WHATSAPP">WhatsApp Business</option>
            <option value="SMS">SMS</option>
            <option value="LIVE_CHAT">Website Live Chat</option>
          </Select>
          <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject *" />
          <Textarea value={initialMessage} onChange={(e) => setInitialMessage(e.target.value)} placeholder="Message body *" />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setNewOpen(false)}>Cancel</Button>
            <Button onClick={() => createConvMutation.mutate()} disabled={!subject || !initialMessage}>Create Thread</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

