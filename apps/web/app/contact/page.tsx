'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Building2, CheckCircle2, Mail, MessageSquare, Phone, Send, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { API_BASE_URL } from '@/lib/api-client';
import { Badge, Button, Card, Input, Select, Textarea } from '@/components/ui/primitives';
import { PublicFooter, PublicNavbar } from '@/components/public/public-shell';

export default function ContactPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState('Book Live Demo');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedInfo, setSubmittedInfo] = useState<{ id: string; message: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !message.trim()) {
      toast.error('Please enter your name, email address, and message.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/public/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          companyName: companyName.trim(),
          phone: phone.trim(),
          topic,
          message: message.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.message || 'Unable to submit inquiry right now');
        return;
      }
      setSubmittedInfo({
        id: json.data?.inquiryId || 'SUBMITTED',
        message: json.message || 'Inquiry received!',
      });
      toast.success('Inquiry submitted successfully!');
      setFullName('');
      setEmail('');
      setCompanyName('');
      setPhone('');
      setMessage('');
    } catch {
      toast.error('Network error while contacting server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#111827] dark:bg-slate-950 dark:text-slate-100">
      <PublicNavbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 space-y-12">
        <div className="mx-auto max-w-2xl text-center space-y-3">
          <Badge variant="violet">Contact &amp; Enterprise Support</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl text-[#111827] dark:text-white">
            Talk With the ZYRA CRM Team
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Ask about custom Industry DNA templates, multi-branch deployments, India GST invoicing, or schedule a guided walkthrough for your team.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-5 items-start">
          <div className="lg:col-span-2 space-y-4">
            {[
              {
                icon: <Building2 className="h-5 w-5 text-[#B45309]" />,
                title: 'Enterprise Onboarding',
                text: 'Configure departments, branches, custom roles, and industry workflows tailored to your business.',
              },
              {
                icon: <Mail className="h-5 w-5 text-[#047857]" />,
                title: 'Direct Email Notification',
                text: 'Messages submitted here are saved directly in our database and routed via ZYRA Global Mail Relay.',
              },
              {
                icon: <ShieldCheck className="h-5 w-5 text-[#B45309]" />,
                title: 'Security & Architecture',
                text: 'Questions on PostgreSQL Row-Level Security, GDPR Trust Passport, or dedicated hosting? Reach out anytime.',
              },
              {
                icon: <MessageSquare className="h-5 w-5 text-[#047857]" />,
                title: 'Instant Live Evaluation',
                text: 'Want to test ZYRA CRM right now without waiting? Explore our pre-seeded IT SaaS & Construction workspaces.',
                action: (
                  <Link href="/login" className="inline-block mt-2">
                    <Button size="sm" variant="outline">
                      Open Demo Logins
                    </Button>
                  </Link>
                ),
              },
            ].map((item) => (
              <Card key={item.title} className="p-5 hover:-translate-y-0.5">
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-slate-100 p-2.5 dark:bg-slate-800 shrink-0">{item.icon}</div>
                  <div>
                    <h2 className="text-sm font-semibold">{item.title}</h2>
                    <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{item.text}</p>
                    {item.action}
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Card className="lg:col-span-3 p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="text-lg font-semibold">Send Us a Message</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Fill out the details below and our platform team will follow up promptly.
              </p>
            </div>

            {submittedInfo && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 dark:border-emerald-900 dark:bg-emerald-950/30 p-4 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">{submittedInfo.message}</p>
                  <p className="mt-0.5 text-emerald-700 dark:text-emerald-300 font-mono">
                    Reference ID: {submittedInfo.id}
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium">Full Name *</label>
                  <Input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Rohan Sharma"
                    required
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium">Work Email *</label>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    required
                    className="mt-1"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium">Company / Organization</label>
                  <Input
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Horizon Builders Ltd"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium flex items-center gap-1">
                    <Phone className="h-3 w-3" /> Phone Number
                  </label>
                  <Input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="mt-1"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium">Inquiry Topic</label>
                <Select value={topic} onChange={(e) => setTopic(e.target.value)} className="mt-1">
                  <option value="Book Live Demo">Book Live Team Demo</option>
                  <option value="Enterprise Pricing">Enterprise Plan &amp; Custom Quotes</option>
                  <option value="Industry DNA Setup">Custom Industry DNA Setup</option>
                  <option value="Technical Support">Technical Support &amp; Integrations</option>
                  <option value="Partnership">Partner &amp; Vendor Program</option>
                </Select>
              </div>

              <div>
                <label className="text-xs font-medium">How can we help? *</label>
                <Textarea
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us about your team size, industry, and requirements..."
                  required
                  className="mt-1"
                />
              </div>

              <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={submitting}>
                <Send className="h-4 w-4" />
                {submitting ? 'Sending Inquiry...' : 'Send Message'}
              </Button>
            </form>
          </Card>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}

