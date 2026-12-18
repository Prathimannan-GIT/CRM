'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Database, FileCheck, KeyRound, Lock, Shield, ShieldCheck, Users } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { PublicFooter, PublicNavbar } from '@/components/public/public-shell';

const SECURITY_CONTROLS = [
  {
    icon: <Database className="h-5 w-5 text-[#FF6B00]" />,
    title: 'Multi-Tenant Isolation & PostgreSQL RLS',
    desc: 'Every tenant table scopes data with organization_id and activates PostgreSQL Row-Level Security (app.current_organization_id) inside database transactionsâ€”preventing cross-company data access even below the API layer.',
  },
  {
    icon: <Users className="h-5 w-5 text-[#FF6B00]" />,
    title: 'Granular Roles & Record Scope Enforcement',
    desc: '14 system roles plus Custom Roles enforce module permissions and OWN, DEPARTMENT, BRANCH, or ALL record visibility on the NestJS server before data leaves PostgreSQL.',
  },
  {
    icon: <KeyRound className="h-5 w-5 text-[#FF6B00]" />,
    title: 'Argon2id Passwords, JWT Rotation & TOTP 2FA',
    desc: 'Passwords are hashed with Argon2id (never stored in plain text). Refresh tokens rotate on use with reuse detection, and optional TOTP Authenticator 2FA plus Logout All Devices protect user sessions.',
  },
  {
    icon: <Lock className="h-5 w-5 text-[#FF6B00]" />,
    title: 'AES-256-GCM Secret Vault & Signed File Links',
    desc: 'Integration API keys and mail secrets are encrypted server-side using AES-256-GCM. Private documents require HMAC-SHA256 signed expiring download URLs verified on request.',
  },
  {
    icon: <FileCheck className="h-5 w-5 text-[#FF6B00]" />,
    title: 'Audit Logs & Financial Immutability',
    desc: 'Sensitive security actions (role updates, member provisioning, login attempts, integration updates) record timestamped AuditLogs, while payment allocations avoid silent ledger overwrites.',
  },
  {
    icon: <ShieldCheck className="h-5 w-5 text-[#FF6B00]" />,
    title: 'Backups & Customer Trust Passport',
    desc: 'Organizations manage backups via managed PostgreSQL snapshots/restores (e.g., Neon/AWS RDS) and track consent records plus Export/Correction/Deletion requests via Customer Trust Passport.',
  },
];

export default function SecurityPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#1C1E22] dark:bg-[#141619] dark:text-[#FAF9F7]">
      <PublicNavbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 space-y-12">
        <section className="max-w-3xl space-y-4">
          <Badge variant="primary">Item 21 Â· Security &amp; Privacy</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Engineered From PostgreSQL Up for Tenant Isolation &amp; Accountability
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            Below is an accurate summary of the authentication, encryption, database isolation, audit logging, and privacy workflows implemented in ZYRA CRMâ€”with zero exaggerated claims.
          </p>
        </section>

        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SECURITY_CONTROLS.map((c) => (
            <Card key={c.title} className="p-6 hover:-translate-y-1 space-y-3">
              <div className="inline-flex rounded-lg bg-[#FFF3E8] dark:bg-[#FF6B00]/20 p-2.5">{c.icon}</div>
              <h2 className="text-base font-bold">{c.title}</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">{c.desc}</p>
            </Card>
          ))}
        </section>

        <Card className="p-6 flex flex-wrap items-center justify-between gap-4 bg-[#1C1E22] text-white border-neutral-800">
          <div className="flex items-center gap-3 text-xs">
            <Shield className="h-6 w-6 text-[#FF6B00] shrink-0" />
            <div>
              <p className="text-sm font-bold">Need Privacy Policy or Terms Details?</p>
              <p className="text-neutral-400">Inspect our Privacy Policy or submit a security question directly to our team.</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Link href="/privacy-policy"><Button size="sm" variant="outline" className="border-neutral-700 bg-neutral-900 text-white hover:bg-neutral-800">Privacy Policy</Button></Link>
            <Link href="/contact"><Button size="sm">Contact Security <ArrowRight className="h-3.5 w-3.5" /></Button></Link>
          </div>
        </Card>
      </main>

      <PublicFooter />
    </div>
  );
}

