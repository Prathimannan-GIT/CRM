'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ZaraLogo } from '@/components/brand/zara-logo';
import { Button, Card, Input, PasswordInput } from '@/components/ui/primitives';
import { apiRequest, ApiError } from '@/lib/api-client';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        skipOrgHeader: true,
        body: JSON.stringify({ token, newPassword }),
      });
      toast.success('Password updated! Please sign in.');
      router.push('/login');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-slate-950 p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <ZaraLogo size="lg" />
        </div>
        <Card className="p-6">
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
            <Link href="/login" className="text-[#B45309] dark:text-[#F59E0B] hover:underline">
              Back to Sign In
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

