import Link from 'next/link';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { PublicFooter, PublicNavbar } from '@/components/public/public-shell';

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#1C1E22] dark:bg-[#141619] dark:text-[#FAF9F7]">
      <PublicNavbar />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 space-y-6">
        <Badge variant="primary">Legal Â· Terms of Service</Badge>
        <h1 className="text-3xl font-bold tracking-tight">ZYRA CRM Terms of Service</h1>
        <Card className="p-6 space-y-4 text-xs leading-relaxed text-muted-foreground">
          <section className="space-y-1">
            <h2 className="text-sm font-bold text-foreground">1. Workspace Administration &amp; Accounts</h2>
            <p>Organization Owners and Admins are responsible for managing invited team members, role scopes, external portal users, and connected third-party credentials within their tenant workspace.</p>
          </section>
          <section className="space-y-1">
            <h2 className="text-sm font-bold text-foreground">2. Sandbox Billing &amp; Subscriptions</h2>
            <p>During evaluation and sandbox deployment modes, no live payments are charged unless an organization explicitly connects a production payment provider. Plans define seat, lead, and AI token limits configurable by platform operators.</p>
          </section>
          <section className="space-y-1">
            <h2 className="text-sm font-bold text-foreground">3. Acceptable Use &amp; Email Compliance</h2>
            <p>Teams sending emails through Brevo, Resend, or SMTP must comply with applicable anti-spam and consent laws and maintain valid sender authorization.</p>
          </section>
        </Card>
        <Link href="/register"><Button size="sm">Back to Registration</Button></Link>
      </main>
      <PublicFooter />
    </div>
  );
}

