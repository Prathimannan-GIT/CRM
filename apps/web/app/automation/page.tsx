'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Clock, GitBranch, PauseCircle, PlayCircle, RotateCcw } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { PublicFooter, PublicNavbar } from '@/components/public/public-shell';

const SAMPLE_WORKFLOWS = [
  {
    id: 'wf-1',
    name: 'High-Value Inbound Lead Qualification',
    trigger: 'RECORD_CREATED (Lead)',
    condition: 'estimatedValue GREATER_THAN 10000',
    action: 'CREATE_TASK (Qualify Enterprise Lead) + Notify Owner',
    runs: 24,
    lastStatus: 'COMPLETED',
    active: true,
  },
  {
    id: 'wf-2',
    name: 'Overdue Invoice Follow-Up Alert',
    trigger: 'INVOICE_OVERDUE',
    condition: 'balanceDue GREATER_THAN 0',
    action: 'SEND_EMAIL Reminder + Create Finance Follow-Up Task',
    runs: 11,
    lastStatus: 'COMPLETED',
    active: true,
  },
  {
    id: 'wf-3',
    name: 'Escalated Ticket Manager Alert',
    trigger: 'TICKET_ESCALATED',
    condition: 'priorityLevel EQUALS HIGH OR CRITICAL',
    action: 'SEND_NOTIFICATION + Trigger Outgoing Webhook',
    runs: 6,
    lastStatus: 'RETRY_HANDLED',
    active: false,
  },
];

export default function AutomationPublicPage() {
  const [pausedIds, setPausedIds] = useState<Record<string, boolean>>({ 'wf-3': true });

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#1C1E22] dark:bg-[#141619] dark:text-[#FAF9F7]">
      <PublicNavbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 space-y-12">
        <section className="max-w-3xl space-y-4">
          <Badge variant="primary">No-Code Automation &amp; Time Machine</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Trigger-Condition-Action Workflows With Full Run History &amp; Safe Replay
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            Automate task assignments, email reminders, ticket escalations, and webhooksâ€”backed by loop protection, execution logs, pause controls, and Workflow Time Machine sandbox testing.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/register"><Button size="lg">Get Started <ArrowRight className="h-4 w-4" /></Button></Link>
            <Link href="/demo"><Button variant="outline" size="lg">Explore Workflows in Demo</Button></Link>
          </div>
        </section>

        {/* Interactive Sample Workflow List with Pause/Resume Preview */}
        <Card className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-[#FF6B00]" /> Interactive Workflow Controls Preview
              </h2>
              <p className="text-xs text-muted-foreground">Click Pause / Activate to preview real enable/disable workflow governance.</p>
            </div>
            <Badge variant="neutral">Sample Preview</Badge>
          </div>

          <div className="divide-y divide-border rounded-lg border border-border">
            {SAMPLE_WORKFLOWS.map((wf) => {
              const isPaused = Boolean(pausedIds[wf.id]);
              return (
                <div key={wf.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold">{wf.name}</p>
                    <p className="text-muted-foreground">
                      <strong>When:</strong> {wf.trigger} Â· <strong>If:</strong> {wf.condition} â†’ <strong>Then:</strong> {wf.action}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Executions: {wf.runs} Â· Last Status: <span className="font-mono font-semibold text-foreground">{wf.lastStatus}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant={isPaused ? 'warning' : 'success'}>{isPaused ? 'PAUSED' : 'ACTIVE'}</Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setPausedIds((prev) => ({ ...prev, [wf.id]: !isPaused }))}
                    >
                      {isPaused ? <><PlayCircle className="h-3.5 w-3.5" /> Activate</> : <><PauseCircle className="h-3.5 w-3.5" /> Pause</>}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: <Clock className="h-4 w-4 text-[#FF6B00]" />, title: 'Workflow Time Machine', desc: 'Inspect saved workflow versions and replay historical CRM events in sandbox mode before rolling changes live.' },
            { icon: <RotateCcw className="h-4 w-4 text-[#FF6B00]" />, title: 'Run Logs, Retries & Error Handling', desc: 'Inspect step-by-step execution payloads, catch failed webhooks or unconfigured mail relays cleanly, and re-run safely.' },
            { icon: <GitBranch className="h-4 w-4 text-[#FF6B00]" />, title: 'Loop Protection & Execution Limits', desc: 'Built-in depth guards prevent recursive trigger loops when workflows update records.' },
          ].map((c) => (
            <Card key={c.title} className="p-5 hover:-translate-y-1 space-y-2">
              {c.icon}
              <h3 className="text-sm font-bold">{c.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{c.desc}</p>
            </Card>
          ))}
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}

