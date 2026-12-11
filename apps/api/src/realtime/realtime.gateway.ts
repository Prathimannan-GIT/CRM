import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { PrismaService } from '../database/prisma.service';

@WebSocketGateway({
  cors: {
    origin: (process.env.CORS_ORIGINS || 'http://localhost:3000').split(',').map((s) => s.trim()).filter(Boolean),
    credentials: true,
  },
})
export class RealtimeGateway implements OnGatewayConnection {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token =
        (client.handshake.auth?.token as string | undefined) ||
        (client.handshake.headers?.authorization?.replace(/^Bearer\s+/i, '') ?? '');
      if (!token) {
        client.disconnect(true);
        return;
      }

      const payload = await this.jwtService.verifyAsync<{ sub: string; sid: string }>(token, {
        secret: process.env.JWT_ACCESS_SECRET || 'zara-dev-access-secret-change-me',
      });

      const session = await this.prisma.session.findUnique({
        where: { id: payload.sid },
      });
      if (!session || session.revokedAt || session.expiresAt < new Date()) {
        client.disconnect(true);
        return;
      }

      client.data.userId = payload.sub;
      client.join(`user:${payload.sub}`);

      const orgId = client.handshake.auth?.organizationId as string | undefined;
      if (orgId) {
        await this.joinVerifiedOrgRoom(client, payload.sub, orgId);
      }
    } catch {
      client.disconnect(true);
    }
  }

  @SubscribeMessage('join_organization')
  async handleJoinOrganization(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { organizationId?: string },
  ) {
    const userId = client.data.userId as string | undefined;
    if (!userId || !body?.organizationId) {
      return { ok: false, error: 'Unauthorized or missing organizationId' };
    }
    const joined = await this.joinVerifiedOrgRoom(client, userId, body.organizationId);
    return { ok: joined };
  }

  private async joinVerifiedOrgRoom(client: Socket, userId: string, organizationId: string) {
    const membership = await this.prisma.organizationMembership.findUnique({
      where: { organizationId_userId: { organizationId, userId } },
    });
    if (!membership || membership.status !== 'ACTIVE') {
      this.logger.warn(`Blocked unauthorized Socket room join user=${userId} org=${organizationId}`);
      return false;
    }

    for (const room of client.rooms) {
      if (room.startsWith('org:') && room !== `org:${organizationId}`) {
        client.leave(room);
      }
    }
    client.join(`org:${organizationId}`);
    return true;
  }

  emitToOrganization(organizationId: string, event: string, payload: unknown) {
    if (!this.server) return;
    this.server.to(`org:${organizationId}`).emit(event, {
      event,
      organizationId,
      timestamp: new Date().toISOString(),
      payload,
    });
  }

  emitToUser(userId: string, event: string, payload: unknown) {
    if (!this.server) return;
    this.server.to(`user:${userId}`).emit(event, {
      event,
      timestamp: new Date().toISOString(),
      payload,
    });
  }
}

