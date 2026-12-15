import { BadRequestException, Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/auth.decorators';
import { PrismaService } from '../database/prisma.service';
import { QueueService } from '../queue/queue.service';

interface ContactInquiryDto {
  fullName: string;
  email: string;
  companyName?: string;
  phone?: string;
  topic?: string;
  message: string;
}

@ApiTags('Public Site')
@Controller('public')
export class PublicController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queueService: QueueService,
  ) {}

  @Public()
  @Post('contact')
  async submitContactInquiry(@Body() body: ContactInquiryDto) {
    const fullName = body.fullName?.trim();
    const email = body.email?.trim().toLowerCase();
    const message = body.message?.trim();

    if (!fullName || !email || !email.includes('@') || !message) {
      throw new BadRequestException('Full name, valid email address, and message are required.');
    }

    const topic = body.topic?.trim() || 'General Enquiry';
    const company = body.companyName?.trim() || 'Not specified';
    const phone = body.phone?.trim() || 'Not specified';

    const smtp = await this.queueService.resolveSmtpConfig();
    const targetRecipient =
      smtp?.from && smtp.from !== 'noreply@zyracrm.app'
        ? smtp.from
        : process.env.CONTACT_EMAIL?.trim() || 'owner@apexcloud.io';

    const html = `
      <div style="font-family:Inter,sans-serif;max-width:600px;line-height:1.5;">
        <h2 style="color:#B45309;margin-bottom:8px;">New ZYRA CRM Website Contact Inquiry</h2>
        <p><strong>Name:</strong> ${fullName}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Company:</strong> ${company}</p>
        <p><strong>Phone:</strong> ${phone}</p>
        <p><strong>Topic:</strong> ${topic}</p>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:16px 0;" />
        <p style="white-space:pre-wrap;">${message.replace(/</g, '&lt;')}</p>
      </div>
    `;

    const delivery = await this.queueService.deliverEmail(
      targetRecipient,
      `[Zyra CRM Contact] ${topic} — ${fullName}`,
      html,
      {
        throwOnError: false,
        recordLog: true,
        source: `contact_form:${email}`,
      },
    );

    const inquiry = await this.prisma.scheduledJob.create({
      data: {
        organizationId: null,
        queueName: 'contact_inquiry',
        jobName: 'contact_submission',
        status: delivery.status === 'SENT' ? 'SENT' : 'RECEIVED',
        payload: {
          fullName,
          email,
          companyName: company,
          phone,
          topic,
          message,
          mailStatus: delivery.status,
        },
        completedAt: new Date(),
      },
    });

    return {
      message:
        delivery.status === 'SENT'
          ? 'Thank you! Your inquiry has been received and emailed to the Zyra team.'
          : 'Thank you! Your inquiry has been saved securely and queued for our team.',
      data: {
        inquiryId: inquiry.id,
        emailStatus: delivery.status,
      },
    };
  }
}

