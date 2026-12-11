import { Body, Controller, Get, Param, Post, Query, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@zara/shared-types';
import { CurrentTenant, RequirePermissions, TenantContext } from '../common/decorators/auth.decorators';
import { DocumentsService } from './documents.service';

@ApiTags('Documents & Contracts')
@ApiBearerAuth()
@Controller()
export class DocumentsController {
  constructor(private readonly docsService: DocumentsService) {}

  @Get('documents')
  @RequirePermissions(PERMISSIONS.DOCUMENTS_VIEW)
  async list(
    @CurrentTenant() tenant: TenantContext,
    @Query('folder') folder?: string,
    @Query('customerId') customerId?: string,
  ) {
    const data = await this.docsService.listDocuments(tenant, { folder, customerId });
    return { message: 'Documents retrieved', data };
  }

  @Post('documents')
  @RequirePermissions(PERMISSIONS.DOCUMENTS_MANAGE)
  @UseInterceptors(FileInterceptor('file'))
  async upload(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { title: string; folder?: string; category?: string; customerId?: string; isSharedPortal?: string; expiresAt?: string },
    @UploadedFile() file?: Express.Multer.File,
  ) {
    const data = await this.docsService.uploadDocument(
      tenant,
      { ...body, isSharedPortal: body.isSharedPortal === 'true' },
      file,
    );
    return { message: 'Document uploaded', data };
  }

  @Get('documents/:id/download-url')
  @RequirePermissions(PERMISSIONS.DOCUMENTS_VIEW)
  async downloadUrl(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    const data = await this.docsService.getSignedDownload(tenant, id);
    return { message: 'Signed URL generated', data };
  }

  @Get('contracts')
  @RequirePermissions(PERMISSIONS.DOCUMENTS_VIEW)
  async contracts(@CurrentTenant() tenant: TenantContext) {
    const data = await this.docsService.listContracts(tenant);
    return { message: 'Contracts retrieved', data };
  }

  @Post('contracts')
  @RequirePermissions(PERMISSIONS.DOCUMENTS_MANAGE)
  async createContract(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { title: string; customerId: string; value: number; startDate: string; endDate?: string; autoRenew?: boolean },
  ) {
    const data = await this.docsService.createContract(tenant, body);
    return { message: 'Contract created', data };
  }

  @Post('contracts/:id/signature-request')
  @RequirePermissions(PERMISSIONS.DOCUMENTS_MANAGE)
  async requestSignature(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body() body: { signerName: string; signerEmail: string },
  ) {
    const data = await this.docsService.requestSignature(tenant, id, body);
    return { message: 'Signature request created', data };
  }
}

