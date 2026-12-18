'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Layers } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { PublicFooter, PublicNavbar } from '@/components/public/public-shell';
import { PRODUCT_MODULE_SPECS } from '@/data/site-content';

export default function ProductOverviewPage() {
  const modules = Object.values(PRODUCT_MODULE_SPECS);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#1C1E22] dark:bg-[#141619] dark:text-[#FAF9F7]">
      <PublicNavbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 space-y-12">
        <section className="max-w-3xl space-y-4">
          <Badge variant="primary">Item 7 Â· Product Architecture</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            How Every ZYRA CRM Module Connects Across Your Business
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            Instead of keeping contacts, leads, deals, support tickets, inventory, and invoices trapped in silos, ZYRA CRM connects every record relationally inside PostgreSQL.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/register">
              <Button size="lg">
                Start Workspace <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/demo">
              <Button variant="outline" size="lg">View Live Demo</Button>
            </Link>
          </div>
        </section>

        {/* Relational Data Flow */}
        <Card className="p-6 space-y-4 bg-neutral-50 dark:bg-neutral-950">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#FF6B00]" /> Unified Record Connection Flow
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 text-xs">
            {[
              { step: '1. Inbound Lead', detail: 'Captured via Web Form, CSV, or manual entry with source attribution.' },
              { step: '2. Company & Contacts', detail: 'Converted into a Customer 360Â° profile with multiple stakeholder contacts.' },
              { step: '3. Opportunity & Quote', detail: 'Moved through configurable stages; discounted quotes trigger approvals.' },
              { step: '4. Invoice & Payment', detail: 'Converted to USD/INR GST invoice with immutable partial/full payment logs.' },
              { step: '5. Tasks, Support & AI', detail: 'Follow-ups, SLA tickets, Customer Portal & AI briefs stay linked automatically.' },
            ].map((item) => (
              <div key={item.step} className="rounded-lg border border-border bg-card p-3.5 space-y-1 hover:border-[#FF6B00]/60 transition-colors">
                <p className="font-bold text-[#FF6B00]">{item.step}</p>
                <p className="text-muted-foreground leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </Card>

        {/* All Product Modules */}
        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {modules.map((m) => (
            <Link key={m.slug} href={`/product/${m.slug}`} className="group block">
              <Card className="h-full p-5 flex flex-col justify-between gap-4 hover:-translate-y-1">
                <div className="space-y-2">
                  <Badge variant="neutral">{m.badge}</Badge>
                  <h2 className="text-base font-bold group-hover:text-[#FF6B00]">{m.title}</h2>
                  <p className="text-xs text-muted-foreground leading-relaxed">{m.subtitle}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF6B00]">
                  Explore {m.title} <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </Card>
            </Link>
          ))}
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}

