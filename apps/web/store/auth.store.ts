'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface OrgSummary {
  organizationId: string;
  name: string;
  slug: string;
  industryCode: string;
  currencyCode: string;
  timezone: string;
  logoUrl?: string | null;
  status: string;
  roles: string[];
  permissions: string[];
  settings?: {
    terminologyJson?: Record<string, string>;
    enabledModulesJson?: string[];
    gstEnabled?: boolean;
  } | null;
  subscription?: {
    status: string;
    plan?: { code: string; name: string };
  } | null;
  department?: {
    id: string;
    name: string;
    code: string;
    enabledModulesJson?: string[] | null;
  } | null;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  emailVerified: boolean;
  isPlatformAdmin: boolean;
  mfaEnabled?: boolean;
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: AuthUser | null;
  organizations: OrgSummary[];
  activeOrgId: string | null;
  setSession: (payload: {
    accessToken: string;
    refreshToken: string;
    user: AuthUser;
    organizations: OrgSummary[];
  }) => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
  setOrganizations: (orgs: OrgSummary[]) => void;
  setActiveOrgId: (orgId: string) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      organizations: [],
      activeOrgId: null,
      setSession: ({ accessToken, refreshToken, user, organizations }) => {
        const current = get().activeOrgId;
        const stillValid = organizations.some((o) => o.organizationId === current);
        set({
          accessToken,
          refreshToken,
          user,
          organizations,
          activeOrgId: stillValid ? current : organizations[0]?.organizationId ?? null,
        });
      },
      setTokens: (accessToken, refreshToken) => set({ accessToken, refreshToken }),
      setOrganizations: (organizations) => {
        const current = get().activeOrgId;
        const stillValid = organizations.some((o) => o.organizationId === current);
        set({
          organizations,
          activeOrgId: stillValid ? current : organizations[0]?.organizationId ?? null,
        });
      },
      setActiveOrgId: (activeOrgId) => set({ activeOrgId }),
      clearSession: () =>
        set({
          accessToken: null,
          refreshToken: null,
          user: null,
          organizations: [],
          activeOrgId: null,
        }),
    }),
    {
      name: 'zara-crm-auth',
    },
  ),
);

