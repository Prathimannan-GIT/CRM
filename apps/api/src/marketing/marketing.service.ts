import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { TenantContext } from '../common/guards/tenant-rbac.guard';

@Injectable()
export class MarketingService {
  constructor(private readonly prisma: PrismaService) {}

  async listCampaigns(tenant: TenantContext) {
    return this.prisma.campaign.findMany({
      where: { organizationId: tenant.organizationId },
      include: { _count: { select: { audiences: true, contacts: true, events: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createCampaign(
    tenant: TenantContext,
    dto: { name: string; channel: string; budget?: number; subject?: string; content?: string; scheduledAt?: string },
  ) {
    return this.prisma.campaign.create({
      data: {
        organizationId: tenant.organizationId,
        name: dto.name,
        channel: dto.channel || 'EMAIL',
        budget: dto.budget || 0,
        subject: dto.subject,
        content: dto.content,
        scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : null,
      },
    });
  }

  async updateCampaignStatus(tenant: TenantContext, id: string, status: string) {
    const campaign = await this.prisma.campaign.findFirst({ where: { id, organizationId: tenant.organizationId } });
    if (!campaign) throw new NotFoundException('Campaign not found');
    const updated = await this.prisma.campaign.update({ where: { id }, data: { status } });
    if (status === 'ACTIVE') {
      await this.prisma.campaignEvent.create({
        data: { organizationId: tenant.organizationId, campaignId: id, eventType: 'LAUNCHED' },
      });
    }
    return updated;
  }

  async listForms(tenant: TenantContext) {
    return this.prisma.marketingForm.findMany({
      where: { organizationId: tenant.organizationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createForm(tenant: TenantContext, dto: { name: string; fieldsJson?: unknown[] }) {
    const slug = `${dto.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Math.floor(1000 + Math.random() * 9000)}`;
    return this.prisma.marketingForm.create({
      data: {
        organizationId: tenant.organizationId,
        name: dto.name,
        slug,
        fieldsJson: (dto.fieldsJson || [
          { key: 'firstName', label: 'First Name', required: true },
          { key: 'email', label: 'Email', required: true },
          { key: 'companyName', label: 'Company' },
        ]) as object,
      },
    });
  }

  async submitPublicForm(slug: string, dto: { firstName: string; lastName?: string; email?: string; phone?: string; companyName?: string }) {
    const form = await this.prisma.marketingForm.findUnique({ where: { slug } });
    if (!form || !form.isActive) throw new NotFoundException('Form not found or inactive');

    const lead = await this.prisma.lead.create({
      data: {
        organizationId: form.organizationId,
        statusCode: 'NEW',
        firstName: dto.firstName || 'Web',
        lastName: dto.lastName || '',
        email: dto.email || null,
        phone: dto.phone || null,
        companyName: dto.companyName || null,
        notes: `Captured via Marketing Form: ${form.name}`,
      },
    });

    await this.prisma.marketingForm.update({
      where: { id: form.id },
      data: { submissions: { increment: 1 } },
    });

    return { submitted: true, leadId: lead.id };
  }

  async listLandingPages(tenant: TenantContext) {
    return this.prisma.landingPage.findMany({
      where: { organizationId: tenant.organizationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createLandingPage(tenant: TenantContext, dto: { title: string; blocksJson?: unknown[] }) {
    const slug = `${dto.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Math.floor(1000 + Math.random() * 9000)}`;
    return this.prisma.landingPage.create({
      data: {
        organizationId: tenant.organizationId,
        title: dto.title,
        slug,
        blocksJson: (dto.blocksJson || [{ type: 'HERO', heading: dto.title }]) as object,
      },
    });
  }

  async listReferralsAndLoyalty(tenant: TenantContext) {
    const [referrals, loyalty] = await Promise.all([
      this.prisma.referralProgram.findMany({ where: { organizationId: tenant.organizationId } }),
      this.prisma.loyaltyAccount.findMany({
        where: { organizationId: tenant.organizationId },
        include: { customer: { select: { id: true, name: true } } },
      }),
    ]);
    return { referrals, loyalty };
  }

  async createReferralProgram(tenant: TenantContext, dto: { name: string; rewardType: string; rewardValue: number }) {
    return this.prisma.referralProgram.create({
      data: {
        organizationId: tenant.organizationId,
        name: dto.name,
        rewardType: dto.rewardType || 'CREDIT',
        rewardValue: dto.rewardValue || 0,
      },
    });
  }
}

