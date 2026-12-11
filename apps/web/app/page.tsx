'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Bot,
  Building2,
  CheckCircle2,
  Layers,
  Lock,
  Network,
  Radar,
  ShieldCheck,
} from 'lucide-react';
import { ZaraLogo } from '@/components/brand/zara-logo';
import { Button, Card, Badge } from '@/components/ui/primitives';
import { useAuthStore } from '@/store/auth.store';
import { API_BASE_URL } from '@/lib/api-client';

export default function LandingPage() {
  const router = useRouter();
  const accessToken = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    if (accessToken) {
      router.replace('/dashboard');
    }
  }, [accessToken, router]);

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
    <div className="min-h-screen bg-[#F8FAFC] text-[#111827] dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-border bg-white/90 backdrop-blur dark:bg-slate-900/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <ZaraLogo size="md" />
          <div className="flex items-center gap-2.5">
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Sign In
              </Button>
            </Link>
            <Link href="/register">
              <Button size="sm">Start Free Workspace</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="violet" className="mb-4">
            Enterprise Multi-Tenant Universal SaaS Platform
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl text-[#111827] dark:text-white">
            One Platform. Every Business. Infinite Possibilities.
          </h1>
          <p className="mt-4 text-base text-slate-600 dark:text-slate-400 sm:text-lg">
            ZARA CRM unifies leads, customers, sales pipelines, marketing, support, finance, inventory,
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
          </div>
        </div>

        <section className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: <Building2 className="h-5 w-5 text-[#4F46E5]" />,
              title: 'Industry DNA Engine',
              desc: 'Configure terminology, pipelines, custom fields, and widgets across 12 industries—from IT & Construction to Healthcare & Retail.',
            },
            {
              icon: <ShieldCheck className="h-5 w-5 text-[#7C3AED]" />,
              title: 'PostgreSQL RLS & RBAC',
              desc: 'Complete tenant isolation enforced across API guards, signed storage, Socket.IO rooms, and PostgreSQL Row-Level Security.',
            },
            {
              icon: <Bot className="h-5 w-5 text-[#4F46E5]" />,
              title: 'Zara AI Intelligence',
              desc: 'Permission-aware RAG queries, churn insights, draft generation, and strict separation of database facts from predictions.',
            },
            {
              icon: <Network className="h-5 w-5 text-[#7C3AED]" />,
              title: 'Business Twin & What-If Lab',
              desc: 'Simulate hiring, pricing, retention, and branch expansion against your actual historical operational baseline.',
            },
            {
              icon: <Radar className="h-5 w-5 text-[#4F46E5]" />,
              title: 'Friction & Revenue Leakage Radar',
              desc: 'Detect stalled deals, delayed follow-ups, unbilled completed work, and expiring contracts automatically.',
            },
            {
              icon: <Lock className="h-5 w-5 text-[#7C3AED]" />,
              title: 'Promise Tracker & Trust Passport',
              desc: 'Track every customer commitment with escalation alerts alongside GDPR/CCPA consent and data-subject workflows.',
            },
          ].map((f) => (
            <Card key={f.title} className="p-6">
              <div className="mb-3 inline-flex rounded-lg bg-slate-100 p-2.5 dark:bg-slate-800">{f.icon}</div>
              <h3 className="text-base font-semibold">{f.title}</h3>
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
                <Card key={plan.id} className="flex flex-col justify-between p-5">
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
      </main>
    </div>
  );
}

