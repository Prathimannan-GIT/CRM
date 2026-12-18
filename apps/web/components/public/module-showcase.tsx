'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Layers, Search } from 'lucide-react';
import { Badge, Button, Card, Input } from '@/components/ui/primitives';
import { PublicFooter, PublicNavbar } from '@/components/public/public-shell';
import type { ProductModuleSpec } from '@/data/site-content';

export function ModuleShowcasePage({ spec }: { spec: ProductModuleSpec }) {
  const [filter, setFilter] = useState('');

  const filteredRows = spec.previewRows.filter((row) => {
    const q = filter.trim().toLowerCase();
    if (!q) return true;
    return row.some((cell) => cell.toLowerCase().includes(q));
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#1C1E22] dark:bg-[#141619] dark:text-[#FAF9F7]">
      <PublicNavbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 space-y-14">
        <section className="space-y-4 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Link href="/" className="hover:text-[#FF6B00]">Home</Link>
            <span>/</span>
            <Link href="/product" className="hover:text-[#FF6B00]">Product</Link>
            <span>/</span>
            <span className="text-[#FF6B00] font-medium">{spec.title}</span>
          </div>
          <Badge variant="primary">{spec.badge}</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{spec.headline}</h1>
          <p className="text-base text-muted-foreground leading-relaxed">{spec.subtitle}</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/register">
              <Button size="lg">
                Get Started Free <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/demo">
              <Button variant="outline" size="lg">
                View Live Demo
              </Button>
            </Link>
          </div>
        </section>

        {/* Interactive Sample Preview */}
        <Card className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold">{spec.previewTitle}</h2>
              <p className="text-xs text-muted-foreground">{spec.sampleNote}</p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-2.5" />
              <Input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filter sample records..."
                className="pl-8 h-8 text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F3F1EE] dark:bg-[#1C1E22] border-b border-border text-[11px] uppercase text-muted-foreground">
                <tr>
                  {spec.previewColumns.map((col) => (
                    <th key={col} className="p-3 whitespace-nowrap">{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={spec.previewColumns.length} className="p-5 text-center text-muted-foreground">
                      No matching sample rows for &ldquo;{filter}&rdquo;.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row, idx) => (
                    <tr key={idx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className={cIdx === 0 ? 'p-3 font-semibold' : 'p-3 text-muted-foreground'}>
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Capabilities */}
        <section className="space-y-5">
          <h2 className="text-2xl font-bold">Key Capabilities</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {spec.capabilities.map((cap) => (
              <Card key={cap.title} className="p-5 hover:-translate-y-0.5 space-y-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#FF6B00] shrink-0" />
                  <h3 className="text-sm font-semibold">{cap.title}</h3>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{cap.detail}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* Record Connections */}
        <Card className="p-6 space-y-3 bg-[#F3F1EE] dark:bg-[#1C1E22]">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Layers className="h-4 w-4 text-[#FF6B00]" />
            Connected CRM Modules
          </div>
          <p className="text-xs text-muted-foreground">
            Records inside {spec.title} connect directly inside the database to these related workspaces:
          </p>
          <div className="flex flex-wrap gap-2">
            {spec.connections.map((conn) => (
              <Link key={conn.href + conn.label} href={conn.href}>
                <Button size="sm" variant="outline">
                  {conn.label} <ArrowRight className="h-3 w-3" />
                </Button>
              </Link>
            ))}
          </div>
        </Card>
      </main>

      <PublicFooter />
    </div>
  );
}

