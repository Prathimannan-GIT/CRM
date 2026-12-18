'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Download, Eye, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { createCustomerSchema } from '@zyra/validation';
import { apiRequest, apiRequestWithMeta, ApiError } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  Skeleton,
} from '@/components/ui/primitives';
import { downloadCsv, formatCurrency } from '@/lib/utils';

type CustomerForm = z.infer<typeof createCustomerSchema>;

interface CustomerRow {
  id: string;
  name: string;
  type: string;
  email?: string;
  phone?: string;
  industry?: string;
  segment?: string;
  lifetimeValue: string | number;
  healthStatus: string;
  healthScore: number;
  effortScore: number;
  _count?: { opportunities: number; invoices: number; supportTickets: number };
}

export default function CustomersPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [healthFilter, setHealthFilter] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['customers', activeOrgId, search, healthFilter],
    queryFn: () =>
      apiRequestWithMeta<CustomerRow[]>(
        `/customers?search=${encodeURIComponent(search)}&healthStatus=${encodeURIComponent(healthFilter)}&limit=100`,
      ),
    enabled: Boolean(activeOrgId),
  });

  const customers = data?.data || [];

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CustomerForm>({
    resolver: zodResolver(createCustomerSchema),
    defaultValues: { type: 'BUSINESS', segment: 'Growth' },
  });

  const createMutation = useMutation({
    mutationFn: (payload: CustomerForm) =>
      apiRequest('/customers', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      toast.success('Customer added');
      reset();
      setCreateOpen(false);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to create customer'),
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customers & Contacts"
        subtitle="Unified customer database with 360Â° relationship intelligence, LTV, and health index."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => downloadCsv('zyra-customers.csv', customers as unknown as Record<string, unknown>[])}
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </Button>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Add Customer
            </Button>
          </>
        }
      />

      <Card className="p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer, email, industry..."
            className="pl-9"
          />
        </div>
        <Select value={healthFilter} onChange={(e) => setHealthFilter(e.target.value)} className="w-48">
          <option value="">All Health Bands</option>
          <option value="HEALTHY">Healthy</option>
          <option value="NEEDS_ATTENTION">Needs Attention</option>
          <option value="AT_RISK">At Risk</option>
        </Select>
      </Card>

      {isLoading ? (
        <Skeleton className="h-72 w-full" />
      ) : customers.length === 0 ? (
        <EmptyState
          title="No customers yet"
          description="Add a customer manually or convert an existing qualified lead."
          action={<Button onClick={() => setCreateOpen(true)}>Add Customer</Button>}
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-muted/50 text-[11px] uppercase text-muted-foreground">
              <tr>
                <th className="p-3">Customer</th>
                <th className="p-3">Type & Industry</th>
                <th className="p-3">Health Index</th>
                <th className="p-3">Effort Score</th>
                <th className="p-3">LTV</th>
                <th className="p-3">Records</th>
                <th className="p-3 text-right">360Â° View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-muted/40">
                  <td className="p-3">
                    <Link href={`/customers/${c.id}`} className="font-semibold text-[#FF6B00] dark:text-[#FF8A2B] hover:underline">
                      {c.name}
                    </Link>
                    <p className="text-muted-foreground">{c.email || c.phone || 'â€”'}</p>
                  </td>
                  <td className="p-3">
                    <Badge>{c.type}</Badge>
                    <span className="ml-2 text-muted-foreground">{c.industry || 'General'}</span>
                  </td>
                  <td className="p-3">
                    <Badge
                      variant={
                        c.healthStatus === 'HEALTHY'
                          ? 'success'
                          : c.healthStatus === 'NEEDS_ATTENTION'
                            ? 'warning'
                            : 'danger'
                      }
                    >
                      {c.healthStatus} ({c.healthScore})
                    </Badge>
                  </td>
                  <td className="p-3 tabular-nums">{c.effortScore}/100</td>
                  <td className="p-3 tabular-nums font-semibold">{formatCurrency(c.lifetimeValue)}</td>
                  <td className="p-3 text-muted-foreground">
                    {c._count?.opportunities || 0} deals Â· {c._count?.invoices || 0} inv Â· {c._count?.supportTickets || 0} tkt
                  </td>
                  <td className="p-3 text-right">
                    <Link href={`/customers/${c.id}`}>
                      <Button variant="outline" size="sm">
                        <Eye className="h-3.5 w-3.5" /> Open 360Â°
                      </Button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Customer Profile">
        <form onSubmit={handleSubmit((v) => createMutation.mutate(v))} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium">Customer Name *</label>
              <Input {...register('name')} className="mt-1" />
              {errors.name && <p className="text-xs text-[#E05A00] mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="text-xs font-medium">Type</label>
              <Select {...register('type')} className="mt-1">
                <option value="BUSINESS">Business</option>
                <option value="INDIVIDUAL">Individual</option>
              </Select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium">Email</label>
              <Input type="email" {...register('email')} className="mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium">Phone</label>
              <Input {...register('phone')} className="mt-1" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium">Industry</label>
              <Input {...register('industry')} placeholder="e.g. Healthcare, IT" className="mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium">Segment</label>
              <Input {...register('segment')} className="mt-1" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Creating...' : 'Create Customer'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

