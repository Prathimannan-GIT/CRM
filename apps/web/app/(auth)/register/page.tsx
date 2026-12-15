'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { registerSchema } from '@zara/validation';
import { z } from 'zod';
import { ZaraLogo } from '@/components/brand/zara-logo';
import { Button, Card, Input } from '@/components/ui/primitives';
import { apiRequest, ApiError } from '@/lib/api-client';
import { AuthUser, OrgSummary, useAuthStore } from '@/store/auth.store';

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);
  const [loading, setLoading] = useState(false);
  const [verifyToken, setVerifyToken] = useState<string | null>(null);
  const [creds, setCreds] = useState<{ email: string; password: string } | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterForm) => {
    setLoading(true);
    try {
      const res = await apiRequest<{ user: { id: string; email: string }; devVerificationToken?: string }>(
        '/auth/register',
        { method: 'POST', skipOrgHeader: true, body: JSON.stringify(values) },
      );
      setCreds({ email: values.email, password: values.password });
      setVerifyToken(res.devVerificationToken || '');
      toast.success('Account created! Please verify your email.');
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.errors?.[0]?.message || err.message
          : 'Registration failed';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!creds?.email) return;
    setLoading(true);
    try {
      const res = await apiRequest<{ sent: boolean; devVerificationToken?: string }>(
        '/auth/resend-verification',
        {
          method: 'POST',
          skipOrgHeader: true,
          body: JSON.stringify({ email: creds.email }),
        },
      );
      if (res.devVerificationToken) {
        setVerifyToken(res.devVerificationToken);
      }
      toast.success('A new verification token has been issued.');
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.errors?.[0]?.message || err.message
          : 'Failed to resend verification token';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndContinue = async () => {
    const trimmedToken = verifyToken?.trim();
    if (!trimmedToken) {
      toast.error('Please enter your email verification token');
      return;
    }
    setLoading(true);
    try {
      await apiRequest('/auth/verify-email', {
        method: 'POST',
        skipOrgHeader: true,
        body: JSON.stringify({ token: trimmedToken }),
      });
      toast.success('Email verified!');
      if (creds) {
        const loginRes = await apiRequest<{
          accessToken: string;
          refreshToken: string;
          user: AuthUser;
          organizations: OrgSummary[];
        }>('/auth/login', {
          method: 'POST',
          skipOrgHeader: true,
          body: JSON.stringify(creds),
        });
        setSession({
          accessToken: loginRes.accessToken,
          refreshToken: loginRes.refreshToken,
          user: loginRes.user,
          organizations: loginRes.organizations || [],
        });
        router.push('/onboarding');
      } else {
        router.push('/login');
      }
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.errors?.[0]?.message || err.message
          : 'Verification failed';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-slate-950 p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <Link href="/" className="inline-block">
            <ZaraLogo size="lg" showTagline />
          </Link>
        </div>

        <Card className="p-6 sm:p-7">
          {verifyToken === null ? (
            <>
              <h1 className="text-xl font-semibold">Create your Zyra CRM Account</h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Step 1 of 2: Register your administrator account, then configure your organization.
              </p>

              <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
                <div>
                  <label className="text-xs font-medium">Full Name</label>
                  <Input placeholder="Jane Doe" {...register('fullName')} className="mt-1" />
                  {errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName.message}</p>}
                </div>

                <div>
                  <label className="text-xs font-medium">Work Email</label>
                  <Input type="email" placeholder="jane@acme.com" {...register('email')} className="mt-1" />
                  {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
                </div>

                <div>
                  <label className="text-xs font-medium">Password</label>
                  <Input
                    type="password"
                    placeholder="Min 8 chars, uppercase + number"
                    {...register('password')}
                    className="mt-1"
                  />
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      At least 8 characters with uppercase, lowercase, and a number.
                    </p>
                    {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
                  </div>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Creating account...' : 'Create Account'}
                </Button>
              </form>
            </>
          ) : (
            <div className="space-y-4">
              <h1 className="text-xl font-semibold">Verify Your Email</h1>
              <p className="text-xs text-muted-foreground">
                We issued a verification token for <b>{creds?.email}</b>. Enter it below to confirm your address and launch workspace onboarding.
              </p>
              <div>
                <label className="text-xs font-medium">Verification Token</label>
                <Input
                  value={verifyToken}
                  onChange={(e) => setVerifyToken(e.target.value)}
                  placeholder="Paste verification token"
                  className="mt-1 font-mono text-xs"
                />
              </div>
              <Button onClick={handleVerifyAndContinue} className="w-full" disabled={loading}>
                {loading ? 'Verifying...' : 'Verify & Continue to Company Setup'}
              </Button>
              {creds?.email && (
                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={handleResendVerification}
                    disabled={loading}
                    className="font-medium text-[#B45309] dark:text-[#F59E0B] hover:underline disabled:opacity-50"
                  >
                    Resend verification token
                  </button>
                  <button
                    type="button"
                    onClick={() => setVerifyToken(null)}
                    disabled={loading}
                    className="text-muted-foreground hover:underline"
                  >
                    Use another email
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="mt-5 text-center text-xs text-muted-foreground">
            Already have an account?{' '}
            <Link href="/login" className="font-medium text-[#B45309] dark:text-[#F59E0B] hover:underline">
              Sign in
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

