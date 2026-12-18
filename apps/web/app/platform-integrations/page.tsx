'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Key, Mail, Plug, Webhook } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { PublicFooter, PublicNavbar } from '@/components/public/public-shell';

const WORKING_INTEGRATIONS = [
  {
    name: 'Brevo v3 Email API',
    status: 'CONNECTED / CLOUD READY',
    direction: 'Outbound Transactional & Campaign Mail (HTTPS Port 443)',
    data: 'Verification emails, password resets, invoices, quotes, reports, campaigns & invites.',
    setup: 'Verify Gmail/domain sender in Brevo, paste v3 xkeysib API key in Platform Admin or Org Integrations.',
    disconnect: 'Overwrite or switch provider mode inside Integrations / Platform Admin.',
  },
  {
    name: 'Resend Email API & Custom SMTP',
    status: 'CONNECTED / CONFIGURABLE',
    direction: 'Outbound Mail Relay (HTTPS Port 443 or TCP 587/465)',
    data: 'All CRM email templates, Communication Hub messages & workflow mail actions.',
    setup: 'Enter Resend API key or SMTP host/port/username/password; validate with built-in Test Send.',
    disconnect: 'Switch to Sandbox mode or clear credentials under Integrations.',
  },
  {
    name: 'REST API Keys (v1 OpenAPI / Swagger)',
    status: 'LIVE ENDPOINTS (/api/docs)',
    direction: 'Bi-directional REST JSON API',
    data: 'Leads, Customers, Opportunities, Invoices, Tasks, Tickets & Reports scoped by tenant.',
    setup: 'Generate scoped API key once inside Integrations -> API Keys (hashed with SHA-256).',
    disconnect: 'Click the Revoke (trash) icon anytime to invalidate the key immediately.',
  },
  {
    name: 'Signed Outgoing Webhooks (HMAC-SHA256)',
    status: 'LIVE SIGNATURE ENGINE',
    direction: 'Outbound Event Push',
    data: 'Subscribed CRM events such as lead.created and invoice.paid with X-Zyra-Signature.',
    setup: 'Register HTTPS endpoint URL in Integrations -> Outgoing Webhooks and trigger Test Signature.',
    disconnect: 'Remove or disable webhook subscriptions from your Integrations console.',
  },
  {
    name: 'Payment, SMS, WhatsApp, Calendar & LLM Adapters',
    status: 'CONFIGURABLE ADAPTERS (SANDBOX / LIVE)',
    direction: 'Adapter-Controlled API Integration',
    data: 'Stripe, Razorpay, Twilio, WhatsApp Business, Google Calendar, Slack, OpenAI, Gemini & Claude.',
    setup: 'Open Configure Adapter in Integrations, choose Sandbox or Live mode, and store encrypted API key (AES-256-GCM).',
    disconnect: 'Switch adapter back to Sandbox mode or overwrite stored credentials anytime.',
  },
];

export default function IntegrationsPublicPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#1C1E22] dark:bg-[#141619] dark:text-[#FAF9F7]">
      <PublicNavbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 space-y-12">
        <section className="max-w-3xl space-y-4">
          <Badge variant="primary">Item 20 Â· Transparent Integrations</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Real Working Email Relays, API Keys, Webhooks &amp; Configurable Adapters
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            ZYRA CRM only claims live integrations that are actually implemented and testableâ€”showing real delivery logs, Sandbox vs. Live status, and clear disconnect controls.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/register"><Button size="lg">Get Started <ArrowRight className="h-4 w-4" /></Button></Link>
            <Link href="/demo"><Button variant="outline" size="lg">Test in Demo Workspace</Button></Link>
          </div>
        </section>

        <section className="grid gap-5 md:grid-cols-2">
          {WORKING_INTEGRATIONS.map((intg) => (
            <Card key={intg.name} className="p-6 space-y-3 hover:-translate-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold flex items-center gap-2">
                  <Plug className="h-4 w-4 text-[#FF6B00]" /> {intg.name}
                </h2>
                <Badge variant="primary">{intg.status}</Badge>
              </div>
              <div className="space-y-1.5 text-xs">
                <p><strong>Sync Direction:</strong> <span className="text-muted-foreground">{intg.direction}</span></p>
                <p><strong>Supported Data:</strong> <span className="text-muted-foreground">{intg.data}</span></p>
                <p><strong>Setup &amp; Permissions:</strong> <span className="text-muted-foreground">{intg.setup} Requires <code className="font-mono">integrations:manage</code> permission.</span></p>
                <p><strong>How to Disconnect:</strong> <span className="text-muted-foreground">{intg.disconnect}</span></p>
              </div>
            </Card>
          ))}
        </section>

        <Card className="p-6 flex flex-wrap items-center justify-between gap-4 bg-neutral-50 dark:bg-neutral-950">
          <div className="flex items-center gap-3 text-xs">
            <Key className="h-5 w-5 text-[#FF6B00] shrink-0" />
            <Webhook className="h-5 w-5 text-[#1C1E22] dark:text-white shrink-0" />
            <Mail className="h-5 w-5 text-[#FF6B00] shrink-0" />
            <div>
              <p className="font-bold text-sm">Encrypted Secret Storage (AES-256-GCM)</p>
              <p className="text-muted-foreground">Third-party credentials never touch frontend storage and are encrypted server-side in PostgreSQL.</p>
            </div>
          </div>
          <Link href="/security"><Button size="sm" variant="outline">Review Security Details</Button></Link>
        </Card>
      </main>

      <PublicFooter />
    </div>
  );
}

