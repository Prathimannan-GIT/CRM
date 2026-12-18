'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, ChevronDown, Menu, ShieldCheck, X } from 'lucide-react';
import { ZyraLogo } from '@/components/brand/zyra-logo';
import { Button } from '@/components/ui/primitives';
import { useAuthStore } from '@/store/auth.store';
import { cn } from '@/lib/utils';

interface DropdownGroup {
  id: string;
  label: string;
  items: Array<{ href: string; label: string; desc: string }>;
}

const DROPDOWN_MENUS: DropdownGroup[] = [
  {
    id: 'product',
    label: 'Product',
    items: [
      { href: '/product', label: 'All CRM Modules', desc: 'How records connect end-to-end' },
      { href: '/product/contacts', label: 'Contact Management', desc: 'Profiles, tags, notes & CSV import/export' },
      { href: '/product/leads', label: 'Lead Management', desc: 'Sources, scoring, conversion & follow-ups' },
      { href: '/product/accounts', label: 'Companies & Accounts', desc: 'Linked contacts, owners & account history' },
      { href: '/product/deals', label: 'Deals & Sales Pipeline', desc: 'Configurable stages, forecasting & quotes' },
      { href: '/product/tasks-calendar', label: 'Tasks, Calendar & Activities', desc: 'Calls, meetings, reminders & timelines' },
      { href: '/product/support', label: 'Support & Service', desc: 'SLA tickets, priorities & customer replies' },
      { href: '/product/marketing', label: 'Marketing & Campaigns', desc: 'Campaign ROI, forms & consent controls' },
      { href: '/product/commerce', label: 'Products, Inventory & Invoices', desc: 'SKUs, stock levels, quotes & GST billing' },
    ],
  },
  {
    id: 'platform',
    label: 'Platform',
    items: [
      { href: '/solutions', label: 'Industry Solutions', desc: '12 Industry DNA packs & custom workflows' },
      { href: '/ai-intelligence', label: 'AI Intelligence', desc: 'Lead summaries, risk signals & next actions' },
      { href: '/automation', label: 'Automation Engine', desc: 'Triggers, conditions, Time Machine & logs' },
      { href: '/analytics', label: 'Analytics & Reports', desc: 'Sales, revenue, pipeline & CSV/Excel exports' },
      { href: '/platform-integrations', label: 'Integrations', desc: 'Brevo/Resend/SMTP mail, webhooks & REST API' },
      { href: '/security', label: 'Security & Privacy', desc: 'PostgreSQL RLS, RBAC, 2FA & Trust Passport' },
    ],
  },
  {
    id: 'resources',
    label: 'Resources',
    items: [
      { href: '/demo', label: 'View Live Demo', desc: 'Guided safe evaluation across 6 role logins' },
      { href: '/resources', label: 'Help & Documentation', desc: 'Searchable guides, tutorials & release notes' },
      { href: '/faq', label: 'FAQ', desc: 'Setup, CSV migration, security & billing answers' },
      { href: '/about', label: 'About ZYRA CRM', desc: 'Mission, architecture & company overview' },
      { href: '/contact', label: 'Contact & Support', desc: 'Send a live inquiry or request onboarding' },
    ],
  },
];

