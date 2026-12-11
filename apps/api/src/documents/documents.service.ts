import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { StorageService } from '../storage/storage.service';
import { TenantContext } from '../common/guards/tenant-rbac.guard';

@Injectable()
export class DocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async listDocuments(tenant: TenantContext, query: { folder?: string; customerId?: string }) {
    return this.prisma.document.findMany({
      where: {
        organizationId: tenant.organizationId,
        deletedAt: null,
        ...(query.folder ? { folder: query.folder } : {}),
        ...(query.customerId ? { customerId: query.customerId } : {}),
      },
      include: {
        customer: { select: { id: true, name: true } },
        versions: { orderBy: { versionNumber: 'desc' } },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async uploadDocument(
    tenant: TenantContext,
    dto: { title: string; folder?: string; category?: string; customerId?: string; isSharedPortal?: boolean; expiresAt?: string },
    file?: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('File attachment is required');

    const stored = await this.storage.saveTenantFile({
      organizationId: tenant.organizationId,
      userId: tenant.userId,
      originalName: file.originalname,
      mimeType: file.mimetype,
      buffer: file.buffer,
    });

    return this.prisma.document.create({
      data: {
        organizationId: tenant.organizationId,
        title: dto.title || file.originalname,
        folder: dto.folder || 'General',
        category: dto.category || 'DOCUMENT',
        customerId: dto.customerId || null,
        isSharedPortal: Boolean(dto.isSharedPortal),
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
        createdByUserId: tenant.userId,
        versions: {
          create: [
            {
              versionNumber: 1,
              fileMetadataId: stored.id,
              storageKey: stored.storageKey,
              fileName: stored.originalName,
              mimeType: stored.mimeType,
              sizeBytes: stored.sizeBytes,
              uploadedByUserId: tenant.userId,
            },
          ],
        },
      },
      include: { versions: true },
    });
  }

  async getSignedDownload(tenant: TenantContext, documentId: string) {
    const doc = await this.prisma.document.findFirst({
      where: { id: documentId, organizationId: tenant.organizationId, deletedAt: null },
      include: { versions: { orderBy: { versionNumber: 'desc' }, take: 1 } },
    });
    if (!doc || !doc.versions[0]?.fileMetadataId) throw new NotFoundException('Document file not found');
    return this.storage.createSignedDownloadUrl(doc.versions[0].fileMetadataId, tenant.organizationId);
  }

  async listContracts(tenant: TenantContext) {
    return this.prisma.contract.findMany({
      where: { organizationId: tenant.organizationId },
      include: { customer: { select: { id: true, name: true } }, signatureRequests: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createContract(
    tenant: TenantContext,
    dto: { title: string; customerId: string; value: number; startDate: string; endDate?: string; autoRenew?: boolean },
  ) {
    const contractNumber = `CTR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    return this.prisma.contract.create({
      data: {
        organizationId: tenant.organizationId,
        customerId: dto.customerId,
        title: dto.title,
        contractNumber,
        status: 'ACTIVE',
        value: dto.value,
        startDate: new Date(dto.startDate),
        endDate: dto.endDate ? new Date(dto.endDate) : null,
        autoRenew: Boolean(dto.autoRenew),
      },
    });
  }

  async requestSignature(tenant: TenantContext, contractId: string, dto: { signerName: string; signerEmail: string }) {
    const contract = await this.prisma.contract.findFirst({
      where: { id: contractId, organizationId: tenant.organizationId },
    });
    if (!contract) throw new NotFoundException('Contract not found');
    await this.prisma.contract.update({ where: { id: contractId }, data: { status: 'PENDING_SIGNATURE' } });
    return this.prisma.signatureRequest.create({
      data: { contractId, signerName: dto.signerName, signerEmail: dto.signerEmail },
    });
  }
}

