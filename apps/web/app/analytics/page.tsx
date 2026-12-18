'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BarChart3, Download, Filter, Mail } from 'lucide-react';
import { Badge, Button, Card, Select } from '@/components/ui/primitives';
import { PublicFooter, PublicNavbar } from '@/components/public/public-shell';

const SAMPLE_REPORTS = {
  ALL: { dealsWon: 14, conversion: '28.4%', revenue: '$142,800', openPipeline: '$386,500', ticketRes: '94.2%' },
  Q4: { dealsWon: 9, conversion: '31.2%', revenue: '$96,400', openPipeline: '$244,000', ticketRes: '96.0%' },
  LAST_30: { dealsWon: 5, conversion: '26.0%', revenue: '$48,200', openPipeline: '$182,500', ticketRes: '91.5%' },
};

export default function AnalyticsPublicPage() {
  const [range, setRange] = useState<'ALL' | 'Q4' | 'LAST_30'>('ALL');
  const metrics = SAMPLE_REPORTS[range];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#1C1E22] dark:bg-[#141619] dark:text-[#FAF9F7]">
      <PublicNavbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 space-y-12">
        <section className="max-w-3xl space-y-4">
          <Badge variant="primary">Analytics &amp; BI Engine</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Live Sales, Revenue, Pipeline &amp; Team Reports With Multi-Format Exports
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            Slice real PostgreSQL data by date range, department, and branchâ€”across Sales Performance, Marketing ROI, Overdue Invoices, Support SLAs, and Custom Report Builder.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/register"><Button size="lg">Get Started <ArrowRight className="h-4 w-4" /></Button></Link>
            <Link href="/demo"><Button variant="outline" size="lg">Open Live Reports in Demo</Button></Link>
          </div>
        </section>

        <Card className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#FF6B00]" />
              <h2 className="text-base font-bold">Interactive Sample BI Report Preview</h2>
              <Badge variant="neutral">Sample Illustrative Numbers</Badge>
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-3.5 w-3.5 text-muted-foreground" />
              <Select value={range} onChange={(e) => setRange(e.target.value as 'ALL' | 'Q4' | 'LAST_30')} className="h-8 w-44 text-xs">
                <option value="ALL">Full Year (Sample)</option>
                <option value="Q4">Q4 Quarter (Sample)</option>
                <option value="LAST_30">Last 30 Days (Sample)</option>
              </Select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: 'Deals Won', val: metrics.dealsWon },
              { label: 'Lead Conversion', val: metrics.conversion },
              { label: 'Revenue Collected', val: metrics.revenue },
              { label: 'Open Pipeline', val: metrics.openPipeline },
              { label: 'SLA Resolution', val: metrics.ticketRes },
            ].map((k) => (
              <Card key={k.label} className="p-4">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{k.label}</p>
                <p className="mt-1 text-xl font-bold tabular-nums">{k.val}</p>
              </Card>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">Built-in Exports Inside CRM:</span>
            <Badge variant="neutral"><Download className="h-3 w-3 mr-1" /> CSV Export</Badge>
            <Badge variant="neutral"><Download className="h-3 w-3 mr-1" /> Excel (.xls)</Badge>
            <Badge variant="neutral"><Download className="h-3 w-3 mr-1" /> Print / Save PDF</Badge>
            <Badge variant="primary"><Mail className="h-3 w-3 mr-1" /> Direct Email Report</Badge>
          </div>
        </Card>
      </main>

      <PublicFooter />
    </div>
  );
}

