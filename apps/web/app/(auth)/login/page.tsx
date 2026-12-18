'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { loginSchema } from '@zyra/validation';
import { z } from 'zod';
import { ZyraLogo } from '@/components/brand/zyra-logo';
import { Button, Card, Input, PasswordInput, Badge } from '@/components/ui/primitives';
import { apiRequest, ApiError } from '@/lib/api-client';
import { AuthUser, OrgSummary, useAuthStore } from '@/store/auth.store';

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);
  const [mfaNeeded, setMfaNeeded] = useState(false);
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginForm) => {
    setLoading(true);
    try {
      const res = await apiRequest<{
        mfaRequired: boolean;
        accessToken?: string;
        refreshToken?: string;
        user?: AuthUser;
        organizations?: OrgSummary[];
      }>('/auth/login', {
        method: 'POST',
        skipOrgHeader: true,
        body: JSON.stringify(values),
      });

      if (res.mfaRequired) {
        setMfaNeeded(true);
        toast.info('Enter your 2FA authenticator code to continue.');
        return;
      }

      if (res.accessToken && res.refreshToken && res.user) {
        setSession({
          accessToken: res.accessToken,
          refreshToken: res.refreshToken,
          user: res.user,
          organizations: res.organizations || [],
        });
        toast.success(`Welcome back, ${res.user.fullName}`);

        const firstOrg = res.organizations?.[0];
        if (res.user.isPlatformAdmin && !firstOrg) {
          router.push('/admin');
        } else if (!firstOrg) {
          router.push('/onboarding');
        } else if (firstOrg.roles.includes('EXTERNAL_CUSTOMER')) {
          router.push('/portal');
        } else if (firstOrg.roles.includes('PARTNER_VENDOR')) {
          router.push('/partner-portal');
        } else {
          router.push('/dashboard');
        }
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  };

  const fillSeedAccount = (email: string, pass: string) => {
    setValue('email', email);
    setValue('password', pass);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAF9F7] dark:bg-[#141619] p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <Link href="/" className="inline-block">
            <ZyraLogo size="lg" showTagline />
          </Link>
        </div>

        <Card className="p-6 sm:p-7">
          <h1 className="text-xl font-semibold text-foreground">Sign in to ZYRA CRM</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Enter your workspace credentials to access your organization.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
            <div>
              <label className="text-xs font-medium text-foreground">Work Email</label>
              <Input
                type="email"
                placeholder="you@company.com"
                {...register('email')}
                className="mt-1"
              />
              {errors.email && <p className="mt-1 text-xs text-[#E05A00]">{errors.email.message}</p>}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-foreground">Password</label>
                <Link href="/forgot-password" className="text-xs text-[#FF6B00] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <PasswordInput
                placeholder="••••••••"
                {...register('password')}
                className="mt-1"
              />
              {errors.password && <p className="mt-1 text-xs text-[#E05A00]">{errors.password.message}</p>}
            </div>

            {mfaNeeded && (
              <div>
                <label className="text-xs font-medium text-foreground">2FA Authenticator Code</label>
                <Input placeholder="6-digit TOTP or backup code" {...register('mfaCode')} className="mt-1" />
              </div>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <div className="mt-4 rounded-lg border border-border bg-neutral-50 dark:bg-neutral-900 p-3 text-[11px] text-muted-foreground">
            <strong className="text-foreground">Enterprise SSO &amp; MFA:</strong> TOTP Authenticator 2FA is supported natively. Optional SAML / OIDC Single Sign-On requires organization IT configuration.
          </div>

          <div className="mt-4 text-center text-xs text-muted-foreground">
            New to ZYRA CRM?{' '}
            <Link href="/register" className="font-medium text-[#FF6B00] hover:underline">
              Create an organization account
            </Link>
          </div>
        </Card>

        <Card className="p-4 bg-neutral-50 dark:bg-neutral-950">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold">Seeded Role &amp; Department Logins (18 Accounts)</span>
            <Badge variant="neutral">Dev Seed</Badge>
          </div>
          <p className="text-[11px] text-muted-foreground mb-2">
            Click any role below to fill credentials. Each internal workspace contains 35+ sample records &amp; department-tuned menus.
          </p>
          <div className="grid grid-cols-1 gap-1.5 max-h-64 overflow-y-auto pr-1 text-[11px]">
            {[
              { label: 'Apex · Owner (All Menus)', email: 'owner@apexcloud.io', pass: 'ZyraDemo!2026' },
              { label: 'Apex · Org Admin (Operations)', email: 'admin@apexcloud.io', pass: 'ZyraDemo!2026' },
              { label: 'Multi-Org · Sales Mgr (Apex + Horizon)', email: 'alex@apexcloud.io', pass: 'ZyraDemo!2026' },
              { label: 'Apex · Department Manager (Sales)', email: 'dept.mgr@apexcloud.io', pass: 'ZyraDemo!2026' },
              { label: 'Apex · Sales Exec (Sales Dept Menus)', email: 'sales.exec@apexcloud.io', pass: 'ZyraDemo!2026' },
              { label: 'Apex · Marketing Mgr (Marketing Menus)', email: 'marketing@apexcloud.io', pass: 'ZyraDemo!2026' },
              { label: 'Apex · Support Exec (Support Menus)', email: 'support@apexcloud.io', pass: 'ZyraDemo!2026' },
              { label: 'Apex · Finance Mgr (Finance Menus)', email: 'finance@apexcloud.io', pass: 'ZyraDemo!2026' },
              { label: 'Apex · HR / Team Mgr (Ops Menus)', email: 'hr@apexcloud.io', pass: 'ZyraDemo!2026' },
              { label: 'Apex · Employee (Ops Menus)', email: 'employee@apexcloud.io', pass: 'ZyraDemo!2026' },
              { label: 'Apex · Read-Only Viewer', email: 'viewer@apexcloud.io', pass: 'ZyraDemo!2026' },
              { label: 'External Customer Portal', email: 'client@northstar.io', pass: 'ZyraDemo!2026' },
              { label: 'Partner Vendor Portal', email: 'vendor@cloudops.io', pass: 'ZyraDemo!2026' },
              { label: 'Horizon · Owner (INR / GST Construction)', email: 'owner@horizonbuilders.in', pass: 'ZyraDemo!2026' },
              { label: 'Horizon · Sales Executive (INR)', email: 'sales@horizonbuilders.in', pass: 'ZyraDemo!2026' },
              { label: 'Horizon · Support Coordinator (INR)', email: 'support@horizonbuilders.in', pass: 'ZyraDemo!2026' },
              { label: 'Horizon · Finance & GST Controller', email: 'finance@horizonbuilders.in', pass: 'ZyraDemo!2026' },
              { label: 'Platform Super Admin', email: 'superadmin@zyracrm.io', pass: 'ZyraAdmin!2026' },
            ].map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => fillSeedAccount(acc.email, acc.pass)}
                className="flex items-center justify-between rounded-md border border-border bg-card px-2.5 py-1.5 text-left transition-all duration-150 hover:border-[#FF6B00] hover:bg-[#FFF3E8]/60 dark:hover:bg-[#1C1E22] hover:-translate-y-0.5 hover:shadow-sm"
              >
                <span className="font-medium truncate">{acc.label}</span>
                <span className="text-muted-foreground ml-2 shrink-0">{acc.email}</span>
              </button>
            ))}
          </div>
        </Card>

        <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-muted-foreground pt-1">
          <Link href="/" className="transition-colors hover:text-[#FF6B00]">Home</Link>
          <span>·</span>
          <Link href="/demo" className="transition-colors hover:text-[#FF6B00]">Live Demo</Link>
          <span>·</span>
          <Link href="/about" className="transition-colors hover:text-[#FF6B00]">About</Link>
          <span>·</span>
          <Link href="/faq" className="transition-colors hover:text-[#FF6B00]">FAQ</Link>
          <span>·</span>
          <Link href="/contact" className="transition-colors hover:text-[#FF6B00]">Contact</Link>
        </div>
      </div>
    </div>
  );
}

