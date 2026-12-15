'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Bot,
  Building2,
  CheckCircle2,
  Lock,
  Network,
  Radar,
  ShieldCheck,
} from 'lucide-react';
import { Button, Card, Badge } from '@/components/ui/primitives';
import { PublicFooter, PublicNavbar } from '@/components/public/public-shell';
import { API_BASE_URL } from '@/lib/api-client';

export default function LandingPage() {
  const { data: plans } = useQuery({
    queryKey: ['public-plans'],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/subscriptions/plans`);
      if (!res.ok) return [];
      const json = await res.json();
      return (json.data || []) as Array<{
        id: string;
        code: string;
        name: string;
        description: string;
        monthlyPriceCents: number;
        maxUsers: number;
        maxLeads: number;
      }>;
    },
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#111827] dark:bg-slate-950 dark:text-slate-100">
      <PublicNavbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="violet" className="mb-4">
            Enterprise Multi-Tenant Universal SaaS Platform
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl text-[#111827] dark:text-white">
            One Platform. Every Business. Infinite Possibilities.
          </h1>
          <p className="mt-4 text-base text-slate-600 dark:text-slate-400 sm:text-lg">
            ZYRA CRM unifies leads, customers, sales pipelines, marketing, support, finance, inventory,
            no-code workflows, and 13 signature intelligence engines inside a strictly isolated multi-tenant architecture.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/register">
              <Button size="lg">
                Register Organization <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/login">
              <Button variant="outline" size="lg">
                Sign In to Workspace
              </Button>
            </Link>
            <Link href="/about">
              <Button variant="ghost" size="lg">
                About Platform
              </Button>
            </Link>
          </div>
        </div>

        <section className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: <Building2 className="h-5 w-5 text-[#B45309]" />,
              title: 'Industry DNA Engine',
              desc: 'Configure terminology, pipelines, custom fields, and widgets across 12 industries—from IT & Construction to Healthcare & Retail.',
            },
            {
              icon: <ShieldCheck className="h-5 w-5 text-[#047857]" />,
              title: 'PostgreSQL RLS & RBAC',
              desc: 'Complete tenant isolation enforced across API guards, signed storage, Socket.IO rooms, and PostgreSQL Row-Level Security.',
            },
            {
              icon: <Bot className="h-5 w-5 text-[#B45309]" />,
              title: 'Zyra AI Intelligence',
              desc: 'Permission-aware RAG queries, churn insights, draft generation, and strict separation of database facts from predictions.',
            },
            {
              icon: <Network className="h-5 w-5 text-[#047857]" />,
              title: 'Business Twin & What-If Lab',
              desc: 'Simulate hiring, pricing, retention, and branch expansion against your actual historical operational baseline.',
            },
            {
              icon: <Radar className="h-5 w-5 text-[#B45309]" />,
              title: 'Friction & Revenue Leakage Radar',
              desc: 'Detect stalled deals, delayed follow-ups, unbilled completed work, and expiring contracts automatically.',
            },
            {
              icon: <Lock className="h-5 w-5 text-[#047857]" />,
              title: 'Promise Tracker & Trust Passport',
              desc: 'Track every customer commitment with escalation alerts alongside GDPR/CCPA consent and data-subject workflows.',
            },
          ].map((f) => (
            <Card key={f.title} className="group p-6 hover:-translate-y-1">
              <div className="mb-3 inline-flex rounded-lg bg-slate-100 p-2.5 transition-colors duration-200 group-hover:bg-[#B45309]/10 dark:bg-slate-800 dark:group-hover:bg-[#D97706]/20">
                {f.icon}
              </div>
              <h3 className="text-base font-semibold transition-colors group-hover:text-[#B45309] dark:group-hover:text-[#F59E0B]">
                {f.title}
              </h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{f.desc}</p>
            </Card>
          ))}
        </section>

        {plans && plans.length > 0 && (
          <section className="mt-16">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold">Commercial SaaS Subscription Plans</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Sandbox billing active for development; configurable by platform administrators.
              </p>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {plans.map((plan) => (
                <Card key={plan.id} className="flex flex-col justify-between p-5 hover:-translate-y-1">
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold">{plan.name}</h3>
                      <Badge variant="primary">{plan.code}</Badge>
                    </div>
                    <p className="mt-2 text-2xl font-bold tabular-nums">
                      ${(plan.monthlyPriceCents / 100).toFixed(0)}
                      <span className="text-xs font-normal text-muted-foreground"> / mo</span>
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">{plan.description}</p>
                    <ul className="mt-4 space-y-1.5 text-xs">
                      <li className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        Up to {plan.maxUsers.toLocaleString()} users
                      </li>
                      <li className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        Up to {plan.maxLeads.toLocaleString()} leads
                      </li>
                    </ul>
                  </div>
                  <Link href="/register" className="mt-5 block">
                    <Button variant="outline" className="w-full" size="sm">
                      Get Started
                    </Button>
                  </Link>
                </Card>
              ))}
            </div>
          </section>
        )}

        <section className="mt-16">
          <Card className="p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6 border-[#B45309]/30 bg-gradient-to-br from-amber-50/60 via-white to-emerald-50/40 dark:from-[#1C1917] dark:via-slate-900 dark:to-emerald-950/20">
            <div className="space-y-2 text-center md:text-left">
              <h2 className="text-xl font-bold sm:text-2xl">Need a guided demo or multi-branch rollout?</h2>
              <p className="text-sm text-muted-foreground max-w-xl">
                Connect with our team to explore custom Industry DNA templates, India GST &amp; multi-currency workflows, or dedicated enterprise onboarding.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link href="/about">
                <Button variant="outline">Explore Story</Button>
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
