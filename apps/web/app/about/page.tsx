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
    desc: 'Leads, Contacts, Customers, Sales, Marketing, Support, Workflows, AI, Tasks, Finance, Reports, Calendar, Documents, Comms, Portals, Org, Inventory & API.',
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
    icon: <Database className="h-5 w-5 text-[#FF6B00]" />,
    title: 'Real PostgreSQL Multi-Tenancy',
    desc: 'Every workspace runs strictly isolated inside shared infrastructure using signed JWT tenant checks plus PostgreSQL Row-Level Security (RLS).',
  },
  {
    icon: <Building2 className="h-5 w-5 text-[#FF6B00]" />,
    title: 'Who ZYRA CRM Serves',
    desc: 'Built for startups, freelancers, growing SMBs, and multi-branch enterprises across USD global hubs and INR India GST businesses.',
  },
  {
    icon: <Bot className="h-5 w-5 text-[#FF6B00]" />,
    title: 'Auditable ZYRA AI & Retrieval',
    desc: 'Strict permission-aware RAG indexing and deterministic summaries that cite underlying CRM records and separate facts from predictions.',
  },
  {
    icon: <Layers className="h-5 w-5 text-[#FF6B00]" />,
    title: 'External Customer & Partner Portals',
    desc: 'Dedicated portals allow clients to approve quotes, pay invoices, or raise tickets while vendors track assigned fulfillment orders.',
  },
  {
    icon: <Lock className="h-5 w-5 text-[#FF6B00]" />,
    title: 'Zero-Trust Security Practices',
    desc: 'Argon2id hashing, optional TOTP 2FA, AES-256-GCM integration credential vaulting, rotating refresh tokens, and HMAC-signed document links.',
  },
  {
    icon: <Globe2 className="h-5 w-5 text-[#FF6B00]" />,
    title: 'Live Cloud Mail & OpenAPI REST API',
    desc: 'Supports HTTPS email APIs (Brevo & Resend), custom SMTP relays, real delivery tracking, API keys, webhooks, and Swagger OpenAPI specs.',
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#1C1E22] dark:bg-[#141619] dark:text-[#FAF9F7]">
      <PublicNavbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 space-y-14">
        <section className="mx-auto max-w-3xl text-center space-y-4">
          <Badge variant="primary">Item 25 Â· About ZYRA CRM</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
            Built to Replace Disconnected Spreadsheets &amp; Rigid CRM Tools
          </h1>
          <p className="text-base text-muted-foreground sm:text-lg leading-relaxed">
            Our mission is practical: give startups, growing companies, and multi-branch enterprises one connected platform for contacts, sales pipelines, GST billing, customer commitments, support, and operational intelligenceâ€”without hiding behind fake demos.
          </p>
        </section>

        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((p) => (
            <Card key={p.label} className="p-6 hover:-translate-y-1">
              <p className="text-3xl font-black tabular-nums text-[#FF6B00]">{p.stat}</p>
              <h2 className="mt-1 text-base font-semibold">{p.label}</h2>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">{p.desc}</p>
            </Card>
          ))}
        </section>

        <section className="space-y-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#FF6B00]" /> Engineering &amp; Product Principles
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Every module in ZYRA CRM connects directly to transactional PostgreSQL tables, audit trails, and real permission checks.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((c) => (
              <Card key={c.title} className="group p-6 hover:-translate-y-1">
                <div className="mb-3 inline-flex rounded-lg bg-[#FFF3E8] dark:bg-[#FF6B00]/20 p-2.5">
                  {c.icon}
                </div>
                <h3 className="text-base font-semibold transition-colors group-hover:text-[#FF6B00]">
                  {c.title}
                </h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{c.desc}</p>
              </Card>
            ))}
          </div>
        </section>

        <section>
          <Card className="p-8 sm:p-10 bg-[#1C1E22] text-white border-neutral-800 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center md:text-left">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF6B00]">
                <ShieldCheck className="h-4 w-4" /> Team Behind ZYRA CRM &amp; Support Contact
              </div>
              <h2 className="text-2xl font-bold">Start a company workspace or talk directly to our team</h2>
              <p className="text-sm text-neutral-400 max-w-xl">
                Built &amp; maintained by the ZYRA CRM Platform Engineering team. Reach us anytime via our Contact page for onboarding, enterprise evaluation, or technical questions.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link href="/demo">
                <Button variant="outline" className="border-neutral-700 bg-neutral-900 text-white hover:bg-neutral-800">
                  Explore Live Demo
                </Button>
              </Link>
              <Link href="/contact">
                <Button>
                  Contact Team <ArrowRight className="h-4 w-4" />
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
