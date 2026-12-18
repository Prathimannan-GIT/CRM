import Link from 'next/link';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { PublicFooter, PublicNavbar } from '@/components/public/public-shell';

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#1C1E22] dark:bg-[#141619] dark:text-[#FAF9F7]">
      <PublicNavbar />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 space-y-6">
        <Badge variant="primary">Legal Â· Privacy Policy</Badge>
        <h1 className="text-3xl font-bold tracking-tight">ZYRA CRM Privacy Policy</h1>
        <Card className="p-6 space-y-4 text-xs leading-relaxed text-muted-foreground">
          <section className="space-y-1">
            <h2 className="text-sm font-bold text-foreground">1. Organization Data Isolation</h2>
            <p>Each organization workspace on ZYRA CRM is isolated by tenant identifier (`organization_id`) and PostgreSQL Row-Level Security. Platform administrators do not implicitly access private customer, lead, deal, or invoice records.</p>
          </section>
          <section className="space-y-1">
            <h2 className="text-sm font-bold text-foreground">2. Credentials &amp; Security</h2>
            <p>Account passwords are hashed using Argon2id and never stored in plain text. Third-party API keys and SMTP credentials are encrypted at rest with AES-256-GCM. File downloads use short-lived HMAC-SHA256 signatures.</p>
          </section>
          <section className="space-y-1">
            <h2 className="text-sm font-bold text-foreground">3. Consent &amp; Data Subject Rights</h2>
            <p>Organizations manage marketing consent flags and process data access, correction, export, and deletion requests through Customer Trust Passport (`/intelligence/trust-passport`).</p>
          </section>
        </Card>
        <Link href="/contact"><Button size="sm" variant="outline">Contact Privacy Support</Button></Link>
      </main>
      <PublicFooter />
    </div>
  );
}

