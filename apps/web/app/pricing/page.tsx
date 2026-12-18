'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, Info } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { PublicFooter, PublicNavbar } from '@/components/public/public-shell';
import { API_BASE_URL } from '@/lib/api-client';

interface PublicPlan {
  id: string;
  code: string;
  name: string;
  description: string;
  monthlyPriceCents: number;
  annualPriceCents?: number;
  maxUsers: number;
  maxLeads: number;
  maxAiTokensMonthly: number;
}

export default function PricingPage() {
  const [cycle, setCycle] = useState<'MONTHLY' | 'ANNUAL'>('MONTHLY');

  const { data: plans } = useQuery({
    queryKey: ['public-pricing-plans'],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/subscriptions/plans`);
      if (!res.ok) return [];
      const json = await res.json();
      return (json.data || []) as PublicPlan[];
    },
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#1C1E22] dark:bg-[#141619] dark:text-[#FAF9F7]">
      <PublicNavbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 space-y-12">
        <section className="mx-auto max-w-3xl text-center space-y-4">
          <Badge variant="primary">Item 22 Â· Transparent Plans</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Simple Commercial SaaS Tiers Configured From Your Database
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Compare user seats, lead capacity, AI token quotas, trial terms, and plan upgrade rules.
          </p>

          <div className="inline-flex rounded-lg border border-border bg-neutral-100 dark:bg-neutral-900 p-1">
            <button
              type="button"
              onClick={() => setCycle('MONTHLY')}
              className={cycle === 'MONTHLY' ? 'rounded-md bg-[#FF6B00] px-3 py-1.5 text-xs font-semibold text-white' : 'px-3 py-1.5 text-xs font-medium text-muted-foreground'}
            >
              Monthly Billing
            </button>
            <button
              type="button"
              onClick={() => setCycle('ANNUAL')}
              className={cycle === 'ANNUAL' ? 'rounded-md bg-[#FF6B00] px-3 py-1.5 text-xs font-semibold text-white' : 'px-3 py-1.5 text-xs font-medium text-muted-foreground'}
            >
              Annual Billing
            </button>
          </div>
        </section>

        <Card className="p-4 flex items-start gap-2.5 text-xs bg-[#FFF3E8]/70 dark:bg-[#FF6B00]/10 border-[#FF6B00]/30">
          <Info className="h-4 w-4 text-[#FF6B00] shrink-0 mt-0.5" />
          <p className="text-muted-foreground">
            <strong>Development Sandbox Billing Active:</strong> Pricing, limits, and trial periods are fetched live from PostgreSQL (`subscription_plans`) and configurable by the Platform Super Admin. No live credit card is charged during evaluation or 14-day trials.
          </p>
        </Card>

        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {(plans || []).map((plan) => {
            const monthlyEquiv =
              cycle === 'ANNUAL' && plan.annualPriceCents
                ? Math.round(plan.annualPriceCents / 1200)
                : Math.round(plan.monthlyPriceCents / 100);
            const isPopular = plan.code === 'PROFESSIONAL';
            return (
              <Card
                key={plan.id}
                className={
                  isPopular
                    ? 'flex flex-col justify-between p-6 border-[#FF6B00] shadow-md hover:-translate-y-1'
                    : 'flex flex-col justify-between p-6 hover:-translate-y-1'
                }
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold">{plan.name}</h2>
                    <Badge variant={isPopular ? 'primary' : 'neutral'}>{plan.code}</Badge>
                  </div>
                  <div>
                    <p className="text-3xl font-black tabular-nums">
                      ${monthlyEquiv}
                      <span className="text-xs font-normal text-muted-foreground"> / mo</span>
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {cycle === 'ANNUAL' ? 'Billed annually (sandbox rate)' : 'Billed monthly (sandbox rate)'}
                    </p>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{plan.description}</p>
                  <ul className="space-y-2 text-xs pt-2 border-t border-border">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#FF6B00] shrink-0" />
                      Up to <strong>{plan.maxUsers.toLocaleString()}</strong> team users
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#FF6B00] shrink-0" />
                      Up to <strong>{plan.maxLeads.toLocaleString()}</strong> CRM leads
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#FF6B00] shrink-0" />
                      <strong>{plan.maxAiTokensMonthly.toLocaleString()}</strong> AI tokens/month
                    </li>
                  </ul>
                </div>
                <div className="mt-6 space-y-2">
                  <Link href="/register" className="block">
                    <Button variant={isPopular ? 'primary' : 'outline'} size="sm" className="w-full">
                      Start Trial Workspace <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </section>

        <Card className="p-6 grid gap-6 md:grid-cols-2 items-center">
          <div className="space-y-1.5">
            <h2 className="text-base font-bold">Need Custom Enterprise Limits or Dedicated Deployment?</h2>
            <p className="text-xs text-muted-foreground">
              Upgrade or downgrade plans anytime inside SaaS Subscription settings, cancel renewal before period end, or contact our team for custom onboarding and enterprise quotas.
            </p>
          </div>
          <div className="flex md:justify-end gap-3">
            <Link href="/faq"><Button size="sm" variant="outline">Billing FAQ</Button></Link>
            <Link href="/contact"><Button size="sm">Contact Sales</Button></Link>
          </div>
        </Card>
      </main>

      <PublicFooter />
    </div>
  );
}

