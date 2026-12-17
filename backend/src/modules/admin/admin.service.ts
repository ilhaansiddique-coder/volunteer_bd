import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Prisma, PrismaClient } from '@prisma/client';
import { ConfigService } from '../../config/config.service';
import {
  computeMemberBillingCycle,
  computeMemberValidityWindow,
  DEFAULT_PAYMENT_ACCOUNTS,
} from '../../common/payment-accounts';
import { AuditService } from '../../database/audit.service';
import { PrismaService } from '../../database/prisma.service';
import type {
  ApplicationStatusDto,
  ContactStatusDto,
  DonationStatusDto,
  PaymentVerifyDto,
} from './admin.dto';
import type { AdminTokenPayload } from './admin.guard';

type ModelName = Prisma.ModelName;

const CONTENT_MODELS: ModelName[] = [
  'Hero',
  'AboutSection',
  'LeadershipMessage',
  'Institution',
  'Activity',
  'Fund',
  'HomeVideo',
  'HomeSlider',
  'GalleryImage',
  'BlogPost',
  'Notice',
  'Faq',
  'Product',
  'EventFormTemplate',
];

const SUBMISSION_MODELS: ModelName[] = [
  'Subscriber',
  'ContactMessage',
  'Donation',
  'Application',
];

const ORDERED_MODELS = new Set<ModelName>([
  'Institution',
  'Activity',
  'LeadershipMessage',
  'Fund',
  'HomeVideo',
  'HomeSlider',
  'GalleryImage',
  'Faq',
  'Product',
]);

const RESERVED_ADMIN_ROUTES = new Set([
  'audit',
  'dashboard',
  'settings',
  'donations',
  'applications',
  'contact-messages',
  'subscribers',
  'user',
  'users',
  'member',
  'members',
  'landing-page',
  'landing-pages',
  'payment',
  'payments',
]);

const MODEL_ALLOWED_FIELDS: Record<string, string[]> = {
  Hero: [
    'enabled',
    'titleEn',
    'titleBn',
    'descriptionEn',
    'descriptionBn',
    'taglineEn',
    'taglineBn',
    'highlightEn',
    'highlightBn',
    'ctaPrimaryText',
    'ctaPrimaryLink',
    'ctaSecondaryText',
    'ctaSecondaryLink',
    'backgroundImage',
    'style',
  ],
  AboutSection: [
    'enabled',
    'taglineEn',
    'taglineBn',
    'titleEn',
    'titleBn',
    'contentEn',
    'contentBn',
    'image',
    'items',
    'style',
  ],
  LeadershipMessage: [
    'role',
    'nameEn',
    'nameBn',
    'messageEn',
    'messageBn',
    'image',
    'enabled',
    'order',
    'style',
  ],
  Institution: ['name', 'website', 'description', 'logo', 'order', 'enabled', 'style'],
  Activity: [
    'slug',
    'titleEn',
    'titleBn',
    'tagEn',
    'tagBn',
    'excerptEn',
    'excerptBn',
    'contentEn',
    'contentBn',
    'image',
    'startDate',
    'endDate',
    'timezone',
    'locationType',
    'venueName',
    'venueAddress',
    'mapUrl',
    'virtualLink',
    'registrationEnabled',
    'registrationDeadline',
    'capacity',
    'waitlistEnabled',
    'ticketTiers',
    'bkashNumber',
    'formSchema',
    'fundraisingEnabled',
    'goalAmount',
    'raisedAmount',
    'allowDonationOnly',
    'feeCoverageEnabled',
    'feePercent',
    'order',
    'featured',
    'published',
    'style',
  ],
  Fund: [
    'titleEn',
    'titleBn',
    'descriptionEn',
    'descriptionBn',
    'target',
    'raised',
    'image',
    'order',
    'enabled',
    'countdownEnabled',
    'endAt',
    'style',
  ],
  HomeVideo: ['badgeEn', 'badgeBn', 'titleEn', 'titleBn', 'youtubeUrl', 'enabled', 'order', 'style'],
  HomeSlider: ['titleEn', 'titleBn', 'image', 'link', 'enabled', 'order'],
  GalleryImage: ['titleEn', 'titleBn', 'category', 'image', 'order', 'published', 'style'],
  BlogPost: [
    'slug',
    'titleEn',
    'titleBn',
    'excerptEn',
    'excerptBn',
    'contentEn',
    'contentBn',
    'image',
    'author',
    'publishedAt',
    'published',
    'style',
  ],
  Notice: ['titleEn', 'titleBn', 'contentEn', 'contentBn', 'publishedAt', 'published', 'style'],
  Faq: ['questionEn', 'questionBn', 'answerEn', 'answerBn', 'order', 'published', 'style'],
  Product: ['type', 'titleEn', 'titleBn', 'descriptionEn', 'descriptionBn', 'price', 'order', 'published', 'style'],
  EventFormTemplate: ['name', 'description', 'schema'],
};

