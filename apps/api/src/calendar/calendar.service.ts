import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { TenantContext } from '../common/guards/tenant-rbac.guard';

@Injectable()
export class CalendarService {
  constructor(private readonly prisma: PrismaService) {}

  async listAppointments(tenant: TenantContext, query: { from?: string; to?: string }) {
    return this.prisma.appointment.findMany({
      where: {
        organizationId: tenant.organizationId,
        ...(query.from || query.to
          ? {
              startTime: {
                ...(query.from ? { gte: new Date(query.from) } : {}),
                ...(query.to ? { lte: new Date(query.to) } : {}),
              },
            }
          : {}),
      },
      include: { customer: { select: { id: true, name: true } } },
      orderBy: { startTime: 'asc' },
    });
  }

  async createAppointment(
    tenant: TenantContext,
    dto: {
      title: string;
      description?: string;
      location?: string;
      startTime: string;
      endTime: string;
      customerId?: string | null;
      assignedToUserId?: string | null;
      recurrenceRule?: string;
    },
  ) {
    return this.prisma.appointment.create({
      data: {
        organizationId: tenant.organizationId,
        title: dto.title,
        description: dto.description,
        location: dto.location,
        startTime: new Date(dto.startTime),
        endTime: new Date(dto.endTime),
        customerId: dto.customerId || null,
        assignedToUserId: dto.assignedToUserId || tenant.userId,
        recurrenceRule: dto.recurrenceRule || null,
      },
      include: { customer: { select: { id: true, name: true } } },
    });
  }

  async updateAppointmentStatus(tenant: TenantContext, id: string, status: string) {
    const appt = await this.prisma.appointment.findFirst({
      where: { id, organizationId: tenant.organizationId },
    });
    if (!appt) throw new NotFoundException('Appointment not found');
    return this.prisma.appointment.update({ where: { id }, data: { status } });
  }

  async listMeetings(tenant: TenantContext) {
    return this.prisma.meeting.findMany({
      where: { organizationId: tenant.organizationId },
      include: { participants: true, notes: { orderBy: { createdAt: 'desc' } } },
      orderBy: { startTime: 'desc' },
    });
  }

  async createMeeting(
    tenant: TenantContext,
    dto: { title: string; agenda?: string; meetingUrl?: string; startTime: string; endTime: string; participantEmails?: string[] },
  ) {
    return this.prisma.meeting.create({
      data: {
        organizationId: tenant.organizationId,
        title: dto.title,
        agenda: dto.agenda,
        meetingUrl: dto.meetingUrl,
        startTime: new Date(dto.startTime),
        endTime: new Date(dto.endTime),
        organizerId: tenant.userId,
        participants: {
          create: (dto.participantEmails || []).map((email) => ({ email })),
        },
      },
      include: { participants: true, notes: true },
    });
  }

  async addMeetingNote(tenant: TenantContext, meetingId: string, content: string, actionItems: string[] = []) {
    const meeting = await this.prisma.meeting.findFirst({
      where: { id: meetingId, organizationId: tenant.organizationId },
    });
    if (!meeting) throw new NotFoundException('Meeting not found');
    return this.prisma.meetingNote.create({
      data: { meetingId: meeting.id, authorId: tenant.userId, content, actionItems },
    });
  }
}

