import {
  Controller,
  Get,
  Param,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { CurrentTenant, Public, RequirePermissions, TenantContext } from '../common/decorators/auth.decorators';
import { PERMISSIONS } from '@zara/shared-types';
import { StorageService } from './storage.service';

@ApiTags('Storage')
@Controller('storage')
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  @ApiBearerAuth()
  @Post('upload')
  @RequirePermissions(PERMISSIONS.DOCUMENTS_MANAGE)
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @CurrentTenant() tenant: TenantContext,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('No file uploaded');
    const saved = await this.storageService.saveTenantFile({
      organizationId: tenant.organizationId,
      userId: tenant.userId,
      originalName: file.originalname,
      mimeType: file.mimetype,
      buffer: file.buffer,
    });
    return { message: 'File uploaded securely', data: saved };
  }

  @ApiBearerAuth()
  @Get('signed-url/:fileId')
  @RequirePermissions(PERMISSIONS.DOCUMENTS_VIEW)
  async getSignedUrl(
    @CurrentTenant() tenant: TenantContext,
    @Param('fileId') fileId: string,
  ) {
    const signed = await this.storageService.createSignedDownloadUrl(fileId, tenant.organizationId);
    return { message: 'Signed URL generated', data: signed };
  }

  @Public()
  @Get('raw-download/:fileId')
  async downloadSigned(
    @Param('fileId') fileId: string,
    @Query('org') orgId: string,
    @Query('expires') expires: string,
    @Query('sig') sig: string,
    @Res() res: Response,
  ) {
    const { file, buffer } = await this.storageService.verifyAndReadLocalFile(
      fileId,
      orgId,
      Number(expires),
      sig,
    );
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${file.originalName}"`);
    res.send(buffer);
  }
}

