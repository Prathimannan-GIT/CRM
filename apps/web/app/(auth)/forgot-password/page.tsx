'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { ZyraLogo } from '@/components/brand/zyra-logo';
import { Button, Card, Input } from '@/components/ui/primitives';
import { apiRequest, ApiError } from '@/lib/api-client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [devResetToken, setDevResetToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiRequest<{ sent: boolean; devResetToken?: string }>('/auth/forgot-password', {
        method: 'POST',
        skipOrgHeader: true,
        body: JSON.stringify({ email }),
      });
      setDevResetToken(res.devResetToken || '');
      toast.success('If an account exists, reset instructions were generated.');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAF9F7] dark:bg-[#141619] p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <Link href="/" className="inline-block">
            <ZyraLogo size="lg" />
          </Link>
        </div>
        <Card className="p-6">
          <h1 className="text-lg font-semibold">Reset Password</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Enter your account email to receive a password reset token.
          </p>
          <form onSubmit={submit} className="mt-4 space-y-4">
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
            />
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Sending...' : 'Request Reset Token'}
            </Button>
          </form>
          {devResetToken && (
            <div className="mt-4 rounded-lg border border-border bg-muted p-3 text-xs">
              <p className="font-medium">Development Reset Token:</p>
              <p className="mt-1 font-mono break-all">{devResetToken}</p>
              <Link
                href={`/reset-password?token=${encodeURIComponent(devResetToken)}`}
                className="mt-2 inline-block font-medium text-[#FF6B00] hover:underline"
              >
                Continue to Reset Password →
              </Link>
            </div>
          )}
          <div className="mt-4 text-center text-xs">
            <Link href="/login" className="text-[#FF6B00] hover:underline">
              Back to Sign In
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

