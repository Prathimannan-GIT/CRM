'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bot,
  Building2,
  Database,
  Globe2,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { PublicFooter, PublicNavbar } from '@/components/public/public-shell';

const PILLARS = [
  {
    stat: '18',
    label: 'Core CRM Modules',
    desc: 'Leads, Customers, Sales, Marketing, Helpdesk, Workflows, AI, Tasks, Finance, Reports, Calendar, Documents, Comms, Portals, Org, Inventory & API.',
  },
  {
    stat: '13',
    label: 'Signature Engines',
    desc: 'Business Twin, Promise Tracker, Memory Graph, Friction Radar, What-If Lab, Effort Meter, Continuity, Time Machine, Trust Passport & more.',
  },
  {
    stat: '12',
    label: 'Industry DNA Packs',
    desc: 'Adapts modules, pipeline stages, custom fields, and labels across IT, Construction, Healthcare, Education, Real Estate & Retail.',
  },
  {
    stat: '14',
    label: 'Built-In RBAC Roles',
    desc: 'Granular module, department, branch, and record-ownership controls backed by database-level PostgreSQL Row-Level Security.',
  },
];

const CAPABILITIES = [
  {
    icon: <Database className="h-5 w-5 text-[#B45309]" />,
    title: 'Real PostgreSQL Multi-Tenancy',
    desc: 'Every workspace runs strictly isolated inside shared infrastructure using signed JWT tenant checks plus PostgreSQL Row-Level Security (RLS).',
  },
  {
    icon: <Building2 className="h-5 w-5 text-[#047857]" />,
    title: 'Multi-Company & Multi-Currency Ready',
    desc: 'Operate multiple branches and legal entities—from USD SaaS hubs to INR Construction firms with India GST (CGST / SGST / IGST) breakdowns.',
  },
  {
    icon: <Bot className="h-5 w-5 text-[#B45309]" />,
    title: 'Auditable Zyra AI & Retrieval',
    desc: 'Strict permission-aware RAG indexing and deterministic summaries that cite underlying CRM records and separate facts from predictions.',
  },
  {
    icon: <Layers className="h-5 w-5 text-[#047857]" />,
    title: 'External Customer & Partner Portals',
    desc: 'Dedicated portals allow clients to approve quotes, pay invoices, or raise tickets while vendors track assigned fulfillment orders.',
  },
  {
    icon: <Lock className="h-5 w-5 text-[#B45309]" />,
    title: 'Zero-Trust Security Practices',
    desc: 'Argon2id hashing, optional TOTP 2FA, AES-256-GCM integration credential vaulting, rotating refresh tokens, and HMAC-signed document links.',
  },
  {
    icon: <Globe2 className="h-5 w-5 text-[#047857]" />,
    title: 'Live Cloud Mail & Webhooks',
    desc: 'Supports HTTPS email APIs (Brevo & Resend), custom SMTP relays, real delivery tracking, REST API keys, and Swagger OpenAPI specs.',
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#111827] dark:bg-slate-950 dark:text-slate-100">
      <PublicNavbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 space-y-16">
        <section className="mx-auto max-w-3xl text-center space-y-4">
          <Badge variant="violet">About ZYRA CRM</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl text-[#111827] dark:text-white">
            Built to Replace Disconnected Spreadsheets &amp; Rigid CRM Tools
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-400 sm:text-lg leading-relaxed">
            Most businesses outgrow basic contact lists quickly, only to get stuck stitching together separate apps for sales, GST invoicing, customer support, promises, and analytics. ZYRA CRM unifies all operations in one high-trust, customizable operating system.
          </p>
        </section>

        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((p) => (
            <Card key={p.label} className="p-6 hover:-translate-y-1">
              <p className="text-3xl font-bold tabular-nums text-[#B45309] dark:text-[#F59E0B]">{p.stat}</p>
              <h2 className="mt-1 text-base font-semibold">{p.label}</h2>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">{p.desc}</p>
            </Card>
          ))}
        </section>

        <section className="space-y-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#B45309]" /> Engineering &amp; Product Principles
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Every module in ZYRA CRM connects directly to transactional PostgreSQL tables, audit trails, and real permission checks.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((c) => (
              <Card key={c.title} className="group p-6 hover:-translate-y-1">
                <div className="mb-3 inline-flex rounded-lg bg-slate-100 p-2.5 transition-colors duration-200 group-hover:bg-[#B45309]/10 dark:bg-slate-800">
                  {c.icon}
                </div>
                <h3 className="text-base font-semibold transition-colors group-hover:text-[#B45309] dark:group-hover:text-[#F59E0B]">
                  {c.title}
                </h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{c.desc}</p>
              </Card>
            ))}
          </div>
        </section>

        <section>
          <Card className="p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center md:text-left">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="h-4 w-4" /> Ready to Evaluate ZYRA CRM?
              </div>
              <h2 className="text-2xl font-bold">Start a company workspace or talk to our team</h2>
              <p className="text-sm text-muted-foreground max-w-xl">
                Test both the IT SaaS USD workspace and the Construction INR + India GST workspace using our seeded demo logins, or register your own company in 60 seconds.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link href="/login">
                <Button variant="outline">Try Demo Accounts</Button>
              </Link>
              <Link href="/contact">
                <Button>
                  Contact Us <ArrowRight className="h-4 w-4" />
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

