'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, HelpCircle, Search } from 'lucide-react';
import { Badge, Button, Card, Input } from '@/components/ui/primitives';
import { PublicFooter, PublicNavbar } from '@/components/public/public-shell';
import { FAQ_ITEMS } from '@/data/site-content';

export default function FaqPage() {
  const [search, setSearch] = useState('');
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const items = FAQ_ITEMS.filter((item) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q);
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#1C1E22] dark:bg-[#141619] dark:text-[#FAF9F7]">
      <PublicNavbar />

      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 space-y-8">
        <div className="text-center space-y-3">
          <Badge variant="primary">Item 27 Â· Practical FAQ</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Frequently Asked Questions</h1>
          <p className="text-sm text-muted-foreground">
            Clear answers about organization setup, CSV migration, RBAC roles, security, billing, support, cancellation, and data export.
          </p>
          <div className="relative max-w-md mx-auto pt-2">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-5" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search questions..."
              className="pl-9"
            />
          </div>
        </div>

        <div className="space-y-3">
          {items.map((item, idx) => {
            const open = openIdx === idx;
            return (
              <Card key={item.q} className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenIdx(open ? null : idx)}
                  className="flex w-full items-center justify-between p-4 text-left text-sm font-semibold hover:text-[#FF6B00]"
                >
                  <span className="flex items-center gap-2">
                    <HelpCircle className="h-4 w-4 text-[#FF6B00] shrink-0" />
                    {item.q}
                  </span>
                  <ChevronDown className={open ? 'h-4 w-4 rotate-180 transition-transform' : 'h-4 w-4 transition-transform'} />
                </button>
                {open && (
                  <div className="border-t border-border px-4 py-3 text-xs text-muted-foreground leading-relaxed bg-neutral-50/70 dark:bg-neutral-950/60">
                    {item.a}
                  </div>
                )}
              </Card>
            );
          })}
        </div>

        <Card className="p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold">Have another question?</h2>
            <p className="text-xs text-muted-foreground">Send your question straight to our team via the Contact form.</p>
          </div>
          <Link href="/contact"><Button size="sm">Ask Us Directly</Button></Link>
        </Card>
      </main>

      <PublicFooter />
    </div>
  );
}

