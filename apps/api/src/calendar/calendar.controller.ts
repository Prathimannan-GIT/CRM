import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@zara/shared-types';
import { CurrentTenant, RequirePermissions, TenantContext } from '../common/decorators/auth.decorators';
import { CalendarService } from './calendar.service';

@ApiTags('Calendar & Appointments')
@ApiBearerAuth()
@Controller('calendar')
export class CalendarController {
  constructor(private readonly calendarService: CalendarService) {}

  @Get('appointments')
  @RequirePermissions(PERMISSIONS.CALENDAR_VIEW)
  async appointments(
    @CurrentTenant() tenant: TenantContext,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const data = await this.calendarService.listAppointments(tenant, { from, to });
    return { message: 'Appointments retrieved', data };
  }

  @Post('appointments')
  @RequirePermissions(PERMISSIONS.CALENDAR_MANAGE)
  async createAppointment(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { title: string; description?: string; location?: string; startTime: string; endTime: string; customerId?: string; recurrenceRule?: string },
  ) {
    const data = await this.calendarService.createAppointment(tenant, body);
    return { message: 'Appointment scheduled', data };
  }

  @Patch('appointments/:id/status')
  @RequirePermissions(PERMISSIONS.CALENDAR_MANAGE)
  async updateStatus(@CurrentTenant() tenant: TenantContext, @Param('id') id: string, @Body('status') status: string) {
    const data = await this.calendarService.updateAppointmentStatus(tenant, id, status);
    return { message: 'Appointment status updated', data };
  }

  @Get('meetings')
  @RequirePermissions(PERMISSIONS.CALENDAR_VIEW)
  async meetings(@CurrentTenant() tenant: TenantContext) {
    const data = await this.calendarService.listMeetings(tenant);
    return { message: 'Meetings retrieved', data };
  }

  @Post('meetings')
  @RequirePermissions(PERMISSIONS.CALENDAR_MANAGE)
  async createMeeting(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { title: string; agenda?: string; meetingUrl?: string; startTime: string; endTime: string; participantEmails?: string[] },
  ) {
    const data = await this.calendarService.createMeeting(tenant, body);
    return { message: 'Meeting scheduled', data };
  }

  @Post('meetings/:id/notes')
  @RequirePermissions(PERMISSIONS.CALENDAR_MANAGE)
  async addNote(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body() body: { content: string; actionItems?: string[] },
  ) {
    const data = await this.calendarService.addMeetingNote(tenant, id, body.content, body.actionItems || []);
    return { message: 'Meeting notes saved', data };
  }
}

