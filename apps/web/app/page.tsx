'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bot,
  Briefcase,
  Building2,
  CheckCircle2,
  GitBranch,
  Layers,
  Lock,
  ShieldCheck,
  Target,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { PublicFooter, PublicNavbar } from '@/components/public/public-shell';

type PreviewTab = 'DASHBOARD' | 'PIPELINE' | 'CUSTOMERS';

export default function LandingPage() {
  const [previewTab, setPreviewTab] = useState<PreviewTab>('DASHBOARD');

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#1C1E22] dark:bg-[#141619] dark:text-[#FAF9F7]">
      <PublicNavbar />

      <main className="flex-1">
        {/* 1. Hero Section */}
        <section className="mx-auto max-w-7xl px-4 pt-14 pb-10 sm:px-6 lg:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="primary" className="mb-4">
              Multi-Tenant CRM · Built for Every Industry
            </Badge>
            <h1 className="text-3xl font-black tracking-tight sm:text-5xl leading-tight">
              Run Every Lead, Customer, Sale, and Team Operation in{' '}
              <span className="text-[#FF6B00]">ZYRA CRM</span>
            </h1>
            <p className="mt-4 text-base text-neutral-600 dark:text-neutral-400 sm:text-lg">
              Organize contacts and company accounts, track pipeline deals, coordinate follow-ups, automate workflows, bill with global or India GST taxes, and analyze performance from one strictly isolated workspace.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link href="/register">
                <Button size="lg">
                  Get Started <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/demo">
                <Button variant="outline" size="lg">
                  View Live Demo
                </Button>
              </Link>
            </div>
          </div>

          {/* 2. Interactive Product Preview */}
          <div className="mt-12">
            <Card className="overflow-hidden border-border shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2D3138] bg-[#1C1E22] px-4 py-3 text-[#FAF9F7]">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#FF6B00]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#525866]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#FAF9F7]" />
                  <span className="ml-2 text-xs font-semibold tracking-wide">
                    ZYRA CRM Interactive Workspace Preview
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'DASHBOARD' as const, label: 'Executive Dashboard' },
                    { id: 'PIPELINE' as const, label: 'Sales Pipeline' },
                    { id: 'CUSTOMERS' as const, label: 'Customer Records' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setPreviewTab(t.id)}
                      className={
                        previewTab === t.id
                          ? 'rounded-md bg-[#FF6B00] px-2.5 py-1 text-xs font-semibold text-[#FAF9F7]'
                          : 'rounded-md bg-[#26292E] px-2.5 py-1 text-xs text-[#FAF9F7]/75 hover:bg-[#2D3138] hover:text-[#FAF9F7]'
                      }
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-5 sm:p-6 bg-[#F3F1EE] dark:bg-[#181A1E] space-y-5">
                {previewTab === 'DASHBOARD' && (
                  <>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {[
                        { label: 'Collected Revenue (Sample)', val: '$142,800', note: 'Tracked from invoice payments' },
                        { label: 'Open Pipeline Value', val: '$386,500', note: '18 active opportunities' },
                        { label: 'Lead Conversion Rate', val: '28.4%', note: 'Qualified to customer' },
                        { label: 'SLA Support Resolution', val: '94.2%', note: '2 escalated items open' },
                      ].map((kpi) => (
                        <Card key={kpi.label} className="p-4">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                            {kpi.label}
                          </p>
                          <p className="mt-1 text-xl font-bold tabular-nums">{kpi.val}</p>
                          <p className="mt-0.5 text-[11px] text-[#FF6B00]">{kpi.note}</p>
                        </Card>
                      ))}
                    </div>

                    <div className="grid gap-4 lg:grid-cols-3">
                      <Card className="p-4 lg:col-span-2 space-y-3">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-semibold">Sample Revenue Trend (Monthly Billed vs. Collected)</p>
                          <Badge variant="neutral">Sample Preview</Badge>
                        </div>
                        <div className="grid grid-cols-6 gap-2 items-end h-28 pt-3">
                          {[52, 68, 64, 82, 91, 100].map((pct, i) => (
                            <div key={i} className="flex flex-col items-center gap-1 h-full justify-end">
                              <div className="w-full flex items-end gap-1 h-20 justify-center">
                                <div style={{ height: `${pct}%` }} className="w-3 rounded-t bg-[#FF6B00]" />
                                <div style={{ height: `${Math.max(30, pct - 14)}%` }} className="w-3 rounded-t bg-[#1C1E22] dark:bg-[#FAF9F7]" />
                              </div>
                              <span className="text-[10px] text-muted-foreground">M{i + 1}</span>
                            </div>
                          ))}
                        </div>
                      </Card>

                      <Card className="p-4 space-y-2.5 text-xs">
                        <p className="font-semibold">Recent Sample Activity</p>
                        <div className="rounded-lg border border-border p-2.5">
                          <p className="font-medium">Quotation QT-2026-001 Approved</p>
                          <p className="text-muted-foreground text-[11px]">Northstar Health · $24,000</p>
                        </div>
                        <div className="rounded-lg border border-border p-2.5">
                          <p className="font-medium">Promise Due in 48h</p>
                          <p className="text-[#FF6B00] text-[11px]">SOC2 Addendum · Alex Mercer</p>
                        </div>
                      </Card>
                    </div>
                  </>
                )}

                {previewTab === 'PIPELINE' && (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                      { stage: 'Discovery (15%)', deals: ['Lumina Robotics · $32k', 'Meridian Ops · $18.5k'] },
                      { stage: 'Technical Demo (35%)', deals: ['Vanguard Compliance · $28k'] },
                      { stage: 'Security & Proposal (60%)', deals: ['Skyline Civil Pkg II · INR 85L'] },
                      { stage: 'Contract Negotiation (85%)', deals: ['Northstar Expansion · $48k'] },
                    ].map((col) => (
                      <Card key={col.stage} className="p-3.5 space-y-2">
                        <p className="text-xs font-bold border-b border-border pb-1.5">{col.stage}</p>
                        {col.deals.map((d) => (
                          <div key={d} className="rounded-lg border border-border bg-card p-2.5 text-xs font-medium hover:border-[#FF6B00]">
                            {d}
                          </div>
                        ))}
                      </Card>
                    ))}
                  </div>
                )}

                {previewTab === 'CUSTOMERS' && (
                  <div className="overflow-x-auto rounded-lg border border-border bg-card">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-neutral-100 dark:bg-neutral-900 border-b border-border text-[11px] uppercase">
                        <tr>
                          <th className="p-3">Customer</th>
                          <th className="p-3">Industry</th>
                          <th className="p-3">Health</th>
                          <th className="p-3">Lifetime Value</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        <tr>
                          <td className="p-3 font-semibold">Northstar Health Systems</td>
                          <td className="p-3 text-muted-foreground">Healthcare</td>
                          <td className="p-3"><Badge variant="success">HEALTHY (88)</Badge></td>
                          <td className="p-3 tabular-nums font-medium">$48,500</td>
                        </tr>
                        <tr>
                          <td className="p-3 font-semibold">Vanguard FinTech Corp</td>
                          <td className="p-3 text-muted-foreground">Finance &amp; Consulting</td>
                          <td className="p-3"><Badge variant="danger">AT_RISK (46)</Badge></td>
                          <td className="p-3 tabular-nums font-medium">$18,400</td>
                        </tr>
                        <tr>
                          <td className="p-3 font-semibold">Skyline Metro Infrastructure</td>
                          <td className="p-3 text-muted-foreground">Construction</td>
                          <td className="p-3"><Badge variant="success">HEALTHY (82)</Badge></td>
                          <td className="p-3 tabular-nums font-medium">INR 45,00,000</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </Card>
          </div>
        </section>

        {/* 3. Trust Bar — Verified Architecture & Security Assurances Only */}
        <section className="border-y border-[#2D3138] bg-[#1C1E22] text-[#FAF9F7] py-6">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <p className="text-center text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FAF9F7]/65 mb-4">
              Verified Technical &amp; Security Architecture
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-center text-xs">
              {[
                'PostgreSQL Row-Level Security',
                'Argon2id Password Hashing',
                'Optional TOTP 2FA',
                'AES-256-GCM Secret Vault',
                '18 Core CRM Modules',
                '12 Industry DNA Templates',
              ].map((assurance) => (
                <div
                  key={assurance}
                  className="rounded-lg border border-[#2D3138] bg-[#141619] px-3 py-2.5 font-medium transition-colors hover:border-[#FF6B00]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#FF6B00] mx-auto mb-1" />
                  {assurance}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Core Benefits */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 space-y-6">
          <div className="max-w-2xl">
            <Badge variant="neutral">Core Outcomes</Badge>
            <h2 className="mt-2 text-2xl font-bold sm:text-3xl">Designed Around Real Operational Outcomes</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Every ZYRA CRM workflow is structured to keep teams accountable and revenue measurable.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { title: 'Organize Customers', desc: 'Unify contacts, accounts, documents, and communication threads in Customer 360°.' },
              { title: 'Manage Sales', desc: 'Track pipelines, deal probabilities, approvals, quotations, and won/lost outcomes.' },
              { title: 'Improve Follow-Ups', desc: 'Catch delayed leads, due tasks, and customer commitments with Promise Tracker.' },
              { title: 'Coordinate Teams', desc: 'Assign branches, departments, role permissions, tasks, and calendars transparently.' },
              { title: 'Understand Performance', desc: 'Inspect live BI reports, revenue leakage scans, and Business Twin scenarios.' },
            ].map((b) => (
              <Card key={b.title} className="p-5 hover:-translate-y-1 space-y-1.5">
                <span className="inline-block h-1.5 w-8 rounded bg-[#FF6B00]" />
                <h3 className="text-sm font-bold">{b.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{b.desc}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* 5. Key Features Grid Linking to Detail Pages */}
        <section className="bg-[#F3F1EE] dark:bg-[#181A1E] border-y border-border py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <Badge variant="primary">Platform Capabilities</Badge>
                <h2 className="mt-2 text-2xl font-bold sm:text-3xl">Explore Every CRM &amp; Intelligence Module</h2>
              </div>
              <Link href="/product">
                <Button variant="outline" size="sm">
                  View All Modules Overview <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { href: '/product/contacts', icon: <Users className="h-5 w-5 text-[#FF6B00]" />, title: 'Contacts', desc: 'Stakeholder profiles, tags, communication history & CSV import/export.' },
                { href: '/product/leads', icon: <Target className="h-5 w-5 text-[#FF6B00]" />, title: 'Leads', desc: 'Multi-source lead capture, scoring, qualification & 1-click conversion.' },
                { href: '/product/accounts', icon: <Building2 className="h-5 w-5 text-[#FF6B00]" />, title: 'Companies', desc: 'Linked B2B contacts, account owners, Memory Graph & health scoring.' },
                { href: '/product/deals', icon: <Briefcase className="h-5 w-5 text-[#FF6B00]" />, title: 'Deals & Pipeline', desc: 'Configurable stages, weighted forecasting, discount approvals & quotes.' },
                { href: '/product/tasks-calendar', icon: <UserCheck className="h-5 w-5 text-[#FF6B00]" />, title: 'Tasks & Calendar', desc: 'Calls, meetings, reminders, team workload balancing & timelines.' },
                { href: '/analytics', icon: <BarChart3 className="h-5 w-5 text-[#FF6B00]" />, title: 'Reports & BI', desc: 'Sales, revenue, pipeline & team dashboards with CSV/Excel/PDF exports.' },
                { href: '/automation', icon: <GitBranch className="h-5 w-5 text-[#FF6B00]" />, title: 'Automation', desc: 'Trigger-condition-action rules, execution logs & Time Machine replay.' },
                { href: '/ai-intelligence', icon: <Bot className="h-5 w-5 text-[#FF6B00]" />, title: 'AI Intelligence', desc: 'Permission-aware summaries, risk signals & cited next best actions.' },
              ].map((feat) => (
                <Link key={feat.href} href={feat.href} className="block group">
                  <Card className="h-full p-5 hover:-translate-y-1">
                    <div className="mb-3 inline-flex rounded-lg bg-[#FFF3E8] dark:bg-[#FF6B00]/15 p-2.5">
                      {feat.icon}
                    </div>
                    <h3 className="text-sm font-bold flex items-center justify-between group-hover:text-[#FF6B00]">
                      {feat.title}
                      <ArrowRight className="h-3.5 w-3.5 opacity-60 group-hover:translate-x-0.5" />
                    </h3>
                    <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">{feat.desc}</p>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 6. How It Works */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 space-y-8">
          <div className="text-center max-w-2xl mx-auto">
            <Badge variant="neutral">Workflow</Badge>
            <h2 className="mt-2 text-2xl font-bold sm:text-3xl">How ZYRA CRM Works in 4 Steps</h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { step: '01', icon: <Building2 className="h-4 w-4 text-[#FF6B00]" />, title: 'Create Organization', desc: 'Register, verify email, and pick your Industry DNA template to provision stages and currencies.' },
              { step: '02', icon: <Layers className="h-4 w-4 text-[#FF6B00]" />, title: 'Add Your Team', desc: 'Invite members or create verified logins directly with 14 RBAC roles and branch/department scope.' },
              { step: '03', icon: <Activity className="h-4 w-4 text-[#FF6B00]" />, title: 'Manage Customer Work', desc: 'Convert leads, move deals, issue quotes & invoices, track tickets, and log promises.' },
              { step: '04', icon: <TrendingUp className="h-4 w-4 text-[#FF6B00]" />, title: 'Track Results', desc: 'Monitor live KPIs, friction alerts, revenue leakage, and exportable BI reports.' },
            ].map((s) => (
              <Card key={s.step} className="p-5 hover:-translate-y-1 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-black text-[#FF6B00] tabular-nums">{s.step}</span>
                  {s.icon}
                </div>
                <h3 className="text-sm font-bold">{s.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{s.desc}</p>
              </Card>
            ))}
          </div>

          <Card className="p-8 sm:p-10 bg-[#1C1E22] text-[#FAF9F7] border-[#2D3138] flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center md:text-left">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF6B00]">
                <Lock className="h-3.5 w-3.5" /> Multi-Tenant · Zero Cross-Company Leakage
              </div>
              <h2 className="text-xl font-bold sm:text-2xl">Ready to explore ZYRA CRM?</h2>
              <p className="text-sm text-[#FAF9F7]/70 max-w-xl">
                Register your organization workspace free, or explore pre-seeded IT SaaS &amp; Construction environments inside our guided Demo Center.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link href="/demo">
                <Button variant="outline" className="border-[#2D3138] bg-[#26292E] text-[#FAF9F7] hover:bg-[#2D3138]">
                  View Live Demo
                </Button>
              </Link>
              <Link href="/register">
                <Button>
                  Get Started <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </Card>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
