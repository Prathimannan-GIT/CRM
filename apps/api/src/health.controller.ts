import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from './common/decorators/auth.decorators';
import { PrismaService } from './database/prisma.service';

@ApiTags('System Health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  async check() {
    await this.prisma.$queryRaw`SELECT 1`;
    return {
      message: 'ZARA CRM API is healthy',
      data: {
        status: 'ok',
        database: 'connected',
        redisMode: process.env.REDIS_ENABLED === 'true' ? 'redis' : 'postgres-durable-fallback',
        timestamp: new Date().toISOString(),
      },
    };
  }
}

