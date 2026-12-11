import { useAuthStore } from '@/store/auth.store';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4000/api/v1';

export class ApiError extends Error {
  status: number;
  errors: Array<{ field?: string; message: string }>;

  constructor(message: string, status: number, errors: Array<{ field?: string; message: string }> = []) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

async function tryRefreshToken(): Promise<string | null> {
  const { refreshToken, setTokens, clearSession } = useAuthStore.getState();
  if (!refreshToken) return null;
  try {
    const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) {
      clearSession();
      return null;
    }
    const json = await res.json();
    const data = json.data as { accessToken: string; refreshToken: string };
    setTokens(data.accessToken, data.refreshToken);
    return data.accessToken;
  } catch {
    return null;
  }
}

export async function apiRequest<T = unknown>(
  path: string,
  options: RequestInit & { skipOrgHeader?: boolean } = {},
): Promise<T> {
  const state = useAuthStore.getState();
  const headers = new Headers(options.headers || {});
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  if (!isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (state.accessToken) {
    headers.set('Authorization', `Bearer ${state.accessToken}`);
  }
  if (!options.skipOrgHeader && state.activeOrgId) {
    headers.set('X-Organization-Id', state.activeOrgId);
  }

  let res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && state.refreshToken && !path.startsWith('/auth/login')) {
    const freshToken = await tryRefreshToken();
    if (freshToken) {
      headers.set('Authorization', `Bearer ${freshToken}`);
      res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
    }
  }

  const json = await res.json().catch(() => ({ success: false, message: 'Invalid server response', errors: [] }));

  if (!res.ok || json.success === false) {
    throw new ApiError(
      json.message || `Request failed (${res.status})`,
      res.status,
      json.errors || [],
    );
  }

  return json.data as T;
}

export async function apiRequestWithMeta<T = unknown>(
  path: string,
  options: RequestInit = {},
): Promise<{ data: T; meta: Record<string, unknown> }> {
  const state = useAuthStore.getState();
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  if (state.accessToken) headers.set('Authorization', `Bearer ${state.accessToken}`);
  if (state.activeOrgId) headers.set('X-Organization-Id', state.activeOrgId);

  const res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  const json = await res.json().catch(() => ({ success: false, message: 'Invalid server response', errors: [] }));
  if (!res.ok || json.success === false) {
    throw new ApiError(json.message || `Request failed (${res.status})`, res.status, json.errors || []);
  }
  return { data: json.data as T, meta: json.meta || {} };
}

