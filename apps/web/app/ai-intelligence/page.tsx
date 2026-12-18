'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Bot, CheckCircle2, FileText, ShieldAlert, Sparkles } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { PublicFooter, PublicNavbar } from '@/components/public/public-shell';

const SAMPLE_PROMPTS = [
  {
    q: 'Which customers are at risk right now and why?',
    facts: [
      'Vanguard FinTech Corp (Health Score: 46/100, Effort Score: 72)',
      'Escalated ticket TKT-1042 open with 2 reopens & 3 department handoffs',
      'Overdue invoice INV-2026-1002 ($9,200 due 12 days ago)',
    ],
    prediction: 'AI-Generated Recommendation: Schedule executive RCA call and resolve TKT-1042 before contract renewal in 14 days.',
  },
  {
    q: 'Show me leads without a follow-up in the last 7 days.',
    facts: [
      'Sophia Laurent (Lumina Robotics) â€” Created 9 days ago, status NEW, est. value $32,000, lastContactedAt = null',
    ],
    prediction: 'AI-Generated Suggestion: Send security whitepaper follow-up email and book discovery call this week.',
  },
  {
    q: 'Draft a polite overdue reminder for Vanguard FinTech.',
    facts: [
      'Invoice INV-2026-1002 ($9,200 USD), due 12 days ago, linked contract CTR-2026-089',
    ],
    prediction: 'AI-Generated Draft (Requires Human Confirmation Before Sending): Friendly payment schedule check-in referencing active SSO resolution.',
  },
];

export default function AiIntelligencePage() {
  const [selectedPrompt, setSelectedPrompt] = useState(0);
  const current = SAMPLE_PROMPTS[selectedPrompt];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#1C1E22] dark:bg-[#141619] dark:text-[#FAF9F7]">
      <PublicNavbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 space-y-12">
        <section className="max-w-3xl space-y-4">
          <Badge variant="primary">ZYRA AI Intelligence</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Permission-Aware AI Insights That Clearly Separate Facts From Predictions
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            Ask plain-English questions, summarize 360Â° customer histories, surface churn risk signals, and draft emails or proposalsâ€”while respecting PostgreSQL tenant isolation and user role permissions.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/register"><Button size="lg">Get Started <ArrowRight className="h-4 w-4" /></Button></Link>
            <Link href="/demo"><Button variant="outline" size="lg">Try in Demo Workspace</Button></Link>
          </div>
        </section>

        {/* Interactive AI Sample */}
        <Card className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Bot className="h-4 w-4 text-[#FF6B00]" /> Interactive Sample AI Query Preview
            </h2>
            <Badge variant="neutral">Sample Simulation Output</Badge>
          </div>

          <div className="flex flex-wrap gap-2">
            {SAMPLE_PROMPTS.map((p, idx) => (
              <Button
                key={p.q}
                size="sm"
                variant={selectedPrompt === idx ? 'primary' : 'outline'}
                onClick={() => setSelectedPrompt(idx)}
              >
                {p.q}
              </Button>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-border bg-neutral-50 dark:bg-neutral-950 p-4 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-[#FF6B00]" /> Cited Database Facts (Verified Records)
              </p>
              <ul className="space-y-1.5 text-xs text-muted-foreground">
                {current.facts.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#FF6B00] shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[#FF6B00]/30 bg-[#FFF3E8]/70 dark:bg-[#FF6B00]/10 p-4 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#FF6B00] flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" /> AI-Generated Insights &amp; Next Actions
              </p>
              <p className="text-xs leading-relaxed text-foreground">{current.prediction}</p>
              <p className="text-[11px] text-muted-foreground pt-2 border-t border-border">
                Notice: Predictions and email drafts are labeled as AI-generated and require human review before sensitive actions.
              </p>
            </div>
          </div>
        </Card>

        {/* Core AI Use Cases */}
        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { title: 'Lead Qualification & Summaries', desc: 'Summarize lead history, spot uncontacted prospects past 7 days, and prioritize outreach.' },
            { title: 'Customer Churn Risk Signals', desc: 'Combine health index, reopened tickets, effort hops, and overdue balances into risk alerts.' },
            { title: 'Revenue & Pipeline Insights', desc: 'Ask why conversion shifted by department or which open opportunities need immediate focus.' },
            { title: 'Email & Proposal Drafting', desc: 'Draft tailored follow-ups or proposals using real deal/customer history with user confirmation.' },
          ].map((u) => (
            <Card key={u.title} className="p-5 hover:-translate-y-1 space-y-2">
              <ShieldAlert className="h-4 w-4 text-[#FF6B00]" />
              <h3 className="text-sm font-bold">{u.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{u.desc}</p>
            </Card>
          ))}
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}

