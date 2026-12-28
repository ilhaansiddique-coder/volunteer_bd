import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from './prisma.service';

export interface AuditActor {
  sub?: string;
  email?: string | null;
  role?: string;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(
    actor: AuditActor | undefined,
    entry: {
      action: string;
      targetType: string;
      targetId?: string | null;
      summary: string;
      details?: Record<string, unknown>;
    },
  ) {
    try {
      await this.prisma.auditLog.create({
        data: {
          actorId: actor?.sub ?? null,
          actorEmail: (actor?.email || 'system').toLowerCase(),
          actorRole: actor?.role || 'ADMIN',
          action: entry.action,
          targetType: entry.targetType,
          targetId: entry.targetId ?? null,
          summary: entry.summary,
          details: entry.details
            ? (entry.details as Prisma.InputJsonValue)
            : Prisma.JsonNull,
        },
      });
    } catch {
      // Never block primary admin workflow if audit write fails
    }
  }

  async getOverview(options: {
    actorEmail?: string;
    action?: string;
    search?: string;
    page?: number;
    pageSize?: number;
  }) {
    const page = options.page && options.page > 0 ? options.page : 1;
    const pageSize =
      options.pageSize && options.pageSize > 0 ? Math.min(options.pageSize, 100) : 50;

    const where: Prisma.AuditLogWhereInput = {};
    if (options.actorEmail) where.actorEmail = options.actorEmail.toLowerCase();
    if (options.action) where.action = options.action;
    if (options.search) {
      where.OR = [
        { actorEmail: { contains: options.search, mode: 'insensitive' } },
        { summary: { contains: options.search, mode: 'insensitive' } },
        { targetType: { contains: options.search, mode: 'insensitive' } },
        { targetId: { contains: options.search, mode: 'insensitive' } },
      ];
    }

    const [
      logs,
      totalLogs,
      admins,
      adminUsers,
      approvedMembers,
      reviewedRegistrations,
      recentUsers,
      recentLandingPages,
      recentDonations,
      recentMessages,
      totalMembers,
      totalDonations,
      totalSubscribers,
      totalMessages,
      totalApplications,
    ] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: pageSize,
        skip: (page - 1) * pageSize,
      }),
      this.prisma.auditLog.count({ where }),
      this.prisma.admin.findMany({
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          lastLoginAt: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      this.prisma.user.findMany({
        where: { role: { in: ['ADMIN', 'SUPER_ADMIN'] } },
        select: { id: true, email: true, name: true, role: true },
      }),
      this.prisma.member.findMany({
        orderBy: { updatedAt: 'desc' },
        take: 40,
        select: {
          id: true,
          memberId: true,
          fullName: true,
          category: true,
          status: true,
          approvedById: true,
          approvedAt: true,
          adminNote: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      this.prisma.registration.findMany({
        orderBy: { updatedAt: 'desc' },
        take: 40,
        select: {
          id: true,
          name: true,
          mobile: true,
          status: true,
          approvedAt: true,
          adminNote: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      this.prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        take: 30,
        select: {
          id: true,
          email: true,
          name: true,
          phone: true,
          role: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      this.prisma.landingPage.findMany({
        orderBy: { updatedAt: 'desc' },
        take: 20,
        select: { id: true, slug: true, titleEn: true, published: true, createdAt: true, updatedAt: true },
      }),
      this.prisma.donation.findMany({
        orderBy: { createdAt: 'desc' },
        take: 20,
        select: { id: true, amount: true, type: true, phoneOrEmail: true, status: true, createdAt: true },
      }),
      this.prisma.contactMessage.findMany({
        orderBy: { createdAt: 'desc' },
        take: 20,
        select: { id: true, name: true, email: true, subject: true, createdAt: true },
      }),
      this.prisma.member.count(),
      this.prisma.donation.count(),
      this.prisma.subscriber.count(),
      this.prisma.contactMessage.count(),
      this.prisma.application.count(),
    ]);

    const actorLookup = new Map<string, { email: string; role: string }>();
    for (const a of admins) {
      actorLookup.set(a.id, { email: a.email, role: a.role });
    }
    for (const u of adminUsers) {
      actorLookup.set(u.id, { email: u.email || u.name, role: u.role });
    }

    type HistoricalEvent = {
      id: string;
      timestamp: string;
      actorEmail: string;
      actorRole: string;
      action: string;
      targetType: string;
      targetId: string;
      summary: string;
    };

    const historical: HistoricalEvent[] = [];

    for (const a of admins) {
      if (a.lastLoginAt) {
        historical.push({
          id: `hist-login-${a.id}`,
          timestamp: a.lastLoginAt.toISOString(),
          actorEmail: a.email,
          actorRole: a.role,
          action: 'LAST_LOGIN',
          targetType: 'Admin',
          targetId: a.id,
          summary: `${a.email} (${a.role}) last signed in to Admin Dashboard`,
        });
      }
    }

    for (const m of approvedMembers) {
      const actor = m.approvedById ? actorLookup.get(m.approvedById) : undefined;
      if (m.approvedAt || m.adminNote || m.status !== 'PENDING') {
        historical.push({
          id: `hist-member-${m.id}`,
          timestamp: (m.approvedAt || m.updatedAt).toISOString(),
          actorEmail: actor?.email || (m.approvedById ? `ID:${m.approvedById}` : 'admin'),
          actorRole: actor?.role || 'ADMIN',
          action: `MEMBER_${m.status}`,
          targetType: 'Member',
          targetId: m.memberId,
          summary: `Member ${m.fullName} (${m.memberId}, ${m.category}) marked ${m.status}${m.adminNote ? ` — "${m.adminNote}"` : ''}`,
        });
      }
    }

    for (const r of reviewedRegistrations) {
      if (r.approvedAt || r.adminNote || r.status !== 'NEW') {
        historical.push({
          id: `hist-reg-${r.id}`,
          timestamp: (r.approvedAt || r.updatedAt).toISOString(),
          actorEmail: 'admin',
          actorRole: 'ADMIN',
          action: `REGISTRATION_${r.status}`,
          targetType: 'Registration',
          targetId: r.id,
          summary: `Trip registration for ${r.name} (${r.mobile}) marked ${r.status}${r.adminNote ? ` — "${r.adminNote}"` : ''}`,
        });
      }
    }

    for (const u of recentUsers) {
      historical.push({
        id: `hist-user-${u.id}`,
        timestamp: u.createdAt.toISOString(),
        actorEmail: u.email || u.phone || u.id,
        actorRole: u.role,
        action: 'ACCOUNT_CREATED',
        targetType: 'User',
        targetId: u.id,
        summary: `Account ${u.name} (${u.email || u.phone}) registered with role ${u.role}`,
      });
    }

    for (const lp of recentLandingPages) {
      historical.push({
        id: `hist-lp-${lp.id}`,
        timestamp: lp.updatedAt.toISOString(),
        actorEmail: 'admin',
        actorRole: 'ADMIN',
        action: 'LANDING_PAGE',
        targetType: 'LandingPage',
        targetId: lp.slug,
        summary: `Landing page "${lp.titleEn}" (/${lp.slug}) — ${lp.published ? 'Published' : 'Draft'}`,
      });
    }

    for (const d of recentDonations) {
      historical.push({
        id: `hist-don-${d.id}`,
        timestamp: d.createdAt.toISOString(),
        actorEmail: d.phoneOrEmail,
        actorRole: 'DONOR',
        action: 'DONATION',
        targetType: 'Donation',
        targetId: d.id,
        summary: `Donation ৳${String(d.amount)} (${d.type}) — ${d.status}`,
      });
    }

    for (const msg of recentMessages) {
      historical.push({
        id: `hist-msg-${msg.id}`,
        timestamp: msg.createdAt.toISOString(),
        actorEmail: msg.email,
        actorRole: 'VISITOR',
        action: 'CONTACT_MESSAGE',
        targetType: 'ContactMessage',
        targetId: msg.id,
        summary: `Contact message from ${msg.name}: "${msg.subject}"`,
      });
    }

    historical.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

    return {
      logs,
      totalLogs,
      page,
      pageSize,
      historical,
      admins,
      stats: {
        totalLogs,
        totalAdmins: admins.length,
        totalMembers,
        totalDonations,
        totalSubscribers,
        totalMessages,
        totalApplications,
      },
    };
  }
}