const IMAGE_FIELDS = new Set(['backgroundImage', 'image', 'logo']);
const DECIMAL_FIELDS = new Set(['target', 'raised', 'price', 'goalAmount', 'raisedAmount', 'feePercent']);
const DATE_FIELDS = new Set(['endAt', 'publishedAt', 'startDate', 'endDate', 'registrationDeadline']);
const INT_FIELDS = new Set(['order', 'capacity']);
const NULLABLE_INT_FIELDS = new Set(['capacity']);

const SEARCH_FIELDS: Partial<Record<ModelName, string[]>> = {
  Hero: ['titleEn', 'titleBn'],
  AboutSection: ['titleEn', 'taglineEn'],
  LeadershipMessage: ['nameEn', 'nameBn', 'messageEn', 'messageBn'],
  Institution: ['name', 'website'],
  Activity: ['titleEn', 'titleBn', 'slug', 'tagEn', 'venueName'],
  EventFormTemplate: ['name', 'description'],
  Fund: ['titleEn', 'titleBn'],
  HomeVideo: ['titleEn', 'titleBn', 'badgeEn'],
  HomeSlider: ['titleEn', 'titleBn', 'link'],
  GalleryImage: ['titleEn', 'titleBn', 'category'],
  BlogPost: ['titleEn', 'titleBn', 'slug', 'author'],
  Notice: ['titleEn', 'titleBn'],
  Faq: ['questionEn', 'questionBn'],
  Product: ['titleEn', 'titleBn'],
  Subscriber: ['email'],
  ContactMessage: ['name', 'email', 'subject'],
  Donation: ['phoneOrEmail', 'name', 'txnId', 'type', 'status'],
  Application: ['fullName', 'email', 'type', 'status'],
};

type Delegate = {
  create(args: { data: unknown }): Promise<unknown>;
  update(args: { where: { id: string }; data: unknown }): Promise<unknown>;
  delete(args: { where: { id: string } }): Promise<unknown>;
  findUnique(args: { where: { id: string }; include?: unknown }): Promise<unknown>;
  findMany(args?: unknown): Promise<unknown[]>;
  count(args?: unknown): Promise<number>;
};

function delegate(prisma: PrismaClient, model: ModelName): Delegate {
  const db = prisma as unknown as Record<string, Delegate | undefined>;
  const d = db[model.charAt(0).toLowerCase() + model.slice(1)];
  if (!d) throw new BadRequestException(`Unknown model: ${model}`);
  return d;
}

function isValidImageValue(val: unknown): boolean {
  if (val === null || val === undefined || val === '') return true;
  if (typeof val !== 'string') return false;
  if (val.startsWith('data:')) {
    if (!/^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,/.test(val)) return false;
    return val.length <= 5_500_000;
  }
  return val.length <= 1000;
}

const STYLE_KEYS = [
  'fontFamily',
  'titleSize',
  'bodySize',
  'titleColor',
  'bodyColor',
  'accentColor',
  'bgColor',
  'primaryBtnBg',
  'primaryBtnText',
  'secondaryBtnBg',
  'secondaryBtnText',
] as const;

function sanitizeStyleValue(raw: unknown): Prisma.InputJsonValue | typeof Prisma.JsonNull {
  if (raw === null || raw === undefined) return Prisma.JsonNull;
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    throw new BadRequestException('style must be an object');
  }
  const src = raw as Record<string, unknown>;
  const out: Record<string, string> = {};
  for (const k of STYLE_KEYS) {
    const v = src[k];
    if (typeof v !== 'string') continue;
    const trimmed = v.trim();
    if (!trimmed) continue;
    if (trimmed.length > 80 || /[;{}<>]/.test(trimmed)) {
      throw new BadRequestException(`Invalid CSS value for style.${k}`);
    }
    out[k] = trimmed;
  }
  return Object.keys(out).length ? (out as Prisma.InputJsonValue) : Prisma.JsonNull;
}

function sanitizeCmsPayload(model: ModelName, raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new BadRequestException('Payload must be a JSON object');
  }
  const allowed = MODEL_ALLOWED_FIELDS[model];
  if (!allowed) throw new BadRequestException(`Model not editable: ${model}`);

  const input = raw as Record<string, unknown>;
  const clean: Record<string, unknown> = {};

  for (const key of allowed) {
    if (!(key in input)) continue;
    let value = input[key];

    if (key === 'style') {
      clean[key] = sanitizeStyleValue(value);
      continue;
    }

    if (IMAGE_FIELDS.has(key) && !isValidImageValue(value)) {
      throw new BadRequestException(`${key} must be a URL/path or PNG/JPEG/WebP/SVG image under 4MB`);
    }

    if (DECIMAL_FIELDS.has(key)) {
      if (value === '' || value === null || value === undefined) {
        value = null;
      } else {
        const num = Number(value);
        if (!Number.isFinite(num) || num < 0) {
          throw new BadRequestException(`${key} must be a valid non-negative number`);
        }
        value = num;
      }
    }

    if (INT_FIELDS.has(key)) {
      if (NULLABLE_INT_FIELDS.has(key) && (value === '' || value === null || value === undefined)) {
        value = null;
      } else {
        const n = Number(value);
        if (!Number.isFinite(n) || (NULLABLE_INT_FIELDS.has(key) && n < 1)) {
          throw new BadRequestException(`${key} must be a valid integer`);
        }
        value = Math.trunc(n);
      }
    }

    if (DATE_FIELDS.has(key)) {
      if (value === '' || value === null || value === undefined) {
        value = key === 'publishedAt' ? new Date() : null;
      } else {
        const d = new Date(String(value));
        if (Number.isNaN(d.getTime())) {
          throw new BadRequestException(`${key} must be a valid date`);
        }
        value = d;
      }
    }

    clean[key] = value;
  }

  if (model === 'LeadershipMessage') {
    if ('role' in input && !['CHAIRMAN', 'SECRETARY'].includes(String(input.role))) {
      throw new BadRequestException('role must be CHAIRMAN or SECRETARY');
    }
    for (const key of ['nameEn', 'messageEn', 'image']) {
      if (key in input && (typeof input[key] !== 'string' || !input[key].trim())) {
        throw new BadRequestException(`${key} is required`);
      }
    }
  }

  return clean;
}

