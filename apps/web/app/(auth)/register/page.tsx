'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { registerSchema } from '@zyra/validation';
import { z } from 'zod';
import { ZyraLogo } from '@/components/brand/zyra-logo';
import { Button, Card, Input, PasswordInput } from '@/components/ui/primitives';
import { apiRequest, ApiError } from '@/lib/api-client';
import { AuthUser, OrgSummary, useAuthStore } from '@/store/auth.store';

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);
  const [loading, setLoading] = useState(false);
  const [verifyToken, setVerifyToken] = useState<string | null>(null);
  const [emailConfigured, setEmailConfigured] = useState<boolean>(true);
  const [creds, setCreds] = useState<{ email: string; password: string } | null>(null);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tokenFromUrl = params.get('token');
    if (tokenFromUrl) {
      setVerifyToken(tokenFromUrl);
    }
  }, []);

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  const watchedPassword = watch('password') || '';
  const strengthScore = [
    watchedPassword.length >= 8,
    /[A-Z]/.test(watchedPassword),
    /[a-z]/.test(watchedPassword),
    /[0-9]/.test(watchedPassword),
    /[^A-Za-z0-9]/.test(watchedPassword),
  ].filter(Boolean).length;
  const strengthLabel =
    strengthScore <= 1 ? 'Weak' : strengthScore === 2 ? 'Fair' : strengthScore <= 4 ? 'Good' : 'Strong';

  const onSubmit = async (values: RegisterForm) => {
    if (!acceptedTerms) {
      toast.error('Please accept the Terms of Service and Privacy Policy to continue.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{
        user: { id: string; email: string };
        emailConfigured?: boolean;
        devVerificationToken?: string;
      }>(
        '/auth/register',
        { method: 'POST', skipOrgHeader: true, body: JSON.stringify(values) },
      );
      setCreds({ email: values.email, password: values.password });
      setEmailConfigured(res.emailConfigured !== false);
      setVerifyToken(res.devVerificationToken || '');
      toast.success(
        res.emailConfigured === false
          ? 'Account created! SMTP is not configured on the server.'
          : 'Account created! Check your email for the verification token.',
      );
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
      const res = await apiRequest<{ sent: boolean; emailConfigured?: boolean; devVerificationToken?: string }>(
        '/auth/resend-verification',
        {
          method: 'POST',
          skipOrgHeader: true,
          body: JSON.stringify({ email: creds.email }),
        },
      );
      if (typeof res.emailConfigured === 'boolean') {
        setEmailConfigured(res.emailConfigured);
      }
      if (res.devVerificationToken) {
        setVerifyToken(res.devVerificationToken);
      }
      toast.success(
        res.emailConfigured === false
          ? 'New token issued (SMTP not configured on server).'
          : 'A new verification token has been sent to your email.',
      );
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
    <div className="min-h-screen flex items-center justify-center bg-[#FAF9F7] dark:bg-[#141619] p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <Link href="/" className="inline-block">
            <ZyraLogo size="lg" showTagline />
          </Link>
        </div>

        <Card className="p-6 sm:p-7">
          {verifyToken === null ? (
            <>
              <h1 className="text-xl font-semibold">Create your ZYRA CRM Account</h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Step 1 of 2: Register your administrator account, then configure your organization.
              </p>

              <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
                <div>
                  <label className="text-xs font-medium">Full Name</label>
                  <Input placeholder="Jane Doe" {...register('fullName')} className="mt-1" />
                  {errors.fullName && <p className="mt-1 text-xs text-[#E05A00]">{errors.fullName.message}</p>}
                </div>

                <div>
                  <label className="text-xs font-medium">Work Email</label>
                  <Input type="email" placeholder="jane@acme.com" {...register('email')} className="mt-1" />
                  {errors.email && <p className="mt-1 text-xs text-[#E05A00]">{errors.email.message}</p>}
                </div>

                <div>
                  <label className="text-xs font-medium">Password</label>
                  <PasswordInput
                    placeholder="Min 8 chars, uppercase + number"
                    {...register('password')}
                    className="mt-1"
                  />
                  {watchedPassword.length > 0 && (
                    <div className="mt-2 space-y-1">
                      <div className="grid grid-cols-5 gap-1 h-1.5">
                        {[1, 2, 3, 4, 5].map((step) => (
                          <div
                            key={step}
                            className={
                              step <= strengthScore
                                ? strengthScore >= 4
                                  ? 'rounded bg-[#1C1E22] dark:bg-[#FAF9F7]'
                                  : 'rounded bg-[#FF6B00]'
                                : 'rounded bg-neutral-200 dark:bg-neutral-800'
                            }
                          />
                        ))}
                      </div>
                      <p className="text-[11px] font-medium text-muted-foreground">
                        Password strength: <span className="text-foreground">{strengthLabel}</span>
                      </p>
                    </div>
                  )}
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    At least 8 characters with uppercase, lowercase, and a number.
                  </p>
                  {errors.password && <p className="mt-1 text-xs text-[#E05A00]">{errors.password.message}</p>}
                </div>

                <label className="flex items-start gap-2 text-xs text-muted-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    I agree to the{' '}
                    <Link href="/terms" className="font-medium text-[#FF6B00] hover:underline">
                      Terms of Service
                    </Link>{' '}
                    and{' '}
                    <Link href="/privacy-policy" className="font-medium text-[#FF6B00] hover:underline">
                      Privacy Policy
                    </Link>
                    .
                  </span>
                </label>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Creating account...' : 'Create Account'}
                </Button>
              </form>
            </>
          ) : (
            <div className="space-y-4">
              <h1 className="text-xl font-semibold">Verify Your Email</h1>
              <p className="text-xs text-muted-foreground">
                {emailConfigured ? (
                  <>
                    We sent a verification token to {creds?.email ? <b>{creds.email}</b> : 'your email'}. Check your inbox (and spam folder) and paste it below to confirm your address and launch workspace onboarding.
                  </>
                ) : (
                  <>
                    SMTP email delivery is not configured on this server (<code>SMTP_HOST</code> is empty in <code>.env</code>), so no email was sent to {creds?.email ? <b>{creds.email}</b> : 'your address'}.
                    {verifyToken ? ' A development verification token has been pre-filled below.' : ' Configure SMTP settings in .env and click Resend verification token.'}
                  </>
                )}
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
                    className="font-medium text-[#FF6B00] hover:underline disabled:opacity-50"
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
            <Link href="/login" className="font-medium text-[#FF6B00] hover:underline">
              Sign in
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

