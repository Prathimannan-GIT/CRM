'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { INDUSTRY_DNA_PACKS } from '@zyra/shared-types';
import { ArrowRight, Building2, CheckCircle2, Layers, Settings2 } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { PublicFooter, PublicNavbar } from '@/components/public/public-shell';

export default function SolutionsPage() {
  const [selectedCode, setSelectedCode] = useState(INDUSTRY_DNA_PACKS[0].code);
  const pack = INDUSTRY_DNA_PACKS.find((p) => p.code === selectedCode) || INDUSTRY_DNA_PACKS[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#1C1E22] dark:bg-[#141619] dark:text-[#FAF9F7]">
      <PublicNavbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 space-y-12">
        <section className="max-w-3xl space-y-4">
          <Badge variant="primary">Item 16 Â· ZYRA Industry DNA</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            One Unified Platform Tailored Automatically to 12 Industries
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            Instead of maintaining ten separate products, selecting an industry during onboarding configures ZYRA CRM&apos;s terminology, enabled modules, pipeline stages, custom fields, and starter workflowsâ€”all customizable anytime.
          </p>
        </section>

        {/* Interactive 12-Industry Selector */}
        <section className="grid gap-6 lg:grid-cols-12 items-start">
          <div className="lg:col-span-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
            {INDUSTRY_DNA_PACKS.map((p) => (
              <button
                key={p.code}
                type="button"
                onClick={() => setSelectedCode(p.code)}
                className={
                  selectedCode === p.code
                    ? 'rounded-xl border border-[#FF6B00] bg-[#FF6B00] p-3.5 text-left text-white shadow-sm'
                    : 'rounded-xl border border-border bg-card p-3.5 text-left hover:border-[#FF6B00]/60 hover:shadow-sm transition-all'
                }
              >
                <p className="text-sm font-bold">{p.name}</p>
                <p className={selectedCode === p.code ? 'text-[11px] text-[#FAF9F7]/90 mt-0.5 line-clamp-1' : 'text-[11px] text-muted-foreground mt-0.5 line-clamp-1'}>
                  {p.terminology.leadLabel} Â· {p.terminology.dealLabel}
                </p>
              </button>
            ))}
          </div>

          <Card className="lg:col-span-8 p-6 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
              <div>
                <Badge variant="primary">{pack.code}</Badge>
                <h2 className="mt-2 text-2xl font-bold">{pack.name}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{pack.description}</p>
              </div>
              <Link href="/register">
                <Button size="sm">
                  Use {pack.name} Pack <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-border p-4 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#FF6B00] flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5" /> What Changes in Terminology
                </h3>
                <ul className="space-y-1.5 text-xs">
                  <li><strong>Customer Label:</strong> {pack.terminology.customerLabel}</li>
                  <li><strong>Lead Label:</strong> {pack.terminology.leadLabel}</li>
                  <li><strong>Opportunity / Deal Label:</strong> {pack.terminology.dealLabel}</li>
                  <li><strong>Ticket Label:</strong> {pack.terminology.ticketLabel}</li>
                  <li><strong>Project Label:</strong> {pack.terminology.projectLabel}</li>
                </ul>
              </div>

              <div className="rounded-xl border border-border p-4 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#FF6B00] flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5" /> Enabled Modules
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {pack.enabledModules.map((mod) => (
                    <Badge key={mod} variant="neutral">{mod}</Badge>
                  ))}
                </div>
                <p className="text-[11px] text-muted-foreground pt-1">
                  Admins can toggle modules (such as Inventory) on or off anytime.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Configured Pipeline Stages ({pack.pipelineStages.length})
              </h3>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {pack.pipelineStages.map((s) => (
                  <div key={s.name} className="rounded-lg border border-border p-3 text-xs">
                    <p className="font-semibold">{s.name}</p>
                    <p className="text-[11px] text-[#FF6B00] font-mono mt-0.5">{s.probability}% Win Prob.</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 pt-2 border-t border-border text-xs">
              <div className="space-y-1.5">
                <h3 className="font-bold flex items-center gap-1.5">
                  <Settings2 className="h-3.5 w-3.5 text-[#FF6B00]" /> Default Custom Fields
                </h3>
                {pack.customFields.length === 0 ? (
                  <p className="text-muted-foreground">Blank canvas ready for custom field definitions.</p>
                ) : (
                  pack.customFields.map((f) => (
                    <p key={f.key} className="text-muted-foreground">
                      <CheckCircle2 className="inline h-3 w-3 text-[#FF6B00] mr-1" />
                      {f.entityType}: <strong>{f.label}</strong> ({f.fieldType})
                    </p>
                  ))
                )}
              </div>
              <div className="space-y-1.5">
                <h3 className="font-bold">Default Starter Automation</h3>
                <p className="text-muted-foreground">{pack.defaultWorkflowName}</p>
              </div>
            </div>
          </Card>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}