function mapPrismaError(err: unknown): never {
  const code = (err as { code?: string })?.code;
  if (code === 'P2002') {
    throw new ConflictException('A record with this unique value already exists');
  }
  if (code === 'P2025') {
    throw new NotFoundException('Record not found');
  }
  if (err instanceof Prisma.PrismaClientValidationError) {
    throw new BadRequestException('Invalid fields or missing required data');
  }
  throw err;
}

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly auditService: AuditService,
  ) {}

  private async signToken(admin: { id: string; email: string; role: string }) {
    const payload: AdminTokenPayload = {
      sub: admin.id,
      email: admin.email,
      role: admin.role || 'ADMIN',
    };
    return this.jwtService.signAsync(payload, {
      secret: this.configService.get('JWT_ACCESS_SECRET'),
      expiresIn: this.configService.get('JWT_ACCESS_EXPIRY', '24h') as `${number}h`,
    });
  }

  async login(email: string, password: string) {
    const admin = await this.prisma.admin.findUnique({
      where: { email: email.toLowerCase() },
    });
    if (!admin || !(await bcrypt.compare(password, admin.passwordHash))) {
      throw new BadRequestException('Invalid credentials');
    }
    const role = admin.role || 'ADMIN';
    await this.prisma.admin.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
    });
    await this.auditService.log(
      { sub: admin.id, email: admin.email, role },
      {
        action: 'ADMIN_LOGIN',
        targetType: 'Admin',
        targetId: admin.id,
        summary: `${admin.email} (${role}) signed in to Admin Dashboard`,
      },
    );
    const token = await this.signToken({ id: admin.id, email: admin.email, role });
    return {
      success: true,
      token,
      admin: { id: admin.id, email: admin.email, name: admin.name, role },
    };
  }

  async changePassword(actor: AdminTokenPayload, currentPassword: string, newPassword: string) {
    const email = actor.email.toLowerCase();
    const admin = await this.prisma.admin.findUnique({ where: { email } });
    const user = await this.prisma.user.findUnique({ where: { email } });
    const currentHash = admin?.passwordHash ?? user?.passwordHash;
    if (!currentHash || !(await bcrypt.compare(currentPassword, currentHash))) {
      throw new BadRequestException('Current password is incorrect');
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    if (admin) {
      await this.prisma.admin.update({ where: { id: admin.id }, data: { passwordHash } });
    }
    if (user) {
      await this.prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
    }

    await this.auditService.log(actor, {
      action: 'ADMIN_PASSWORD_CHANGE',
      targetType: 'Admin',
      targetId: actor.sub,
      summary: `${actor.email} changed their own password`,
    });
    return { success: true, message: 'Password updated successfully' };
  }

  async me(payload: AdminTokenPayload) {
    let admin = await this.prisma.admin.findUnique({
      where: { id: payload.sub },
    });
    if (!admin && payload.email) {
      admin = await this.prisma.admin.findUnique({
        where: { email: payload.email.toLowerCase() },
      });
    }
    if (admin) {
      return {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role || 'ADMIN',
      };
    }
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });
    if (user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN')) {
      return { id: user.id, email: user.email ?? '', name: user.name, role: user.role };
    }
    throw new NotFoundException('Admin not found');
  }

  async getDashboardStats() {
    const [
      membersTotal,
      membersPending,
      donationsTotal,
      donationsConfirmed,
      confirmedSum,
      activitiesCount,
      fundsCount,
      blogsCount,
      messagesUnread,
      applicationsPending,
      subscribersCount,
    ] = await Promise.all([
      this.prisma.member.count(),
      this.prisma.member.count({ where: { status: 'PENDING' } }),
      this.prisma.donation.count(),
      this.prisma.donation.count({ where: { status: 'CONFIRMED' } }),
      this.prisma.donation.aggregate({
        where: { status: 'CONFIRMED' },
        _sum: { amount: true },
      }),
      this.prisma.activity.count(),
      this.prisma.fund.count(),
      this.prisma.blogPost.count(),
      this.prisma.contactMessage.count({ where: { status: 'NEW' } }),
      this.prisma.application.count({ where: { status: 'PENDING' } }),
      this.prisma.subscriber.count(),
    ]);
    return {
      membersTotal,
      membersPending,
      donationsTotal,
      donationsConfirmed,
      donationsConfirmedAmount: Number(confirmedSum._sum.amount ?? 0),
      activitiesCount,
      fundsCount,
      blogsCount,
      messagesUnread,
      applicationsPending,
      subscribersCount,
    };
  }

  // ---------------------------------------------------------------------------
  // Site settings CMS
  // ---------------------------------------------------------------------------

  async listSettings() {
    const items = await this.prisma.siteSetting.findMany({ orderBy: { key: 'asc' } });
    if (!items.some((i) => i.key === 'paymentAccounts')) {
      items.push({
        id: 'default-paymentAccounts',
        key: 'paymentAccounts',
        value: DEFAULT_PAYMENT_ACCOUNTS as unknown as Prisma.JsonValue,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }
    return { items };
  }

  async getSetting(key: string) {
    const item = await this.prisma.siteSetting.findUnique({ where: { key } });
    if (!item && key === 'paymentAccounts') {
      return { id: 'default-paymentAccounts', key: 'paymentAccounts', value: DEFAULT_PAYMENT_ACCOUNTS };
    }
    if (!item) throw new NotFoundException(`Setting "${key}" not found`);
    return item;
  }

  async upsertSetting(key: string, value: unknown, actor?: AdminTokenPayload) {
    if (!key || !/^[a-zA-Z0-9_-]{2,64}$/.test(key)) {
      throw new BadRequestException('Invalid setting key');
    }
    const item = await this.prisma.siteSetting.upsert({
      where: { key },
      update: { value: value as Prisma.InputJsonValue },
      create: { key, value: value as Prisma.InputJsonValue },
    });
    await this.auditService.log(actor, {
      action: 'SETTING_UPDATE',
      targetType: 'SiteSetting',
      targetId: key,
      summary: `Updated site setting "${key}"`,
    });
    return { success: true, item };
  }

  async removeSetting(key: string, actor?: AdminTokenPayload) {
    const protectedKeys = new Set(['site', 'zakatNisab', 'contact', 'connect', 'newsletter', 'memberCategories', 'paymentAccounts']);
    if (protectedKeys.has(key)) {
      throw new BadRequestException(`Core setting "${key}" cannot be deleted`);
    }
    try {
      await this.prisma.siteSetting.delete({ where: { key } });
    } catch (err) {
      mapPrismaError(err);
    }
    await this.auditService.log(actor, {
      action: 'SETTING_DELETE',
      targetType: 'SiteSetting',
      targetId: key,
      summary: `Deleted site setting "${key}"`,
    });
    return { success: true };
  }

  // ---------------------------------------------------------------------------
  // Submissions workflows
  // ---------------------------------------------------------------------------

  async setDonationStatus(id: string, dto: DonationStatusDto, actor?: AdminTokenPayload) {
    const result = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.donation.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException('Donation not found');

      const nextFundId = dto.fundId !== undefined ? dto.fundId || null : existing.fundId;
      if (nextFundId) {
        const fund = await tx.fund.findUnique({ where: { id: nextFundId } });
        if (!fund) throw new NotFoundException('Target fund not found');
      }

      const wasConfirmed = existing.status === 'CONFIRMED';
      const willConfirm = dto.status === 'CONFIRMED';
      let memberDbId = willConfirm ? existing.memberDbId : null;
      if (dto.confirmedMemberId != null) {
        if (!actor?.sub) throw new ForbiddenException('Admin verification required');
        if (!willConfirm && dto.confirmedMemberId.trim()) {
          throw new BadRequestException('Only an authorized donation can be linked to a member');
        }
        const reference = dto.confirmedMemberId.trim().toUpperCase();
        memberDbId = null;
        if (reference) {
          const member = await tx.member.findFirst({
            where: { memberId: { equals: reference, mode: 'insensitive' }, status: 'APPROVED' },
            select: { id: true },
          });
          if (!member) throw new BadRequestException('Approved membership not found; check the member ID before linking');
          memberDbId = member.id;
        }
      }

      if (wasConfirmed && existing.fundId && (!willConfirm || existing.fundId !== nextFundId)) {
        await tx.fund.update({
          where: { id: existing.fundId },
          data: { raised: { decrement: existing.amount } },
        });
      }
      if (willConfirm && nextFundId && (!wasConfirmed || existing.fundId !== nextFundId)) {
        await tx.fund.update({
          where: { id: nextFundId },
          data: { raised: { increment: existing.amount } },
        });
      }

      const nextVerification =
        dto.status === 'CONFIRMED'
          ? 'AUTHORIZED'
          : dto.status === 'REJECTED'
            ? 'REJECTED'
            : 'PENDING_VERIFICATION';

      return tx.donation.update({
        where: { id },
        data: {
          status: dto.status,
          memberDbId,
          adminNote: dto.note,
          fundId: nextFundId,
          verificationStatus: nextVerification,
          verificationNote: dto.note ?? existing.verificationNote,
          verifiedAt: dto.status === 'PENDING' ? null : new Date(),
          verifiedByEmail: dto.status === 'PENDING' ? null : actor?.email ?? null,
          confirmedAt: willConfirm ? new Date() : null,
          confirmedById: willConfirm ? actor?.sub ?? null : null,
        },
        include: { fund: { select: { id: true, titleEn: true } } },
      });
    });

    await this.auditService.log(actor, {
      action: 'DONATION_STATUS',
      targetType: 'Donation',
      targetId: id,
      summary: `Donation ${result.txnId || id} (৳${String(result.amount)}) marked ${dto.status}${dto.note ? ` — "${dto.note}"` : ''}`,
      details: { requestedMemberId: result.requestedMemberId, memberDbId: result.memberDbId,
        confirmedMemberId: dto.confirmedMemberId ?? null },
    });
    return { success: true, data: result };
  }

  async listPayments(filters: {
    source?: string;
    verificationStatus?: string;
    channel?: string;
    search?: string;
  }) {
    const [donations, registrations, memberPayments, legacyMembers] = await Promise.all([
      this.prisma.donation.findMany({
        orderBy: { createdAt: 'desc' },
        take: 200,
        include: { fund: { select: { id: true, titleEn: true } },
          member: { select: { memberId: true, fullName: true } } },
      }),
      this.prisma.registration.findMany({
        where: {
          OR: [
            { bkashTrxId: { not: null } },
            { receipt: { not: null } },
            { totalAmount: { gt: 0 } },
          ],
        },
        orderBy: { createdAt: 'desc' },
        take: 200,
      }),
      this.prisma.memberPayment.findMany({
        orderBy: { createdAt: 'desc' },
        take: 200,
        include: { member: true },
      }),
      this.prisma.member.findMany({
        where: {
          payments: { none: {} },
          OR: [
            { trxId: { not: null } },
            { receipt: { not: null } },
            { fee: { gt: 0 } },
          ],
        },
        orderBy: { createdAt: 'desc' },
        take: 200,
      }),
    ]);

    const normalized = [
      ...donations.map((d) => ({
        id: d.id,
        source: 'donation' as const,
        reference: d.txnId || d.id.slice(0, 8),
        payerName: d.name || 'Donor',
        payerContact: d.phoneOrEmail,
        purpose: d.fund?.titleEn || d.type || 'Donation',
        fundId: d.fundId,
        requestedMemberId: d.requestedMemberId,
        linkedMember: d.member,
        amount: Number(d.amount || 0),
        paymentCategory: d.paymentCategory || (d.paymentChannel ? 'MOBILE_BANKING' : null),
        paymentChannel: d.paymentChannel || 'Unspecified',
        accountPaidTo: d.accountNumberPaidTo || null,
        senderAccount: d.senderAccount || null,
        trxId: d.paymentTrxId || null,
        receipt: d.receipt || null,
        recordStatus: d.status,
        verificationStatus:
          d.verificationStatus ||
          (d.status === 'CONFIRMED' ? 'AUTHORIZED' : d.status === 'REJECTED' ? 'REJECTED' : 'PENDING_VERIFICATION'),
        verificationNote: d.verificationNote || d.adminNote || null,
        verifiedAt: d.verifiedAt || d.confirmedAt || null,
        verifiedByEmail: d.verifiedByEmail || null,
        createdAt: d.createdAt,
      })),
      ...registrations.map((r) => ({
        id: r.id,
        source: 'registration' as const,
        reference: r.checkInCode || r.id.slice(0, 8),
        payerName: r.name,
        payerContact: r.mobile + (r.email ? ` • ${r.email}` : ''),
        purpose: `${r.tierName || r.paymentType || 'Event'} (#${r.tag})`,
        fundId: null,
        amount: Number(r.totalAmount || r.ticketAmount || 0),
        paymentCategory: r.paymentCategory || (r.bkashTrxId ? 'MOBILE_BANKING' : null),
        paymentChannel: r.paymentChannel || (r.bkashTrxId ? 'bKash' : 'Manual'),
        accountPaidTo: r.accountPaidTo || null,
        senderAccount: r.senderAccount || null,
        trxId: r.bkashTrxId || null,
        receipt: r.receipt || null,
        recordStatus: r.status,
        verificationStatus:
          r.verificationStatus !== 'NOT_REQUIRED'
            ? r.verificationStatus
            : r.status === 'APPROVED'
              ? 'AUTHORIZED'
              : r.status === 'REJECTED'
                ? 'REJECTED'
                : 'PENDING_VERIFICATION',
        verificationNote: r.verificationNote || r.adminNote || null,
        verifiedAt: r.verifiedAt || r.approvedAt || null,
        verifiedByEmail: r.verifiedByEmail || null,
        createdAt: r.createdAt,
      })),
      ...memberPayments.map((p) => ({
        id: p.id,
        source: 'member' as const,
        reference: p.memberId,
        payerName: p.member.fullName,
        payerContact: `${p.member.mobile} • ${p.member.email}`,
        purpose: `${p.type === 'RENEWAL' ? 'Renewal' : 'Membership'} (${p.member.categoryLabelEn || p.member.category}${p.periodLabel ? ` • ${p.periodLabel}` : ''})`,
        fundId: null,
        amount: Number(p.amount || 0),
        paymentCategory: p.paymentCategory || (p.trxId ? 'MOBILE_BANKING' : null),
        paymentChannel: p.paymentChannel || (p.trxId ? 'bKash / Bank' : 'Manual'),
        accountPaidTo: p.accountPaidTo || null,
        senderAccount: p.senderAccount || null,
        trxId: p.trxId || null,
        receipt: p.receipt || null,
        recordStatus: p.member.status,
        verificationStatus: p.verificationStatus,
        verificationNote: p.verificationNote || p.member.adminNote || null,
        verifiedAt: p.verifiedAt || null,
        verifiedByEmail: p.verifiedByEmail || null,
        createdAt: p.createdAt,
      })),
      ...legacyMembers.map((m) => ({
        id: m.id,
        source: 'member' as const,
        reference: m.memberId,
        payerName: m.fullName,
        payerContact: `${m.mobile} • ${m.email}`,
        purpose: `Membership (${m.categoryLabelEn || m.category})`,
        fundId: null,
        amount: Number(m.fee || 0),
        paymentCategory: m.paymentCategory || (m.trxId ? 'MOBILE_BANKING' : null),
        paymentChannel: m.paymentChannel || (m.trxId ? 'bKash / Bank' : 'Pay Later / Unpaid'),
        accountPaidTo: m.accountPaidTo || null,
        senderAccount: m.senderAccount || null,
        trxId: m.trxId || null,
        receipt: m.receipt || null,
        recordStatus: m.status,
        verificationStatus:
          m.verificationStatus !== 'NOT_REQUIRED'
            ? m.verificationStatus
            : m.trxId || m.receipt
              ? 'PENDING_VERIFICATION'
              : 'NOT_REQUIRED',
        verificationNote: m.verificationNote || m.adminNote || null,
        verifiedAt: m.verifiedAt || null,
        verifiedByEmail: m.verifiedByEmail || null,
        createdAt: m.createdAt,
      })),
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const trxCounts = new Map<string, number>();
    for (const item of normalized) {
      const code = item.trxId?.trim().toLowerCase();
      if (code) trxCounts.set(code, (trxCounts.get(code) || 0) + 1);
    }
    const duplicateTrxIds = Array.from(trxCounts.entries())
      .filter(([, count]) => count > 1)
      .map(([code]) => code);

    const summary = {
      pendingCount: normalized.filter((i) => i.verificationStatus === 'PENDING_VERIFICATION').length,
      pendingAmount: normalized
        .filter((i) => i.verificationStatus === 'PENDING_VERIFICATION')
        .reduce((acc, i) => acc + i.amount, 0),
      authorizedCount: normalized.filter((i) => i.verificationStatus === 'AUTHORIZED').length,
      authorizedAmount: normalized
        .filter((i) => i.verificationStatus === 'AUTHORIZED')
        .reduce((acc, i) => acc + i.amount, 0),
      rejectedCount: normalized.filter((i) => i.verificationStatus === 'REJECTED').length,
    };

    const s = filters.search?.trim().toLowerCase();
    const filtered = normalized.filter((i) => {
      if (filters.source && filters.source !== 'all' && i.source !== filters.source) return false;
      if (filters.verificationStatus && i.verificationStatus !== filters.verificationStatus) return false;
      if (filters.channel && !i.paymentChannel.toLowerCase().includes(filters.channel.toLowerCase())) return false;
      if (s) {
        const hay = [i.reference, i.payerName, i.payerContact, i.trxId || '', i.senderAccount || '', i.purpose,
          'requestedMemberId' in i ? i.requestedMemberId : '',
          'linkedMember' in i ? i.linkedMember?.memberId : '']
          .join(' ')
          .toLowerCase();
        if (!hay.includes(s)) return false;
      }
      return true;
    });

    return { summary, duplicateTrxIds, items: filtered };
  }

  async verifyPayment(
    source: string,
    id: string,
    dto: PaymentVerifyDto,
    actor?: AdminTokenPayload,
  ) {
    const authorize = dto.action === 'AUTHORIZE';
    const nextVerification = authorize ? 'AUTHORIZED' : 'REJECTED';

    if (source === 'donation') {
      const res = await this.setDonationStatus(
        id,
        {
          status: authorize ? 'CONFIRMED' : 'REJECTED',
          note: dto.note,
          fundId: dto.fundId,
          confirmedMemberId: dto.confirmedMemberId,
        },
        actor,
      );
      return { success: true, source, id, verificationStatus: nextVerification, data: res.data };
    }

    if (source === 'registration') {
      const reg = await this.prisma.registration.findUnique({ where: { id } });
      if (!reg) throw new NotFoundException('Registration not found');
      const updated = await this.prisma.registration.update({
        where: { id },
        data: {
          status: authorize ? 'APPROVED' : 'REJECTED',
          approvedAt: authorize ? new Date() : null,
          verificationStatus: nextVerification,
          verificationNote: dto.note ?? null,
          verifiedAt: new Date(),
          verifiedByEmail: actor?.email ?? null,
          adminNote: dto.note ?? reg.adminNote,
        },
      });
      await this.auditService.log(actor, {
        action: authorize ? 'PAYMENT_AUTHORIZED' : 'PAYMENT_REJECTED',
        targetType: 'Registration',
        targetId: id,
        summary: `${authorize ? 'Authorized' : 'Rejected'} registration payment (${reg.bkashTrxId || reg.checkInCode || id}) for ${reg.name}`,
      });
      return { success: true, source, id, verificationStatus: nextVerification, data: updated };
    }

    if (source === 'member') {
      const verifiedAt = new Date();
      const paymentRow = await this.prisma.memberPayment.findUnique({
        where: { id },
        include: { member: true },
      });

      const member =
        paymentRow?.member ??
        (await this.prisma.member.findUnique({ where: { id } }));
      if (!member) throw new NotFoundException('Member not found');

      const billingCycle = member.billingCycle || computeMemberBillingCycle(member.category);
      const windowInfo = authorize
        ? computeMemberValidityWindow(member.validUntil, billingCycle, verifiedAt)
        : null;

      const updatedMember = await this.prisma.$transaction(async (tx) => {
        if (paymentRow) {
          await tx.memberPayment.update({
            where: { id: paymentRow.id },
            data: {
              verificationStatus: nextVerification,
              verificationNote: dto.note ?? null,
              verifiedAt,
              verifiedByEmail: actor?.email ?? null,
              ...(windowInfo
                ? {
                    periodLabel: windowInfo.periodLabel,
                    periodStart: windowInfo.periodStart,
                    periodEnd: windowInfo.periodEnd,
                  }
                : {}),
            },
          });
        } else {
          const latestPending = await tx.memberPayment.findFirst({
            where: { memberDbId: member.id, verificationStatus: 'PENDING_VERIFICATION' },
            orderBy: { createdAt: 'desc' },
          });
          if (latestPending) {
            await tx.memberPayment.update({
              where: { id: latestPending.id },
              data: {
                verificationStatus: nextVerification,
                verificationNote: dto.note ?? null,
                verifiedAt,
                verifiedByEmail: actor?.email ?? null,
                ...(windowInfo
                  ? {
                      periodLabel: windowInfo.periodLabel,
                      periodStart: windowInfo.periodStart,
                      periodEnd: windowInfo.periodEnd,
                    }
                  : {}),
              },
            });
          } else {
            await tx.memberPayment.create({
              data: {
                memberDbId: member.id,
                memberId: member.memberId,
                type: member.lastPaidAt ? 'RENEWAL' : 'INITIAL',
                periodLabel: windowInfo?.periodLabel || 'Initial Fee',
                amount: Number(member.fee || 0),
                paymentCategory: member.paymentCategory,
                paymentChannel: member.paymentChannel,
                accountPaidTo: member.accountPaidTo,
                senderAccount: member.senderAccount,
                trxId: member.trxId,
                receipt: member.receipt,
                verificationStatus: nextVerification,
                verificationNote: dto.note ?? null,
                verifiedAt,
                verifiedByEmail: actor?.email ?? null,
                periodStart: windowInfo?.periodStart ?? null,
                periodEnd: windowInfo?.periodEnd ?? null,
              },
            });
          }
        }

        return tx.member.update({
          where: { id: member.id },
          data: {
            billingCycle,
            verificationStatus: nextVerification,
            verificationNote: dto.note ?? null,
            verifiedAt,
            verifiedByEmail: actor?.email ?? null,
            ...(windowInfo
              ? {
                  lastPaidAt: verifiedAt,
                  validUntil: windowInfo.validUntil,
                }
              : {}),
          },
        });
      });

      await this.auditService.log(actor, {
        action: authorize ? 'PAYMENT_AUTHORIZED' : 'PAYMENT_REJECTED',
        targetType: 'Member',
        targetId: member.memberId,
        summary: `${authorize ? 'Authorized' : 'Rejected'} membership payment (${paymentRow?.trxId || member.trxId || member.memberId}) for ${member.fullName}`,
      });
      return { success: true, source, id, verificationStatus: nextVerification, data: updatedMember };
    }

    throw new BadRequestException(`Unsupported payment source: ${source}`);
  }

  async setApplicationStatus(id: string, dto: ApplicationStatusDto, actor?: AdminTokenPayload) {
    try {
      const updated = await this.prisma.application.update({
        where: { id },
        data: { status: dto.status, adminNote: dto.note },
      });
      await this.auditService.log(actor, {
        action: 'APPLICATION_STATUS',
        targetType: 'Application',
        targetId: id,
        summary: `${updated.type} application from ${updated.fullName} marked ${dto.status}`,
      });
      return { success: true, data: updated };
    } catch (err) {
      mapPrismaError(err);
    }
  }

  async setContactStatus(id: string, dto: ContactStatusDto, actor?: AdminTokenPayload) {
    try {
      const updated = await this.prisma.contactMessage.update({
        where: { id },
        data: { status: dto.status, adminNote: dto.note },
      });
      await this.auditService.log(actor, {
        action: 'CONTACT_STATUS',
        targetType: 'ContactMessage',
        targetId: id,
        summary: `Contact message from ${updated.name} marked ${dto.status}`,
      });
      return { success: true, data: updated };
    } catch (err) {
      mapPrismaError(err);
    }
  }

  async removeSubmission(
    model: 'Donation' | 'Application' | 'ContactMessage' | 'Subscriber',
    id: string,
    actor?: AdminTokenPayload,
  ) {
    try {
      if (model === 'Donation') {
        await this.prisma.$transaction(async (tx) => {
          const existing = await tx.donation.findUnique({ where: { id } });
          if (!existing) throw new NotFoundException('Donation not found');
          if (existing.status === 'CONFIRMED' && existing.fundId) {
            await tx.fund.update({
              where: { id: existing.fundId },
              data: { raised: { decrement: existing.amount } },
            });
          }
          await tx.donation.delete({ where: { id } });
        });
      } else {
        await delegate(this.prisma, model).delete({ where: { id } });
      }
      await this.auditService.log(actor, {
        action: 'SUBMISSION_DELETE',
        targetType: model,
        targetId: id,
        summary: `Deleted ${model} (${id})`,
      });
      return { success: true };
    } catch (err) {
      mapPrismaError(err);
    }
  }

  // ---------------------------------------------------------------------------
  // Generic CMS model CRUD
  // ---------------------------------------------------------------------------

  isContentModel(model: ModelName) {
    return CONTENT_MODELS.includes(model);
  }

  isSubmissionModel(model: ModelName) {
    return SUBMISSION_MODELS.includes(model);
  }

  async list(model: ModelName, page = 1, pageSize = 50, search?: string) {
    if (!this.isContentModel(model) && !this.isSubmissionModel(model)) {
      throw new BadRequestException(`Model not manageable: ${model}`);
    }
    if (RESERVED_ADMIN_ROUTES.has(model.toLowerCase())) {
      throw new BadRequestException(`Model not manageable via generic admin: ${model}`);
    }
    const d = delegate(this.prisma, model);
    const take = Math.min(Math.max(pageSize, 1), 100);
    const skip = (Math.max(page, 1) - 1) * take;

    const sFields = SEARCH_FIELDS[model] ?? [];
    const where =
      search?.trim() && sFields.length
        ? {
            OR: sFields.map((f) => ({
              [f]: { contains: search.trim(), mode: 'insensitive' },
            })),
          }
        : undefined;

    const orderBy = ORDERED_MODELS.has(model)
      ? [{ order: 'asc' }, { createdAt: 'desc' }]
      : { createdAt: 'desc' };

    const include = model === 'Donation' ? { fund: { select: { id: true, titleEn: true } } } : undefined;

    const [items, total] = await Promise.all([
      d.findMany({ where, take, skip, orderBy, ...(include ? { include } : {}) }),
      d.count({ where }),
    ]);
    return { items: items as object[], total, page, pageSize: take };
  }

  async detail(model: ModelName, id: string) {
    if (!this.isContentModel(model) && !this.isSubmissionModel(model)) {
      throw new BadRequestException(`Model not manageable: ${model}`);
    }
    const row = await delegate(this.prisma, model).findUnique({ where: { id } });
    if (!row) throw new NotFoundException(`${model} not found`);
    return row as object;
  }

  async create(model: ModelName, data: unknown, actor?: AdminTokenPayload) {
    if (!this.isContentModel(model)) {
      throw new BadRequestException(`Model not manageable: ${model}`);
    }
    const clean = sanitizeCmsPayload(model, data);
    try {
      const row = (await delegate(this.prisma, model).create({ data: clean })) as { id?: string };
      await this.auditService.log(actor, {
        action: 'CONTENT_CREATE',
        targetType: model,
        targetId: row?.id ?? null,
        summary: `Created ${model}${row?.id ? ` (${row.id})` : ''}`,
      });
      return { success: true, data: row as object };
    } catch (err) {
      mapPrismaError(err);
    }
  }

  async update(model: ModelName, id: string, data: unknown, actor?: AdminTokenPayload) {
    if (!this.isContentModel(model)) {
      throw new BadRequestException(`Model not manageable: ${model}`);
    }
    if (!id || id.length < 4) throw new BadRequestException('Invalid id');
    const clean = sanitizeCmsPayload(model, data);
    try {
      const row = await delegate(this.prisma, model).update({
        where: { id },
        data: clean,
      });
      await this.auditService.log(actor, {
        action: 'CONTENT_UPDATE',
        targetType: model,
        targetId: id,
        summary: `Updated ${model} (${id})`,
      });
      return { success: true, data: row as object };
    } catch (err) {
      mapPrismaError(err);
    }
  }

  async remove(model: ModelName, id: string, actor?: AdminTokenPayload) {
    if (!this.isContentModel(model)) {
      throw new BadRequestException(`Model not manageable: ${model}`);
    }
    if (!id || id.length < 4) throw new BadRequestException('Invalid id');
    try {
      await delegate(this.prisma, model).delete({ where: { id } });
    } catch (err) {
      mapPrismaError(err);
    }
    await this.auditService.log(actor, {
      action: 'CONTENT_DELETE',
      targetType: model,
      targetId: id,
      summary: `Deleted ${model} (${id})`,
    });
    return { success: true };
  }
}
