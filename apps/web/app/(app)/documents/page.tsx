'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, FileText, Plus, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { API_BASE_URL, apiRequest, ApiError } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';
import { Badge, Button, Card, Input, Modal, PageHeader } from '@/components/ui/primitives';
import { formatDate } from '@/lib/utils';

export default function DocumentsPage() {
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [folder, setFolder] = useState('Contracts');
  const [file, setFile] = useState<File | null>(null);

  const { data: docs } = useQuery({
    queryKey: ['documents', activeOrgId],
    queryFn: () =>
      apiRequest<Array<{ id: string; title: string; folder: string; currentVersion: number; updatedAt: string }>>('/documents'),
    enabled: Boolean(activeOrgId),
  });

  const { data: contracts } = useQuery({
    queryKey: ['contracts', activeOrgId],
    queryFn: () =>
      apiRequest<Array<{ id: string; contractNumber: string; title: string; status: string; endDate?: string; customer: { name: string } }>>('/contracts'),
    enabled: Boolean(activeOrgId),
  });

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('Select a file');
      const form = new FormData();
      form.append('title', title || file.name);
      form.append('folder', folder);
      form.append('isSharedPortal', 'true');
      form.append('file', file);
      return apiRequest('/documents', { method: 'POST', body: form });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      toast.success('Document uploaded securely');
      setUploadOpen(false);
      setTitle('');
      setFile(null);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Upload failed'),
  });

  const downloadSigned = async (id: string) => {
    const res = await apiRequest<{ url: string }>(`/documents/${id}/download-url`);
    const full = res.url.startsWith('http') ? res.url : `${API_BASE_URL.replace(/\/api\/v1$/, '')}${res.url}`;
    window.open(full, '_blank');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Documents & Contracts"
        subtitle="Versioned tenant files with HMAC-signed expiring download URLs and contract tracking."
        actions={
          <Button size="sm" onClick={() => setUploadOpen(true)}>
            <Upload className="h-3.5 w-3.5" /> Upload Document
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-semibold">Document Vault</h2>
          {(docs || []).length === 0 ? (
            <p className="text-xs text-muted-foreground">No documents uploaded yet.</p>
          ) : (
            (docs || []).map((d) => (
              <div key={d.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <FileText className="h-4 w-4 text-[#FF6B00] dark:text-[#FF8A2B]" />
                  <div>
                    <p className="font-semibold">{d.title}</p>
                    <p className="text-muted-foreground">{d.folder} Â· v{d.currentVersion} Â· {formatDate(d.updatedAt)}</p>
                  </div>
                </div>
                <Button size="sm" variant="outline" onClick={() => downloadSigned(d.id)}>
                  <Download className="h-3.5 w-3.5" /> Signed URL
                </Button>
              </div>
            ))
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-semibold">Active Contracts</h2>
          {(contracts || []).map((c) => (
            <div key={c.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-xs">
              <div>
                <p className="font-semibold">{c.contractNumber} Â· {c.title}</p>
                <p className="text-muted-foreground">{c.customer.name} Â· Expires {formatDate(c.endDate)}</p>
              </div>
              <Badge variant={c.status === 'ACTIVE' ? 'success' : 'warning'}>{c.status}</Badge>
            </div>
          ))}
        </Card>
      </div>

      <Modal open={uploadOpen} onClose={() => setUploadOpen(false)} title="Upload Tenant Document">
        <div className="space-y-3">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Document Title" />
          <Input value={folder} onChange={(e) => setFolder(e.target.value)} placeholder="Folder (e.g. Contracts, KYC)" />
          <input
            type="file"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="block w-full text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-[#FF6B00] file:px-3 file:py-1.5 file:text-xs file:text-white"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setUploadOpen(false)}>Cancel</Button>
            <Button onClick={() => uploadMutation.mutate()} disabled={!file || uploadMutation.isPending}>
              <Plus className="h-3.5 w-3.5" /> Upload
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

