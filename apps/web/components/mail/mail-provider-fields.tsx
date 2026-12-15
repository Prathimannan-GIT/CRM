'use client';

import React from 'react';
import { Button, Input, PasswordInput } from '@/components/ui/primitives';

export type MailTransport = 'BREVO_API' | 'RESEND_API' | 'SMTP';

interface MailProviderFieldsProps {
  transport: MailTransport;
  onTransportChange: (next: MailTransport) => void;
  host: string;
  onHostChange: (v: string) => void;
  port: string;
  onPortChange: (v: string) => void;
  secure: boolean;
  onSecureChange: (v: boolean) => void;
  user: string;
  onUserChange: (v: string) => void;
  pass: string;
  onPassChange: (v: string) => void;
  fromEmail: string;
  onFromEmailChange: (v: string) => void;
  hasSavedSecret?: boolean;
}

export function MailProviderFields({
  transport,
  onTransportChange,
  host,
  onHostChange,
  port,
  onPortChange,
  secure,
  onSecureChange,
  user,
  onUserChange,
  pass,
  onPassChange,
  fromEmail,
  onFromEmailChange,
  hasSavedSecret,
}: MailProviderFieldsProps) {
  return (
    <div className="space-y-3">
      <div>
        <label className="text-xs font-medium">Delivery Provider</label>
        <div className="mt-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
          <Button
            type="button"
            size="sm"
            variant={transport === 'BREVO_API' ? 'primary' : 'outline'}
            onClick={() => onTransportChange('BREVO_API')}
          >
            Brevo API (Free Cloud)
          </Button>
          <Button
            type="button"
            size="sm"
            variant={transport === 'RESEND_API' ? 'primary' : 'outline'}
            onClick={() => onTransportChange('RESEND_API')}
          >
            Resend API (Cloud)
          </Button>
          <Button
            type="button"
            size="sm"
            variant={transport === 'SMTP' ? 'primary' : 'outline'}
            onClick={() => onTransportChange('SMTP')}
          >
            Custom SMTP
          </Button>
        </div>
      </div>

      {transport === 'BREVO_API' && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/50 dark:bg-emerald-950/20 p-2.5 text-[11px] text-emerald-900 dark:text-emerald-200">
          Recommended for Render free hosting (uses HTTPS Port 443). Create a free Brevo account with your Gmail (300
          emails/day), verify your email under <strong>Senders &amp; IP</strong>, and paste your v3 API Key (
          <code>xkeysib-...</code>).
        </div>
      )}

      {transport === 'RESEND_API' && (
        <div className="rounded-lg border border-blue-200 bg-blue-50/70 dark:border-blue-900/50 dark:bg-blue-950/20 p-2.5 text-[11px] text-blue-900 dark:text-blue-200">
          Works over HTTPS Port 443 on all cloud hosts. Paste your Resend API Key (<code>re_...</code>) and verified
          domain sender email.
        </div>
      )}

      {transport === 'SMTP' && (
        <div className="rounded-lg border border-amber-200 bg-amber-50/70 dark:border-amber-900/50 dark:bg-amber-950/20 p-2.5 text-[11px] text-amber-900 dark:text-amber-200">
          For local PC, AWS, or paid servers. Render Free web services block outbound SMTP ports 465/587 — choose{' '}
          <strong>Brevo API</strong> or <strong>Resend API</strong> above on Render Free Tier.
        </div>
      )}

      {transport !== 'SMTP' ? (
        <>
          <div>
            <label className="text-xs font-medium">Verified Sender From Email *</label>
            <Input
              type="email"
              value={fromEmail}
              onChange={(e) => onFromEmailChange(e.target.value)}
              placeholder={transport === 'RESEND_API' ? 'crm@yourdomain.com or onboarding@resend.dev' : 'yourcompany@gmail.com'}
              className="mt-1"
            />
          </div>
          <div>
            <label className="text-xs font-medium">
              {transport === 'BREVO_API' ? 'Brevo v3 API Key *' : 'Resend API Key *'}
            </label>
            <PasswordInput
              value={pass}
              onChange={(e) => onPassChange(e.target.value)}
              placeholder={
                hasSavedSecret
                  ? 'Saved securely (leave blank to keep existing key)'
                  : transport === 'BREVO_API'
                    ? 'xkeysib-...'
                    : 're_...'
              }
              className="mt-1"
            />
          </div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="text-xs font-medium">SMTP Host *</label>
              <Input
                value={host}
                onChange={(e) => onHostChange(e.target.value)}
                placeholder="smtp.gmail.com"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-medium">Port *</label>
              <Input
                type="number"
                value={port}
                onChange={(e) => onPortChange(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-medium">SMTP Username / Email *</label>
              <Input
                value={user}
                onChange={(e) => onUserChange(e.target.value)}
                placeholder="you@gmail.com"
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-medium">Password / App Password</label>
              <PasswordInput
                value={pass}
                onChange={(e) => onPassChange(e.target.value)}
                placeholder={hasSavedSecret ? 'Saved (leave blank to keep)' : '16-char app password'}
                className="mt-1"
              />
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex-1">
              <label className="text-xs font-medium">Sender From Email</label>
              <Input
                value={fromEmail}
                onChange={(e) => onFromEmailChange(e.target.value)}
                placeholder="crm@company.com"
                className="mt-1"
              />
            </div>
            <label className="flex items-center gap-2 text-xs pt-5">
              <input type="checkbox" checked={secure} onChange={(e) => onSecureChange(e.target.checked)} />
              Use SSL (Port 465)
            </label>
          </div>
        </>
      )}
    </div>
  );
}

