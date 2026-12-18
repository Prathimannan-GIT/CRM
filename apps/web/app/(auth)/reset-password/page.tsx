'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { ZyraLogo } from '@/components/brand/zyra-logo';
import { Button, Card, Input, PasswordInput } from '@/components/ui/primitives';
import { apiRequest, ApiError } from '@/lib/api-client';

export default function ResetPasswordPage() {
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [succeeded, setSucceeded] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get('token');
    if (t) setToken(t);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        skipOrgHeader: true,
        body: JSON.stringify({ token, newPassword }),
      });
      setSucceeded(true);
      toast.success('Password updated! Please sign in.');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Reset failed');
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
          {succeeded ? (
            <div className="text-center space-y-4 py-2">
              <CheckCircle2 className="h-10 w-10 text-[#FF6B00] mx-auto" />
              <h1 className="text-lg font-semibold">Password Successfully Updated</h1>
              <p className="text-xs text-muted-foreground">
                Your ZYRA CRM password has been reset. You can now sign in with your new credentials.
              </p>
              <Link href="/login" className="block">
                <Button className="w-full">Continue to Sign In</Button>
              </Link>
            </div>
          ) : (
            <>
              <h1 className="text-lg font-semibold">Set New Password</h1>
              <form onSubmit={submit} className="mt-4 space-y-4">
                <div>
                  <label className="text-xs font-medium">Reset Token</label>
                  <Input value={token} onChange={(e) => setToken(e.target.value)} required className="mt-1 font-mono text-xs" />
                </div>
                <div>
                  <label className="text-xs font-medium">New Password</label>
                  <PasswordInput value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required className="mt-1" />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Updating...' : 'Update Password'}
                </Button>
              </form>
              <div className="mt-4 text-center text-xs">
                <Link href="/login" className="text-[#FF6B00] hover:underline">
                  Back to Sign In
                </Link>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
