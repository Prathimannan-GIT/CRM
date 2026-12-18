'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Mail, MessageSquare, PhoneCall, Plus, Send, Settings } from 'lucide-react';
import { toast } from 'sonner';
import { apiRequest, ApiError } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, Input, Modal, PageHeader, Select, Textarea } from '@/components/ui/primitives';
import { formatDate } from '@/lib/utils';

type CommTab = 'INBOX' | 'TEMPLATES' | 'CALLS';

interface ConversationItem {
  id: string;
  channelType: string;
  subject: string;
  status: string;
  lastMessageAt: string;
  customer?: { id: string; name: string; email?: string; phone?: string };
  participants?: Array<{ id: string; externalHandle?: string; role: string }>;
  messages: Array<{
    id: string;
    body: string;
    isInternalNote: boolean;
    deliveryStatus: string;
    providerMessageId?: string;
    providerError?: string;
    createdAt: string;
  }>;
}

export default function CommunicationsPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<CommTab>('INBOX');
  const [channelFilter, setChannelFilter] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isInternal, setIsInternal] = useState(false);

  // New conversation modal
  const [newOpen, setNewOpen] = useState(false);
  const [channelType, setChannelType] = useState('EMAIL');
  const [customerId, setCustomerId] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [initialMessage, setInitialMessage] = useState('');

  // Template modal
  const [tplOpen, setTplOpen] = useState(false);
  const [tplName, setTplName] = useState('');
  const [tplCategory, setTplCategory] = useState('FOLLOW_UP');
  const [tplSubject, setTplSubject] = useState('');
  const [tplBody, setTplBody] = useState('');

  // Call log modal
  const [callOpen, setCallOpen] = useState(false);
  const [callCustomerId, setCallCustomerId] = useState('');
  const [callDirection, setCallDirection] = useState('OUTBOUND');
  const [callPhone, setCallPhone] = useState('');
  const [callDuration, setCallDuration] = useState('180');
  const [callOutcome, setCallOutcome] = useState('CONNECTED');
  const [callNotes, setCallNotes] = useState('');

  const { data: conversations } = useQuery({
    queryKey: ['conversations', activeOrgId, channelFilter],
    queryFn: () =>
      apiRequest<ConversationItem[]>(
        `/communications/conversations${channelFilter ? `?channelType=${channelFilter}` : ''}`,
      ),
    enabled: Boolean(activeOrgId),
  });

  const { data: customers } = useQuery({
    queryKey: ['comm-customers', activeOrgId],
    queryFn: () =>
      apiRequest<Array<{ id: string; name: string; email?: string; phone?: string }>>('/customers?limit=100'),
    enabled: Boolean(activeOrgId),
  });

  const { data: templates } = useQuery({
    queryKey: ['comm-templates', activeOrgId],
    queryFn: () =>
      apiRequest<Array<{ id: string; name: string; category: string; subject: string; bodyHtml: string }>>(
        '/communications/templates',
      ),
    enabled: Boolean(activeOrgId),
  });

  const { data: callLogs } = useQuery({
    queryKey: ['comm-calls', activeOrgId],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          direction: string;
          phoneNumber: string;
          durationSeconds: number;
          outcome: string;
          notes?: string;
          calledAt: string;
        }>
      >('/communications/calls'),
    enabled: Boolean(activeOrgId) && tab === 'CALLS',
  });

  const activeConv = (conversations || []).find((c) => c.id === selectedId) || conversations?.[0] || null;
  const activeRecipient =
    activeConv?.customer?.email ||
    activeConv?.participants?.find((p) => p.externalHandle)?.externalHandle;

  const createConvMutation = useMutation({
    mutationFn: () =>
      apiRequest<ConversationItem>('/communications/conversations', {
        method: 'POST',
        body: JSON.stringify({
          customerId: customerId || undefined,
          recipientEmail: recipientEmail.trim() || undefined,
          channelType,
          subject,
          initialMessage,
        }),
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      const firstMsg = created?.messages?.[0];
      if (firstMsg?.deliveryStatus === 'SENT') {
        toast.success('Email sent & thread started');
      } else if (firstMsg?.deliveryStatus === 'FAILED') {
        toast.error(firstMsg.providerError || 'Delivery failed; saved in thread');
      } else {
        toast.info(firstMsg?.providerError || 'Thread created (configure SMTP in Integrations for live dispatch)');
      }
      setSubject('');
      setInitialMessage('');
      setRecipientEmail('');
      setCustomerId('');
      setNewOpen(false);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Unable to start conversation'),
  });

  const sendReplyMutation = useMutation({
    mutationFn: () =>
      apiRequest<{ deliveryStatus?: string; providerError?: string }>(
        `/communications/conversations/${activeConv!.id}/messages`,
        {
          method: 'POST',
          body: JSON.stringify({ body: replyText, isInternalNote: isInternal }),
        },
      ),
    onSuccess: (msg) => {
      setReplyText('');
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      if (msg.deliveryStatus === 'SENT') {
        toast.success('Email delivered via SMTP');
      } else if (msg.deliveryStatus === 'FAILED') {
        toast.error(msg.providerError || 'Email failed to deliver');
      } else if (msg.deliveryStatus === 'AWAITING_PROVIDER_CONFIG') {
        toast.info(msg.providerError || 'Saved in thread. Configure provider in Integrations for live delivery.');
      } else {
        toast.success('Internal note added');
      }
    },
  });

  const resolveConvMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/communications/conversations/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'RESOLVED' }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      toast.success('Conversation marked resolved');
    },
  });

  const createTemplateMutation = useMutation({
    mutationFn: () =>
      apiRequest('/communications/templates', {
        method: 'POST',
        body: JSON.stringify({ name: tplName, category: tplCategory, subject: tplSubject, bodyHtml: tplBody }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comm-templates'] });
      toast.success('Message template saved');
      setTplName('');
      setTplSubject('');
      setTplBody('');
      setTplOpen(false);
    },
  });

  const logCallMutation = useMutation({
    mutationFn: () =>
      apiRequest('/communications/calls', {
        method: 'POST',
        body: JSON.stringify({
          customerId: callCustomerId || undefined,
          direction: callDirection,
          phoneNumber: callPhone,
          durationSeconds: Number(callDuration || 0),
          outcome: callOutcome,
          notes: callNotes,
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comm-calls'] });
      toast.success('Call logged');
      setCallPhone('');
      setCallNotes('');
      setCallOpen(false);
    },
  });

  const applyTemplateToComposer = (tplId: string) => {
    const found = (templates || []).find((t) => t.id === tplId);
    if (!found) return;
    if (!subject) setSubject(found.subject);
    setInitialMessage(found.bodyHtml.replace(/<[^>]+>/g, ''));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Unified Communication Hub"
        subtitle="Send real SMTP emails, track omnichannel threads (Email, WhatsApp, SMS, Chat), reuse templates, and log calls."
        actions={
          <>
            <Link href="/integrations">
              <Button variant="outline" size="sm">
                <Settings className="h-3.5 w-3.5" /> SMTP Mail Setup
              </Button>
            </Link>
            {tab === 'INBOX' && (
              <Button size="sm" onClick={() => setNewOpen(true)}>
                <Plus className="h-3.5 w-3.5" /> Compose / New Thread
              </Button>
            )}
            {tab === 'TEMPLATES' && (
              <Button size="sm" onClick={() => setTplOpen(true)}>
                <Plus className="h-3.5 w-3.5" /> New Template
              </Button>
            )}
            {tab === 'CALLS' && (
              <Button size="sm" onClick={() => setCallOpen(true)}>
                <PhoneCall className="h-3.5 w-3.5" /> Log Call
              </Button>
            )}
          </>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Button variant={tab === 'INBOX' ? 'primary' : 'outline'} size="sm" onClick={() => setTab('INBOX')}>
            <Mail className="h-3.5 w-3.5" /> Inbox Threads
          </Button>
          <Button variant={tab === 'TEMPLATES' ? 'primary' : 'outline'} size="sm" onClick={() => setTab('TEMPLATES')}>
            Templates ({templates?.length || 0})
          </Button>
          <Button variant={tab === 'CALLS' ? 'primary' : 'outline'} size="sm" onClick={() => setTab('CALLS')}>
            <PhoneCall className="h-3.5 w-3.5" /> Call Logs
          </Button>
        </div>

        {tab === 'INBOX' && (
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: '', label: 'All' },
              { id: 'EMAIL', label: 'Email' },
              { id: 'WHATSAPP', label: 'WhatsApp' },
              { id: 'SMS', label: 'SMS' },
              { id: 'LIVE_CHAT', label: 'Live Chat' },
            ].map((ch) => (
              <Button
                key={ch.label}
                size="sm"
                variant={channelFilter === ch.id ? 'secondary' : 'outline'}
                onClick={() => setChannelFilter(ch.id)}
              >
                {ch.label}
              </Button>
            ))}
          </div>
        )}
      </div>

      {tab === 'INBOX' && (
        <div className="grid gap-5 lg:grid-cols-3">
          <Card className="p-3 space-y-2 max-h-[540px] overflow-y-auto">
            {(conversations || []).length === 0 ? (
              <p className="p-4 text-xs text-muted-foreground text-center">No conversation threads yet.</p>
            ) : (
              (conversations || []).map((c) => {
                const emailLabel = c.customer?.email || c.participants?.find((p) => p.externalHandle)?.externalHandle;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedId(c.id)}
                    className={`w-full rounded-lg border p-3 text-left text-xs transition-colors ${
                      activeConv?.id === c.id ? 'border-[#FF6B00] bg-[#FFF3E8]/80 dark:bg-[#FF6B00]/15' : 'border-border hover:bg-muted/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="primary">{c.channelType}</Badge>
                      <span className="text-[10px] text-muted-foreground">{formatDate(c.lastMessageAt)}</span>
                    </div>
                    <p className="mt-1.5 font-semibold truncate">{c.subject}</p>
                    <p className="text-muted-foreground truncate">
                      {c.customer?.name || emailLabel || 'Direct Thread'}
                    </p>
                  </button>
                );
              })
            )}
          </Card>

          <Card className="lg:col-span-2 p-5 flex flex-col justify-between min-h-[440px]">
            {activeConv ? (
              <>
                <div className="space-y-3">
                  <div className="border-b border-border pb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold">{activeConv.subject}</h2>
                      <p className="text-xs text-muted-foreground">
                        {activeConv.channelType} Â· {activeConv.status}
                        {activeRecipient ? ` Â· To: ${activeRecipient}` : ''}
                      </p>
                    </div>
                    {activeConv.status !== 'RESOLVED' && (
                      <Button size="sm" variant="outline" onClick={() => resolveConvMutation.mutate(activeConv.id)}>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Mark Resolved
                      </Button>
                    )}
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
                          <Badge
                            variant={
                              m.isInternalNote
                                ? 'warning'
                                : m.deliveryStatus === 'SENT'
                                  ? 'success'
                                  : m.deliveryStatus === 'FAILED'
                                    ? 'danger'
                                    : 'neutral'
                            }
                          >
                            {m.isInternalNote ? 'INTERNAL NOTE' : m.deliveryStatus}
                          </Badge>
                          <span className="text-[10px] text-muted-foreground">{formatDate(m.createdAt)}</span>
                        </div>
                        <p className="whitespace-pre-wrap">{m.body}</p>
                        {m.providerError && <p className="mt-1 text-[10px] text-amber-600">{m.providerError}</p>}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-border space-y-2">
                  {(templates || []).length > 0 && (
                    <Select
                      value=""
                      onChange={(e) => {
                        const t = (templates || []).find((x) => x.id === e.target.value);
                        if (t) setReplyText(t.bodyHtml.replace(/<[^>]+>/g, ''));
                      }}
                      className="h-8 text-xs"
                    >
                      <option value="">Insert saved template...</option>
                      {(templates || []).map((t) => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </Select>
                  )}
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
      )}

      {tab === 'TEMPLATES' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(templates || []).length === 0 ? (
            <Card className="p-8 col-span-full text-center text-xs text-muted-foreground">
              No email templates yet. Click &quot;New Template&quot; to create one.
            </Card>
          ) : (
            (templates || []).map((t) => (
              <Card key={t.id} className="p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <Badge variant="violet">{t.category}</Badge>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSubject(t.subject);
                      setInitialMessage(t.bodyHtml.replace(/<[^>]+>/g, ''));
                      setNewOpen(true);
                    }}
                  >
                    Use Template
                  </Button>
                </div>
                <p className="text-sm font-semibold">{t.name}</p>
                <p className="text-muted-foreground font-medium">{t.subject}</p>
                <p className="text-muted-foreground line-clamp-3">{t.bodyHtml.replace(/<[^>]+>/g, '')}</p>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'CALLS' && (
        <Card className="divide-y divide-border">
          {(callLogs || []).length === 0 ? (
            <p className="p-8 text-center text-xs text-muted-foreground">No calls logged yet.</p>
          ) : (
            (callLogs || []).map((c) => (
              <div key={c.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-semibold">
                    {c.direction} Â· {c.phoneNumber}
                  </p>
                  <p className="text-muted-foreground">{c.notes || 'No call notes'} Â· {formatDate(c.calledAt)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="info">{c.durationSeconds}s</Badge>
                  <Badge variant="success">{c.outcome}</Badge>
                </div>
              </div>
            ))
          )}
        </Card>
      )}

      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="Compose Message / Start Thread">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-medium">Channel</label>
              <Select value={channelType} onChange={(e) => setChannelType(e.target.value)} className="mt-1">
                <option value="EMAIL">Email (SMTP)</option>
                <option value="WHATSAPP">WhatsApp Business</option>
                <option value="SMS">SMS</option>
                <option value="LIVE_CHAT">Website Live Chat</option>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium">Customer (optional)</label>
              <Select
                value={customerId}
                onChange={(e) => {
                  const id = e.target.value;
                  setCustomerId(id);
                  const found = (customers || []).find((c) => c.id === id);
                  if (found?.email) setRecipientEmail(found.email);
                }}
                className="mt-1"
              >
                <option value="">Direct / Unlinked</option>
                {(customers || []).map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
            </div>
          </div>

          {channelType === 'EMAIL' && (
            <div>
              <label className="text-xs font-medium">Recipient Email Address *</label>
              <Input
                type="email"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                placeholder="client@company.com"
                className="mt-1"
              />
            </div>
          )}

          {(templates || []).length > 0 && (
            <Select value="" onChange={(e) => applyTemplateToComposer(e.target.value)}>
              <option value="">Load from template...</option>
              {(templates || []).map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </Select>
          )}

          <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject *" />
          <Textarea value={initialMessage} onChange={(e) => setInitialMessage(e.target.value)} placeholder="Message body *" rows={4} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setNewOpen(false)}>Cancel</Button>
            <Button
              onClick={() => createConvMutation.mutate()}
              disabled={!subject || !initialMessage || (channelType === 'EMAIL' && !recipientEmail.trim() && !customerId)}
            >
              Send & Start Thread
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={tplOpen} onClose={() => setTplOpen(false)} title="Create Message Template">
        <div className="space-y-3">
          <Input value={tplName} onChange={(e) => setTplName(e.target.value)} placeholder="Template Name (e.g. Demo Follow-Up) *" />
          <Input value={tplCategory} onChange={(e) => setTplCategory(e.target.value)} placeholder="Category (e.g. FOLLOW_UP, BILLING)" />
          <Input value={tplSubject} onChange={(e) => setTplSubject(e.target.value)} placeholder="Email Subject *" />
          <Textarea value={tplBody} onChange={(e) => setTplBody(e.target.value)} placeholder="Template body..." rows={4} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setTplOpen(false)}>Cancel</Button>
            <Button onClick={() => createTemplateMutation.mutate()} disabled={!tplName || !tplSubject || !tplBody}>
              Save Template
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={callOpen} onClose={() => setCallOpen(false)} title="Log Phone Call">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Select value={callDirection} onChange={(e) => setCallDirection(e.target.value)}>
              <option value="OUTBOUND">Outbound</option>
              <option value="INBOUND">Inbound</option>
            </Select>
            <Select value={callCustomerId} onChange={(e) => setCallCustomerId(e.target.value)}>
              <option value="">Customer (optional)</option>
              {(customers || []).map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Input value={callPhone} onChange={(e) => setCallPhone(e.target.value)} placeholder="Phone Number *" />
            <Input type="number" value={callDuration} onChange={(e) => setCallDuration(e.target.value)} placeholder="Duration (sec)" />
          </div>
          <Select value={callOutcome} onChange={(e) => setCallOutcome(e.target.value)}>
            <option value="CONNECTED">Connected</option>
            <option value="VOICEMAIL">Left Voicemail</option>
            <option value="NO_ANSWER">No Answer</option>
            <option value="FOLLOW_UP_NEEDED">Follow-up Needed</option>
          </Select>
          <Textarea value={callNotes} onChange={(e) => setCallNotes(e.target.value)} placeholder="Call summary..." />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCallOpen(false)}>Cancel</Button>
            <Button onClick={() => logCallMutation.mutate()} disabled={!callPhone}>Save Call Log</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
