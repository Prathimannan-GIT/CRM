'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, ShieldAlert, Sparkles } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { PublicFooter, PublicNavbar } from '@/components/public/public-shell';

const DEMO_ACCOUNTS = [
  {
    title: '1. IT SaaS Owner (Elena Vance)',
    email: 'owner@apexcloud.io',
    pass: 'ZyraDemo!2026',
    org: 'Apex Cloud Systems (USD Â· IT Software)',
    explore: 'Full admin dashboard, Leads, Customer 360Â°, Quotes, USD Invoices, Workflows & all 13 Signature Engines.',
  },
  {
    title: '2. Construction Owner (Rohan Sharma)',
    email: 'owner@horizonbuilders.in',
    pass: 'ZyraDemo!2026',
    org: 'Horizon Builders Ltd (INR Â· India GST)',
    explore: 'Construction Tender stages, Warehouse SKUs & Orders, and India GST 18% (CGST/SGST) invoicing.',
  },
  {
    title: '3. Multi-Company Manager (Alex Mercer)',
    email: 'alex@apexcloud.io',
    pass: 'ZyraDemo!2026',
    org: 'Both Apex Cloud ($) & Horizon Builders (INR)',
    explore: 'Use the top-bar Organization Switcher to jump between US IT and India Construction live.',
  },
  {
    title: '4. External Customer Portal (Marcus Sterling)',
    email: 'client@northstar.io',
    pass: 'ZyraDemo!2026',
    org: 'Northstar Health Systems Portal',
    explore: 'Restricted portal view: Approve/Decline quotes, view invoices & commitments, submit tickets.',
  },
  {
    title: '5. Partner Vendor Portal (Priya Nair)',
    email: 'vendor@cloudops.io',
    pass: 'ZyraDemo!2026',
    org: 'CloudOps Supply Partner Portal',
    explore: 'Restricted vendor view: Inspect assigned Sales Orders and mark SHIPPED / DELIVERED.',
  },
  {
    title: '6. Platform Super Admin',
    email: 'superadmin@zyracrm.io',
    pass: 'ZyraAdmin!2026',
    org: 'Global SaaS Operator Console',
    explore: 'Manage tenant companies, create users across orgs, configure Global Mail Relay & feature flags.',
  },
];

export default function DemoPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#1C1E22] dark:bg-[#141619] dark:text-[#FAF9F7]">
      <PublicNavbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 space-y-12">
        <section className="max-w-3xl space-y-4">
          <Badge variant="primary">Item 23 Â· Safe Guided Demo Center</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Explore ZYRA CRM Live Using Sample Seeded Workspaces
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            Test every role, workflow, tax model, and signature intelligence screen inside pre-populated evaluation organizations using fictional sample businessesâ€”keeping your real production company data isolated.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/login">
              <Button size="lg">
                Launch Interactive Sign-In <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/register">
              <Button variant="outline" size="lg">Create Clean Own Org</Button>
            </Link>
          </div>
        </section>

        <Card className="p-4 flex items-start gap-2.5 text-xs bg-neutral-50 dark:bg-neutral-950">
          <ShieldAlert className="h-4 w-4 text-[#FF6B00] shrink-0 mt-0.5" />
          <p className="text-muted-foreground">
            <strong>Sample Demo Environment Only:</strong> All demo companies (*Apex Cloud Systems*, *Horizon Builders Ltd*, *Northstar Health Systems*) contain sample seed records created strictly for safe evaluation. On `/login`, click any quick-fill card to fill credentials automatically.
          </p>
        </Card>

        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {DEMO_ACCOUNTS.map((acc) => (
            <Card key={acc.email} className="p-5 flex flex-col justify-between gap-4 hover:-translate-y-1">
              <div className="space-y-2">
                <p className="text-sm font-bold">{acc.title}</p>
                <Badge variant="neutral">{acc.org}</Badge>
                <p className="text-xs text-muted-foreground leading-relaxed pt-1">{acc.explore}</p>
              </div>
              <div className="space-y-2 pt-3 border-t border-border text-xs">
                <div className="rounded bg-neutral-100 dark:bg-neutral-900 p-2 font-mono text-[11px]">
                  <p>Email: {acc.email}</p>
                  <p>Pass: {acc.pass}</p>
                </div>
                <Link href="/login" className="block">
                  <Button size="sm" variant="outline" className="w-full">
                    Open Login &amp; Quick-Fill <ArrowRight className="h-3 w-3" />
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </section>

        <Card className="p-6 space-y-3">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#FF6B00]" /> Suggested 5-Step Guided Walkthrough
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 text-xs text-muted-foreground">
            {[
              '1. Sign in as alex@apexcloud.io and switch between Apex ($) and Horizon (INR).',
              '2. Open /customers -> Northstar Health to inspect Customer 360Â° & Memory Graph.',
              '3. Open /intelligence/friction-radar and click Scan Workspace -> convert alert to Task.',
              '4. Open /reports, apply filters, and export CSV/Excel or send Email Report.',
              '5. Sign in as client@northstar.io to view the restricted Customer Portal.',
            ].map((step) => (
              <div key={step} className="rounded-lg border border-border p-3 flex items-start gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#FF6B00] shrink-0 mt-0.5" />
                <span>{step}</span>
              </div>
            ))}
          </div>
        </Card>
      </main>

      <PublicFooter />
    </div>
  );
}

