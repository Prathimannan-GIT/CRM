'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import { ArrowRight, Menu, Moon, ShieldCheck, Sun, X } from 'lucide-react';
import { ZaraLogo } from '@/components/brand/zara-logo';
import { Button } from '@/components/ui/primitives';
import { useAuthStore } from '@/store/auth.store';
import { cn } from '@/lib/utils';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
];

export function PublicNavbar() {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const { accessToken, user, organizations } = useAuthStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const getWorkspaceHref = () => {
    const firstOrg = organizations[0];
    if (user?.isPlatformAdmin && !firstOrg) return '/admin';
    if (!firstOrg) return '/onboarding';
    if (firstOrg.roles.includes('EXTERNAL_CUSTOMER')) return '/portal';
    if (firstOrg.roles.includes('PARTNER_VENDOR')) return '/partner-portal';
    return '/dashboard';
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-white/95 backdrop-blur dark:bg-[#141210]/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="transition-transform duration-150 hover:scale-[1.02]">
          <ZaraLogo size="md" />
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {NAV_LINKS.map((item) => {
            const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'rounded-lg px-3.5 py-2 text-sm font-medium transition-all duration-150 hover:-translate-y-0.5',
                  active
                    ? 'bg-[#B45309]/10 text-[#B45309] dark:bg-[#D97706]/20 dark:text-[#FCD34D]'
                    : 'text-slate-700 hover:bg-muted hover:text-[#B45309] dark:text-stone-300 dark:hover:text-[#F59E0B]',
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label="Toggle theme"
            className="rounded-lg border border-border p-2 text-muted-foreground transition-all duration-150 hover:border-[#B45309]/50 hover:bg-muted hover:text-foreground"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {accessToken ? (
            <Link href={getWorkspaceHref()}>
              <Button size="sm">
                Open Workspace <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  Sign In
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm">Start Free Workspace</Button>
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          className="rounded-lg border border-border p-2 text-foreground transition-colors hover:bg-muted md:hidden"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-border bg-white px-4 py-3 space-y-2 dark:bg-[#141210] md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    active
                      ? 'bg-[#B45309]/10 text-[#B45309] dark:text-[#FCD34D]'
                      : 'text-foreground hover:bg-muted',
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
            {accessToken ? (
              <Link href={getWorkspaceHref()} className="flex-1" onClick={() => setMobileOpen(false)}>
                <Button size="sm" className="w-full">
                  Open Workspace <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/login" className="flex-1" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" size="sm" className="w-full">
                    Sign In
                  </Button>
                </Link>
                <Link href="/register" className="flex-1" onClick={() => setMobileOpen(false)}>
                  <Button size="sm" className="w-full">
                    Start Free
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t border-stone-800 bg-[#141210] text-stone-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link href="/" className="inline-block transition-transform duration-150 hover:scale-[1.02]">
              <ZaraLogo size="md" darkSurface showTagline />
            </Link>
            <p className="text-xs leading-relaxed text-stone-400">
              Enterprise Multi-Tenant CRM &amp; Business Intelligence platform combining 18 core business modules with 13 signature intelligence engines.
            </p>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-stone-700 bg-stone-900/80 px-3 py-1 text-[11px] text-emerald-400 transition-colors hover:border-emerald-500/60">
              <ShieldCheck className="h-3.5 w-3.5" />
              PostgreSQL RLS &amp; AES-256-GCM
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">Company &amp; Access</h3>
            <ul className="space-y-2">
              {[
                { href: '/', label: 'Home' },
                { href: '/about', label: 'About Zyra CRM' },
                { href: '/contact', label: 'Contact Sales & Support' },
                { href: '/login', label: 'Workspace Sign In' },
                { href: '/register', label: 'Register New Organization' },
              ].map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="inline-block text-stone-400 transition-all duration-150 hover:translate-x-0.5 hover:text-[#F59E0B]"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5 text-xs">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">Core Modules</h3>
            <ul className="space-y-2 text-stone-400">
              <li className="transition-colors hover:text-stone-200">Leads &amp; Customer 360°</li>
              <li className="transition-colors hover:text-stone-200">Sales Pipelines &amp; Quotations</li>
              <li className="transition-colors hover:text-stone-200">Finance, Invoices &amp; India GST</li>
              <li className="transition-colors hover:text-stone-200">Helpdesk, Tasks &amp; Inventory</li>
              <li className="transition-colors hover:text-stone-200">Customer &amp; Partner Portals</li>
            </ul>
          </div>

          <div className="space-y-2.5 text-xs">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">Signature Intelligence</h3>
            <ul className="space-y-2 text-stone-400">
              <li className="transition-colors hover:text-stone-200">Zyra AI Assistant &amp; RAG</li>
              <li className="transition-colors hover:text-stone-200">Business Twin &amp; What-If Lab</li>
              <li className="transition-colors hover:text-stone-200">Friction &amp; Revenue Leakage Radar</li>
              <li className="transition-colors hover:text-stone-200">Promise Tracker &amp; Memory Graph</li>
              <li className="transition-colors hover:text-stone-200">Workflow Time Machine &amp; Trust Passport</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-stone-800 pt-6 text-xs text-stone-500">
          <p>&copy; {new Date().getFullYear()} ZYRA CRM. All rights reserved. One Platform. Every Business. Infinite Possibilities.</p>
          <div className="flex items-center gap-4">
            <Link href="/" className="transition-colors hover:text-[#F59E0B]">Home</Link>
            <Link href="/about" className="transition-colors hover:text-[#F59E0B]">About</Link>
            <Link href="/contact" className="transition-colors hover:text-[#F59E0B]">Contact</Link>
            <Link href="/login" className="transition-colors hover:text-[#F59E0B]">Sign In</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

