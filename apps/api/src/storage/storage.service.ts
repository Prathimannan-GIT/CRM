import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import * as fs from 'fs';
import * as path from 'path';
import { PrismaService } from '../database/prisma.service';
import { generateSecureToken, signHmac, verifyHmac } from '../common/security/crypto.util';

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
  'text/plain',
  'text/csv',
  'application/json',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

@Injectable()
export class StorageService {
  private readonly basePath = path.resolve(process.cwd(), process.env.LOCAL_STORAGE_PATH || 'storage');

  constructor(private readonly prisma: PrismaService) {
    if (!fs.existsSync(this.basePath)) {
      fs.mkdirSync(this.basePath, { recursive: true });
    }
  }

  private getS3Client(): S3Client | null {
    if (process.env.STORAGE_DRIVER !== 's3' || !process.env.S3_BUCKET) return null;
    return new S3Client({
      region: process.env.S3_REGION || 'us-east-1',
      endpoint: process.env.S3_ENDPOINT || undefined,
      credentials: process.env.S3_ACCESS_KEY_ID
        ? {
            accessKeyId: process.env.S3_ACCESS_KEY_ID,
            secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
          }
        : undefined,
    });
  }

  async saveTenantFile(params: {
    organizationId: string;
    userId: string;
    originalName: string;
    mimeType: string;
    buffer: Buffer;
    isPublic?: boolean;
  }) {
    if (!ALLOWED_MIME_TYPES.has(params.mimeType)) {
      throw new BadRequestException(`Unsupported file type: ${params.mimeType}`);
    }
    if (params.buffer.length > 20 * 1024 * 1024) {
      throw new BadRequestException('File exceeds maximum allowed size of 20MB');
    }

    const safeName = path.basename(params.originalName).replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageKey = `${params.organizationId}/${Date.now()}-${generateSecureToken(8)}-${safeName}`;
    const s3 = this.getS3Client();

    if (s3 && process.env.S3_BUCKET) {
      await s3.send(
        new PutObjectCommand({
          Bucket: process.env.S3_BUCKET,
          Key: storageKey,
          Body: params.buffer,
          ContentType: params.mimeType,
        }),
      );
    } else {
      const fullPath = path.resolve(this.basePath, storageKey);
      if (!fullPath.startsWith(this.basePath)) {
        throw new ForbiddenException('Invalid storage path');
      }
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      fs.writeFileSync(fullPath, params.buffer);
    }

    return this.prisma.fileMetadata.create({
      data: {
        organizationId: params.organizationId,
        uploadedByUserId: params.userId,
        storageDriver: s3 ? 's3' : 'local',
        storageKey,
        originalName: safeName,
        mimeType: params.mimeType,
        sizeBytes: params.buffer.length,
        isPublic: Boolean(params.isPublic),
      },
    });
  }

  async createSignedDownloadUrl(fileId: string, organizationId: string, ttlSeconds = 300) {
    const file = await this.prisma.fileMetadata.findFirst({
      where: { id: fileId, organizationId },
    });
    if (!file) throw new NotFoundException('File not found in this organization');

    if (file.storageDriver === 's3') {
      const s3 = this.getS3Client();
      if (s3 && process.env.S3_BUCKET) {
        const url = await getSignedUrl(
          s3,
          new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: file.storageKey }),
          { expiresIn: ttlSeconds },
        );
        return { url, expiresAt: new Date(Date.now() + ttlSeconds * 1000).toISOString() };
      }
    }

    const expires = Math.floor(Date.now() / 1000) + ttlSeconds;
    const payload = `${file.id}:${organizationId}:${expires}`;
    const sig = signHmac(payload, process.env.FILE_SIGNING_SECRET || 'zara-dev-file-secret');
    return {
      url: `/api/v1/storage/raw-download/${file.id}?org=${organizationId}&expires=${expires}&sig=${sig}`,
      expiresAt: new Date(expires * 1000).toISOString(),
    };
  }

  async verifyAndReadLocalFile(fileId: string, organizationId: string, expires: number, sig: string) {
    if (expires < Math.floor(Date.now() / 1000)) {
      throw new ForbiddenException('Signed download URL has expired');
    }
    const payload = `${fileId}:${organizationId}:${expires}`;
    const valid = verifyHmac(payload, sig, process.env.FILE_SIGNING_SECRET || 'zara-dev-file-secret');
    if (!valid) {
      throw new ForbiddenException('Invalid file download signature');
    }

    const file = await this.prisma.fileMetadata.findFirst({
      where: { id: fileId, organizationId },
    });
    if (!file) throw new NotFoundException('File not found');

    const fullPath = path.resolve(this.basePath, file.storageKey);
    if (!fullPath.startsWith(this.basePath) || !fs.existsSync(fullPath)) {
      throw new NotFoundException('Stored file content missing');
    }
    return {
      file,
      buffer: fs.readFileSync(fullPath),
    };
  }
}

