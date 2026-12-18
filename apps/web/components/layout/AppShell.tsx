'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  Briefcase,
  Building2,
  Calendar,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Command,
  CreditCard,
  FileText,
  GitBranch,
  Globe,
  HeartPulse,
  Layers,
  LifeBuoy,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  Moon,
  Package,
  Radar,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  TrendingDown,
  Users,
  X,
  BookOpen,
  Boxes,
  Clock,
  FlaskConical,
  Network,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { PERMISSIONS } from '@zyra/shared-types';
import { ZyraLogo } from '@/components/brand/zyra-logo';
import { apiRequest } from '@/lib/api-client';
import { useRealtimeSync } from '@/hooks/use-realtime';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Input, Modal } from '@/components/ui/primitives';
import { cn, formatDate } from '@/lib/utils';

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  moduleKey?: string;
  deptModuleKey?: string;
  perm?: string;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { theme, setTheme } = useTheme();
  const {
    user,
    accessToken,
    organizations,
    activeOrgId,
    setActiveOrgId,
    setOrganizations,
    clearSession,
  } = useAuthStore();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [orgMenuOpen, setOrgMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useRealtimeSync();

  useEffect(() => {
    if (!accessToken) {
      router.replace('/login');
      return;
    }
    if (user && !user.isPlatformAdmin && organizations.length === 0) {
      router.replace('/onboarding');
    }
  }, [accessToken, user, organizations.length, router]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const activeOrg = useMemo(
    () => organizations.find((o) => o.organizationId === activeOrgId) || organizations[0] || null,
    [organizations, activeOrgId],
  );

  const { data: meData } = useQuery({
    queryKey: ['auth-me', accessToken],
    queryFn: () => apiRequest<{ organizations: typeof organizations }>('/auth/me', { skipOrgHeader: true }),
    enabled: Boolean(accessToken),
    staleTime: 30_000,
  });

  useEffect(() => {
    if (meData?.organizations) {
      setOrganizations(meData.organizations);
    }
  }, [meData, setOrganizations]);

  const perms = useMemo(() => new Set(activeOrg?.permissions || []), [activeOrg]);
  const terminology = useMemo(() => activeOrg?.settings?.terminologyJson || {}, [activeOrg]);
  const enabledModules = useMemo(() => {
    const list = activeOrg?.settings?.enabledModulesJson;
    return Array.isArray(list) && list.length > 0 ? new Set(list) : null;
  }, [activeOrg]);
  const deptModules = useMemo(() => {
    const list = activeOrg?.department?.enabledModulesJson;
    return Array.isArray(list) && list.length > 0 ? new Set(list) : null;
  }, [activeOrg]);

  const { data: notifData, refetch: refetchNotifs } = useQuery({
    queryKey: ['notifications', activeOrgId],
    queryFn: () =>
      apiRequest<{ items: Array<{ id: string; title: string; body: string; readAt: string | null; createdAt: string; linkUrl?: string }>; unreadCount: number }>(
        '/notifications',
      ),
    enabled: Boolean(accessToken && activeOrgId),
  });

  const { data: searchResults } = useQuery({
    queryKey: ['global-search', activeOrgId, searchQuery],
    queryFn: () =>
      apiRequest<{
        leads: Array<{ id: string; firstName: string; lastName: string; companyName?: string }>;
        customers: Array<{ id: string; name: string; healthStatus: string }>;
        opportunities: Array<{ id: string; title: string; value: string }>;
        tasks: Array<{ id: string; title: string; status: string }>;
        tickets: Array<{ id: string; ticketNumber: string; subject: string }>;
        invoices: Array<{ id: string; invoiceNumber: string; status: string }>;
      }>(`/search?q=${encodeURIComponent(searchQuery)}`),
    enabled: Boolean(cmdOpen && searchQuery.trim().length >= 2 && activeOrgId),
  });

  const navGroups: Array<{ title: string; items: NavItem[] }> = useMemo(() => {
    const isPortalCustomer = perms.has(PERMISSIONS.PORTAL_CUSTOMER) && !perms.has(PERMISSIONS.LEADS_VIEW);
    const isPortalPartner = perms.has(PERMISSIONS.PORTAL_PARTNER) && !perms.has(PERMISSIONS.LEADS_VIEW);

    if (isPortalCustomer) {
      return [
        {
          title: 'Customer Portal',
          items: [{ href: '/portal', label: 'My Account Portal', icon: <Globe className="h-4 w-4" /> }],
        },
      ];
    }
    if (isPortalPartner) {
      return [
        {
          title: 'Partner Portal',
          items: [{ href: '/partner-portal', label: 'Partner Orders & Supply', icon: <Package className="h-4 w-4" /> }],
        },
      ];
    }

    const groups: Array<{ title: string; items: NavItem[] }> = [
      {
        title: 'Overview',
        items: [
          { href: '/dashboard', label: 'Executive Dashboard', icon: <BarChart3 className="h-4 w-4" />, deptModuleKey: 'dashboard', perm: PERMISSIONS.DASHBOARD_VIEW },
          { href: '/ai', label: 'ZYRA AI Intelligence', icon: <Bot className="h-4 w-4" />, moduleKey: 'ai', perm: PERMISSIONS.AI_USE },
        ],
      },
      {
        title: 'Core CRM',
        items: [
          { href: '/leads', label: `${terminology.leadLabel || 'Lead'}s`, icon: <Target className="h-4 w-4" />, moduleKey: 'leads', perm: PERMISSIONS.LEADS_VIEW },
          { href: '/customers', label: `${terminology.customerLabel || 'Customer'}s`, icon: <Users className="h-4 w-4" />, moduleKey: 'customers', perm: PERMISSIONS.CUSTOMERS_VIEW },
          { href: '/sales', label: `${terminology.dealLabel || 'Sales'} Pipeline`, icon: <Briefcase className="h-4 w-4" />, moduleKey: 'sales', perm: PERMISSIONS.SALES_VIEW },
          { href: '/tasks', label: 'Tasks & Projects', icon: <CheckSquare className="h-4 w-4" />, moduleKey: 'tasks', perm: PERMISSIONS.TASKS_VIEW },
          { href: '/calendar', label: 'Calendar', icon: <Calendar className="h-4 w-4" />, moduleKey: 'calendar', perm: PERMISSIONS.CALENDAR_VIEW },
        ],
      },
      {
        title: 'Operations',
        items: [
          { href: '/marketing', label: 'Marketing', icon: <Megaphone className="h-4 w-4" />, moduleKey: 'marketing', perm: PERMISSIONS.MARKETING_VIEW },
          { href: '/support', label: 'Support & KB', icon: <LifeBuoy className="h-4 w-4" />, moduleKey: 'support', perm: PERMISSIONS.SUPPORT_VIEW },
          { href: '/finance', label: 'Finance & Billing', icon: <CreditCard className="h-4 w-4" />, moduleKey: 'finance', perm: PERMISSIONS.FINANCE_VIEW },
          { href: '/documents', label: 'Documents & Contracts', icon: <FileText className="h-4 w-4" />, moduleKey: 'documents', perm: PERMISSIONS.DOCUMENTS_VIEW },
          { href: '/communications', label: 'Communication Hub', icon: <MessageSquare className="h-4 w-4" />, moduleKey: 'communications', perm: PERMISSIONS.COMMUNICATIONS_VIEW },
          { href: '/inventory', label: 'Inventory & Orders', icon: <Boxes className="h-4 w-4" />, moduleKey: 'inventory', perm: PERMISSIONS.INVENTORY_VIEW },
          { href: '/reports', label: 'Reports & BI', icon: <Activity className="h-4 w-4" />, moduleKey: 'reports', perm: PERMISSIONS.REPORTS_VIEW },
          { href: '/workflows', label: 'Workflows & Automation', icon: <GitBranch className="h-4 w-4" />, moduleKey: 'workflows', perm: PERMISSIONS.WORKFLOWS_VIEW },
        ],
      },
      {
        title: 'ZYRA Signature Suite',
        items: [
          { href: '/intelligence/business-twin', label: 'Business Twin', icon: <Network className="h-4 w-4" />, deptModuleKey: 'intelligence', perm: PERMISSIONS.INTELLIGENCE_VIEW },
          { href: '/intelligence/promises', label: 'Promise Tracker', icon: <UserCheck className="h-4 w-4" />, deptModuleKey: 'intelligence', perm: PERMISSIONS.INTELLIGENCE_VIEW },
          { href: '/intelligence/friction-radar', label: 'Friction Radar', icon: <Radar className="h-4 w-4" />, deptModuleKey: 'intelligence', perm: PERMISSIONS.INTELLIGENCE_VIEW },
          { href: '/intelligence/what-if', label: 'What-If Lab', icon: <FlaskConical className="h-4 w-4" />, deptModuleKey: 'intelligence', perm: PERMISSIONS.INTELLIGENCE_VIEW },
          { href: '/intelligence/health-effort', label: 'Health & Effort Meter', icon: <HeartPulse className="h-4 w-4" />, deptModuleKey: 'intelligence', perm: PERMISSIONS.INTELLIGENCE_VIEW },
          { href: '/intelligence/revenue-leakage', label: 'Revenue Leakage', icon: <TrendingDown className="h-4 w-4" />, deptModuleKey: 'intelligence', perm: PERMISSIONS.FINANCE_VIEW },
          { href: '/intelligence/continuity', label: 'Knowledge Continuity', icon: <BookOpen className="h-4 w-4" />, deptModuleKey: 'intelligence', perm: PERMISSIONS.INTELLIGENCE_VIEW },
          { href: '/intelligence/trust-passport', label: 'Trust Passport', icon: <ShieldCheck className="h-4 w-4" />, deptModuleKey: 'intelligence', perm: PERMISSIONS.PRIVACY_MANAGE },
          { href: '/intelligence/decisions', label: 'Decision Journal', icon: <Sparkles className="h-4 w-4" />, deptModuleKey: 'intelligence', perm: PERMISSIONS.INTELLIGENCE_VIEW },
        ],
      },
      {
        title: 'Platform & Settings',
        items: [
          { href: '/integrations', label: 'Integrations & API', icon: <Layers className="h-4 w-4" />, moduleKey: 'integrations', perm: PERMISSIONS.INTEGRATIONS_MANAGE },
          { href: '/settings/industry', label: 'Industry DNA', icon: <Building2 className="h-4 w-4" />, perm: PERMISSIONS.INDUSTRY_MANAGE },
          { href: '/settings/organization', label: 'Org, Roles & Security', icon: <Settings className="h-4 w-4" />, perm: PERMISSIONS.DASHBOARD_VIEW },
          { href: '/settings/billing', label: 'SaaS Subscription', icon: <CreditCard className="h-4 w-4" />, perm: PERMISSIONS.DASHBOARD_VIEW },
          ...(user?.isPlatformAdmin
            ? [{ href: '/admin', label: 'Platform Super Admin', icon: <ShieldCheck className="h-4 w-4" /> }]
            : []),
        ],
      },
    ];

    return groups
      .map((g) => ({
        ...g,
        items: g.items.filter((item) => {
          if (item.perm && !perms.has(item.perm)) return false;
          if (item.moduleKey && enabledModules && !enabledModules.has(item.moduleKey)) return false;
          const deptKey = item.deptModuleKey ?? item.moduleKey;
          if (deptKey && deptModules && !deptModules.has(deptKey)) return false;
          return true;
        }),
      }))
      .filter((g) => g.items.length > 0);
  }, [perms, enabledModules, deptModules, terminology, user?.isPlatformAdmin]);

  const handleLogout = async (allDevices = false) => {
    try {
      await apiRequest(allDevices ? '/auth/logout-all' : '/auth/logout', { method: 'POST', skipOrgHeader: true });
    } catch {
      // Clear local session regardless
    }
    clearSession();
    router.replace('/login');
  };

  const switchOrg = (orgId: string) => {
    setActiveOrgId(orgId);
    setOrgMenuOpen(false);
    queryClient.invalidateQueries();
    toast.success('Switched workspace organization');
  };

  const markAllRead = async () => {
    await apiRequest('/notifications/read-all', { method: 'POST' });
    refetchNotifs();
  };

  if (!accessToken) {
    return null;
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-stone-950/60 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex flex-col border-r border-[#2D3138] bg-[#141619] text-[#FAF9F7]/85 transition-all duration-200 lg:static',
          collapsed ? 'lg:w-[70px]' : 'lg:w-64',
          mobileOpen ? 'w-64 translate-x-0' : '-translate-x-full lg:translate-x-0',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#2D3138] px-4">
          <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
            <ZyraLogo collapsed={collapsed} darkSurface size="sm" />
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="hidden rounded-md p-1.5 text-neutral-400 hover:bg-neutral-900 hover:text-white lg:inline-flex"
            aria-label="Toggle sidebar"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-900 lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
          {navGroups.map((group) => (
            <div key={group.title}>
              {!collapsed && (
                <p className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                  {group.title}
                </p>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        'flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
                        active
                          ? 'bg-[#FF6B00] text-[#FAF9F7] shadow-sm'
                          : 'text-[#FAF9F7]/75 hover:bg-[#1C1E22] hover:text-[#FAF9F7]',
                        collapsed && 'justify-center px-2',
                      )}
                    >
                      <span className="shrink-0">{item.icon}</span>
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {!collapsed && (
          <div className="border-t border-[#2D3138] p-3 text-xs text-[#FAF9F7]/65">
            <div className="flex items-center justify-between">
              <span className="truncate font-medium text-[#FAF9F7]">{activeOrg?.name || 'No Workspace'}</span>
              <Badge variant="primary" className="text-[10px] bg-[#FF6B00]/20 text-[#FF8A2B] border-[#FF6B00]/40">
                {activeOrg?.subscription?.plan?.code || 'TRIAL'}
              </Badge>
            </div>
            <p className="mt-0.5 truncate text-[11px]">
              {activeOrg?.industryCode?.replace(/_/g, ' ') || 'Setup Required'}
              {activeOrg?.department ? ` · ${activeOrg.department.name}` : ''}
            </p>
            {deptModules && (
              <p className="mt-1 truncate text-[10px] font-medium text-[#FF8A2B]">
                Department Menu Filter: {deptModules.size} modules
              </p>
            )}
          </div>
        )}
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-border bg-card px-3 sm:px-6">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-muted-foreground hover:bg-muted lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="flex h-9 items-center gap-2 rounded-lg border border-border bg-background px-3 text-xs text-muted-foreground hover:border-[#FF6B00] sm:w-64 md:w-80"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate flex-1 text-left">Search CRM or run command...</span>
              <kbd className="hidden rounded border border-border px-1.5 py-0.5 text-[10px] font-mono sm:inline-block">
                Ctrl+K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Organization Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOrgMenuOpen((o) => !o)}
                className="flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-xs font-medium hover:bg-muted max-w-[150px] sm:max-w-[210px]"
              >
                <Building2 className="h-3.5 w-3.5 text-[#FF6B00] shrink-0" />
                <span className="truncate">{activeOrg?.name || 'Select Workspace'}</span>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              </button>
              {orgMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-64 rounded-xl border border-border bg-card p-1.5 shadow-lg z-50">
                  <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Switch Organization
                  </p>
                  {organizations.map((org) => (
                    <button
                      key={org.organizationId}
                      type="button"
                      onClick={() => switchOrg(org.organizationId)}
                      className={cn(
                        'flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs hover:bg-muted',
                        org.organizationId === activeOrg?.organizationId && 'bg-[#FFF3E8] text-[#E05A00] dark:bg-[#FF6B00]/15 dark:text-[#FF8A2B]',
                      )}
                    >
                      <div className="min-w-0">
                        <p className="font-medium truncate">{org.name}</p>
                        <p className="text-[10px] text-muted-foreground truncate">
                          {org.roles.join(', ')} · {org.currencyCode}
                        </p>
                      </div>
                    </button>
                  ))}
                  <div className="my-1 border-t border-border" />
                  <Link
                    href="/onboarding"
                    onClick={() => setOrgMenuOpen(false)}
                    className="block rounded-lg px-2.5 py-2 text-xs font-medium text-[#FF6B00] hover:bg-muted"
                  >
                    + Create New Organization
                  </Link>
                </div>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label="Toggle color mode"
              className="rounded-lg border border-border p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="relative rounded-lg border border-border p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <Bell className="h-4 w-4" />
                {(notifData?.unreadCount || 0) > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF6B00] px-1 text-[10px] font-bold text-[#FAF9F7]">
                    {notifData?.unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-1.5 w-80 rounded-xl border border-border bg-card p-3 shadow-xl z-50">
                  <div className="flex items-center justify-between pb-2 border-b border-border">
                    <span className="text-xs font-semibold">Notifications</span>
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="text-[11px] font-medium text-[#FF6B00] hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="mt-2 max-h-72 overflow-y-auto space-y-2">
                    {notifData?.items?.length ? (
                      notifData.items.slice(0, 10).map((n) => (
                        <div
                          key={n.id}
                          className={cn(
                            'rounded-lg p-2 text-xs border border-border',
                            !n.readAt && 'bg-[#FFF3E8]/70 dark:bg-[#FF6B00]/15',
                          )}
                        >
                          <p className="font-medium">{n.title}</p>
                          <p className="text-muted-foreground mt-0.5">{n.body}</p>
                          <p className="text-[10px] text-muted-foreground mt-1">{formatDate(n.createdAt)}</p>
                        </div>
                      ))
                    ) : (
                      <p className="py-6 text-center text-xs text-muted-foreground">No notifications yet</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User & Logout */}
            <div className="hidden items-center gap-2 pl-1 sm:flex">
              <div className="text-right leading-tight max-w-[130px]">
                <p className="text-xs font-medium truncate">{user?.fullName}</p>
                <p className="text-[10px] text-muted-foreground truncate">{user?.email}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => handleLogout(false)} title="Sign out">
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto min-w-0">
          {children}
        </main>
      </div>

      {/* Ctrl+K Command Center & Universal Search Modal */}
      <Modal
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        title="ZYRA Command Center & Global Search"
        description="Search across permitted CRM entities or trigger quick actions."
      >
        <div className="space-y-4">
          <div className="relative">
            <Command className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search leads, customers, deals, tasks, tickets, invoices..."
              className="pl-9"
            />
          </div>

          {searchResults && (
            <div className="space-y-3 text-xs">
              {searchResults.customers.length > 0 && (
                <div>
                  <p className="font-semibold text-muted-foreground mb-1">Customers</p>
                  {searchResults.customers.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setCmdOpen(false);
                        router.push(`/customers/${c.id}`);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 hover:bg-muted text-left"
                    >
                      <span>{c.name}</span>
                      <Badge>{c.healthStatus}</Badge>
                    </button>
                  ))}
                </div>
              )}
              {searchResults.leads.length > 0 && (
                <div>
                  <p className="font-semibold text-muted-foreground mb-1">Leads</p>
                  {searchResults.leads.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => {
                        setCmdOpen(false);
                        router.push('/leads');
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 hover:bg-muted text-left"
                    >
                      <span>{l.firstName} {l.lastName}</span>
                      <span className="text-muted-foreground">{l.companyName}</span>
                    </button>
                  ))}
                </div>
              )}
              {searchResults.opportunities.length > 0 && (
                <div>
                  <p className="font-semibold text-muted-foreground mb-1">Opportunities</p>
                  {searchResults.opportunities.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => {
                        setCmdOpen(false);
                        router.push('/sales');
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 hover:bg-muted text-left"
                    >
                      <span>{o.title}</span>
                      <Badge variant="primary">{Number(o.value).toLocaleString()}</Badge>
                    </button>
                  ))}
                </div>
              )}
              {searchResults.tickets.length > 0 && (
                <div>
                  <p className="font-semibold text-muted-foreground mb-1">Support Tickets</p>
                  {searchResults.tickets.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setCmdOpen(false);
                        router.push('/support');
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 hover:bg-muted text-left"
                    >
                      <span>{t.ticketNumber} · {t.subject}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">
              Quick Commands
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                { label: 'Create a Lead', href: '/leads', moduleKey: 'leads', perm: PERMISSIONS.LEADS_CREATE },
                { label: 'Add a Customer', href: '/customers', moduleKey: 'customers', perm: PERMISSIONS.CUSTOMERS_CREATE },
                { label: 'Create a Task', href: '/tasks', moduleKey: 'tasks', perm: PERMISSIONS.TASKS_MANAGE },
                { label: 'Create an Invoice', href: '/finance', moduleKey: 'finance', perm: PERMISSIONS.FINANCE_MANAGE },
                { label: 'Open Reports & BI', href: '/reports', moduleKey: 'reports', perm: PERMISSIONS.REPORTS_VIEW },
                { label: 'Ask ZYRA AI', href: '/ai', moduleKey: 'ai', perm: PERMISSIONS.AI_USE },
                { label: 'Open Settings', href: '/settings/organization', perm: PERMISSIONS.DASHBOARD_VIEW },
                { label: 'Check Friction Radar', href: '/intelligence/friction-radar', moduleKey: 'intelligence', perm: PERMISSIONS.INTELLIGENCE_VIEW },
              ]
                .filter((cmd) => {
                  if (cmd.perm && !perms.has(cmd.perm)) return false;
                  if (cmd.moduleKey && deptModules && !deptModules.has(cmd.moduleKey)) return false;
                  return true;
                })
                .map((cmd) => (
                  <button
                    key={cmd.label}
                    type="button"
                    onClick={() => {
                      setCmdOpen(false);
                      router.push(cmd.href);
                    }}
                    className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-xs font-medium hover:border-[#FF6B00] hover:bg-muted text-left"
                  >
                    <span>{cmd.label}</span>
                    <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                ))}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
