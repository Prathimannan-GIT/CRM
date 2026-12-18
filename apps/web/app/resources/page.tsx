'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, LifeBuoy, Search, Sparkles } from 'lucide-react';
import { Badge, Button, Card, Input } from '@/components/ui/primitives';
import { PublicFooter, PublicNavbar } from '@/components/public/public-shell';
import { HELP_ARTICLES, RELEASE_NOTES } from '@/data/site-content';

export default function ResourcesPage() {
  const [query, setQuery] = useState('');

  const filtered = HELP_ARTICLES.filter((a) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      a.title.toLowerCase().includes(q) ||
      a.category.toLowerCase().includes(q) ||
      a.summary.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#1C1E22] dark:bg-[#141619] dark:text-[#FAF9F7]">
      <PublicNavbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 space-y-12">
        <section className="max-w-3xl space-y-4">
          <Badge variant="primary">Item 24 Â· Resources &amp; Help Center</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Getting-Started Guides, Tutorials &amp; Platform Release Notes
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            Search step-by-step documentation for setting up organizations, configuring email relays, running workflows, and managing data exports.
          </p>
          <div className="relative max-w-md pt-1">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-3.5" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search docs, mail setup, GST invoices, workflows..."
              className="pl-9"
            />
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[#FF6B00]" /> Documentation &amp; Tutorials
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {filtered.map((a) => (
              <Card key={a.title} className="p-5 hover:-translate-y-0.5 space-y-2">
                <Badge variant="neutral">{a.category}</Badge>
                <h3 className="text-sm font-bold">{a.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{a.summary}</p>
              </Card>
            ))}
            {filtered.length === 0 && (
              <p className="text-xs text-muted-foreground col-span-full">No documentation matches &ldquo;{query}&rdquo;.</p>
            )}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#FF6B00]" /> Platform Release Notes
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {RELEASE_NOTES.map((rel) => (
              <Card key={rel.version} className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold">{rel.version}</h3>
                  <Badge variant="primary">{rel.date}</Badge>
                </div>
                <ul className="space-y-1.5 text-xs text-muted-foreground list-disc pl-4">
                  {rel.notes.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        </section>

        <Card className="p-6 flex flex-wrap items-center justify-between gap-4 bg-neutral-50 dark:bg-neutral-950">
          <div className="flex items-center gap-3">
            <LifeBuoy className="h-6 w-6 text-[#FF6B00] shrink-0" />
            <div>
              <h3 className="text-sm font-bold">Still Need Help or Custom Setup?</h3>
              <p className="text-xs text-muted-foreground">Browse FAQs or reach out directly through our Contact &amp; Support form.</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Link href="/faq"><Button size="sm" variant="outline">View FAQs</Button></Link>
            <Link href="/contact"><Button size="sm">Contact Support <ArrowRight className="h-3.5 w-3.5" /></Button></Link>
          </div>
        </Card>
      </main>

      <PublicFooter />
    </div>
  );
}