export function PublicNavbar() {
  const pathname = usePathname();
  const { accessToken, user, organizations } = useAuthStore();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, []);

  const getWorkspaceHref = () => {
    const firstOrg = organizations[0];
    if (user?.isPlatformAdmin && !firstOrg) return '/admin';
    if (!firstOrg) return '/onboarding';
    if (firstOrg.roles.includes('EXTERNAL_CUSTOMER')) return '/portal';
    if (firstOrg.roles.includes('PARTNER_VENDOR')) return '/partner-portal';
    return '/dashboard';
  };

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-40 border-b border-border bg-[#FAF9F7]/95 backdrop-blur dark:bg-[#141619]/95"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="transition-transform duration-150 hover:scale-[1.02]">
          <ZyraLogo size="md" />
        </Link>

        <nav className="hidden lg:flex items-center gap-1" aria-label="Main Navigation">
          <Link
            href="/"
            className={cn(
              'rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150 hover:-translate-y-0.5',
              pathname === '/'
                ? 'bg-[#FF6B00]/10 text-[#FF6B00]'
                : 'text-[#1C1E22] hover:bg-[#F3F1EE] hover:text-[#FF6B00] dark:text-[#FAF9F7] dark:hover:bg-[#1C1E22]',
            )}
          >
            Home
          </Link>

          {DROPDOWN_MENUS.map((group) => {
            const isOpen = openMenu === group.id;
            const hasActiveChild = group.items.some(
              (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
            );
            return (
              <div
                key={group.id}
                className="relative"
                onMouseEnter={() => setOpenMenu(group.id)}
                onMouseLeave={() => setOpenMenu((cur) => (cur === group.id ? null : cur))}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenMenu((cur) => (cur === group.id ? null : group.id))}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150 hover:-translate-y-0.5',
                    hasActiveChild || isOpen
                      ? 'bg-[#FF6B00]/10 text-[#FF6B00]'
                      : 'text-[#1C1E22] hover:bg-[#F3F1EE] hover:text-[#FF6B00] dark:text-[#FAF9F7] dark:hover:bg-[#1C1E22]',
                  )}
                >
                  {group.label}
                  <ChevronDown className={cn('h-3.5 w-3.5 transition-transform duration-150', isOpen && 'rotate-180')} />
                </button>

                {isOpen && (
                  <div className="absolute left-0 top-full pt-1.5 z-50">
                    <div
                      className={cn(
                        'rounded-xl border border-border bg-[#FAF9F7] p-2 shadow-xl dark:bg-[#1C1E22]',
                        group.items.length > 6 ? 'w-[540px] grid grid-cols-2 gap-1' : 'w-80 space-y-1',
                      )}
                    >
                      {group.items.map((item) => {
                        const active = pathname === item.href;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setOpenMenu(null)}
                            className={cn(
                              'block rounded-lg border border-transparent px-3 py-2 transition-all duration-150 hover:border-[#FF6B00]/30 hover:bg-[#FFF3E8]/80 dark:hover:bg-[#FF6B00]/15',
                              active && 'border-[#FF6B00]/40 bg-[#FFF3E8] dark:bg-[#FF6B00]/20',
                            )}
                          >
                            <p className={cn('text-xs font-semibold', active ? 'text-[#FF6B00]' : 'text-foreground')}>
                              {item.label}
                            </p>
                            <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">{item.desc}</p>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          <Link
            href="/pricing"
            className={cn(
              'rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150 hover:-translate-y-0.5',
              pathname === '/pricing'
                ? 'bg-[#FF6B00]/10 text-[#FF6B00]'
                : 'text-[#1C1E22] hover:bg-[#F3F1EE] hover:text-[#FF6B00] dark:text-[#FAF9F7] dark:hover:bg-[#1C1E22]',
            )}
          >
            Pricing
          </Link>
        </nav>

        <div className="hidden lg:flex items-center gap-2.5">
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
                <Button size="sm">Get Started</Button>
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="rounded-lg border border-border p-2 text-foreground transition-colors hover:border-[#FF6B00]/60 hover:bg-muted"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="max-h-[82vh] overflow-y-auto border-t border-border bg-[#FAF9F7] px-4 py-4 space-y-4 dark:bg-[#141619] lg:hidden">
          <div className="flex flex-wrap gap-2">
            <Link href="/" onClick={() => setMobileOpen(false)} className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:border-[#FF6B00]">
              Home
            </Link>
            <Link href="/pricing" onClick={() => setMobileOpen(false)} className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:border-[#FF6B00]">
              Pricing
            </Link>
            <Link href="/demo" onClick={() => setMobileOpen(false)} className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:border-[#FF6B00]">
              Live Demo
            </Link>
          </div>

          {DROPDOWN_MENUS.map((group) => (
            <div key={group.id} className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#FF6B00]">{group.label}</p>
              <div className="grid gap-1 sm:grid-cols-2">
                {group.items.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'rounded-lg border border-border/70 px-3 py-2 text-xs font-medium hover:border-[#FF6B00]/60 hover:bg-[#FFF3E8]/60 dark:hover:bg-[#FF6B00]/15',
                      pathname === item.href && 'border-[#FF6B00] text-[#FF6B00]',
                    )}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}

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
                    Get Started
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
    <footer className="border-t border-border bg-[#FAF9F7] text-[#1C1E22] dark:border-[#2D3138] dark:bg-[#141619] dark:text-[#FAF9F7]/85">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-3 lg:col-span-1">
            <Link href="/" className="inline-block transition-transform duration-150 hover:scale-[1.02]">
              <ZyraLogo size="md" />
            </Link>
            <p className="text-xs leading-relaxed text-[#525866] dark:text-[#FAF9F7]/70">
              Multi-tenant CRM &amp; Business Intelligence platform uniting sales, service, billing, workflows, and AI under strict PostgreSQL isolation.
            </p>
            <Link
              href="/security"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-[#F3F1EE] px-3 py-1 text-[11px] font-medium text-[#1C1E22] transition-colors hover:border-[#FF6B00] dark:border-[#2D3138] dark:bg-[#1C1E22] dark:text-[#FAF9F7]"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#FF6B00]" />
              PostgreSQL RLS &amp; AES-256
            </Link>
          </div>

          <div className="space-y-2.5 text-xs">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1C1E22] dark:text-[#FAF9F7]">Product</h3>
            <ul className="space-y-2">
              {[
                { href: '/product', label: 'CRM Modules Overview' },
                { href: '/product/contacts', label: 'Contact Management' },
                { href: '/product/leads', label: 'Lead Management' },
                { href: '/product/accounts', label: 'Companies & Accounts' },
                { href: '/product/deals', label: 'Deals & Sales Pipeline' },
                { href: '/product/tasks-calendar', label: 'Tasks & Calendar' },
                { href: '/product/support', label: 'Support & Service' },
                { href: '/product/marketing', label: 'Marketing Campaigns' },
                { href: '/product/commerce', label: 'Inventory & Invoices' },
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-block text-[#525866] transition-all hover:translate-x-0.5 hover:text-[#FF6B00] dark:text-[#FAF9F7]/70">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5 text-xs">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1C1E22] dark:text-[#FAF9F7]">Platform</h3>
            <ul className="space-y-2">
              {[
                { href: '/solutions', label: 'Industry Solutions (12 Packs)' },
                { href: '/ai-intelligence', label: 'ZYRA AI Intelligence' },
                { href: '/automation', label: 'Workflow Automation' },
                { href: '/analytics', label: 'Analytics & Reports' },
                { href: '/platform-integrations', label: 'Integrations & Mail' },
                { href: '/security', label: 'Security & Privacy' },
                { href: '/pricing', label: 'Pricing & Plans' },
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-block text-[#525866] transition-all hover:translate-x-0.5 hover:text-[#FF6B00] dark:text-[#FAF9F7]/70">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5 text-xs">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1C1E22] dark:text-[#FAF9F7]">Resources</h3>
            <ul className="space-y-2">
              {[
                { href: '/demo', label: 'Interactive Live Demo' },
                { href: '/resources', label: 'Help Center & Docs' },
                { href: '/faq', label: 'Frequently Asked Questions' },
                { href: '/about', label: 'About ZYRA CRM' },
                { href: '/contact', label: 'Contact & Support' },
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-block text-[#525866] transition-all hover:translate-x-0.5 hover:text-[#FF6B00] dark:text-[#FAF9F7]/70">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5 text-xs">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1C1E22] dark:text-[#FAF9F7]">Legal &amp; Company</h3>
            <ul className="space-y-2">
              {[
                { href: '/privacy-policy', label: 'Privacy Policy' },
                { href: '/terms', label: 'Terms of Service' },
                { href: '/login', label: 'Sign In to Workspace' },
                { href: '/register', label: 'Register Organization' },
                { href: '/forgot-password', label: 'Password Recovery' },
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-block text-[#525866] transition-all hover:translate-x-0.5 hover:text-[#FF6B00] dark:text-[#FAF9F7]/70">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="pt-2 text-[11px] text-neutral-500 leading-relaxed">
              ZYRA CRM Platform · Multi-Tenant Business Suite<br />
              Support via <Link href="/contact" className="text-[#1C1E22] hover:text-[#FF6B00] underline dark:text-[#FAF9F7]/85">Contact Form</Link>
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border pt-6 text-xs text-[#525866] dark:border-[#2D3138] dark:text-[#FAF9F7]/65">
          <p>&copy; {new Date().getFullYear()} ZYRA CRM. All rights reserved. Charcoal · Warm Orange · Soft White Edition.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/product" className="transition-colors hover:text-[#FF6B00]">Product</Link>
            <Link href="/pricing" className="transition-colors hover:text-[#FF6B00]">Pricing</Link>
            <Link href="/security" className="transition-colors hover:text-[#FF6B00]">Security</Link>
            <Link href="/privacy-policy" className="transition-colors hover:text-[#FF6B00]">Privacy</Link>
            <Link href="/terms" className="transition-colors hover:text-[#FF6B00]">Terms</Link>
            <Link href="/contact" className="transition-colors hover:text-[#FF6B00]">Contact</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
