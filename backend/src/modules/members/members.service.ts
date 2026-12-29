import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { ClubApplicationStatus, MemberStatus, Prisma } from '@prisma/client';
import { AuditService } from '../../database/audit.service';
import { PrismaService } from '../../database/prisma.service';
import { memberPhoneVariants } from '../../common/member-contact';
import {
  assertTrxIdNotAlreadyAuthorized,
  computeMemberBillingCycle,
  computeMemberValidityWindow,
  isValidPaymentReceipt,
} from '../../common/payment-accounts';
import type { AdminTokenPayload } from '../admin/admin.guard';
import type {
  AdminMemberCreateDto,
  AdminMemberPaymentDto,
  MemberCreateDto,
  MemberPayFeeDto,
  MembershipDonationQuoteDto,
  MembershipDonationPaymentDto,
  MemberUpdateDto,
  RegistrationCreateDto,
  RegistrationUpdateDto,
  TrusteeAssignmentDto,
} from './members.dto';

export interface Category {
  key: string;
  labelEn: string;
  labelBn?: string;
  fee?: number;
  descEn?: string;
  descBn?: string;
}

const DEFAULT_CATEGORIES: Category[] = [
  {
    key: 'general',
    labelEn: 'General Member',
    labelBn: 'সাধারণ সদস্য',
    fee: 1000,
    descEn: 'Annual membership',
    descBn: 'বাৎসরিক সদস্যপদ',
  },
  {
    key: 'donor',
    labelEn: 'Donor Member',
    labelBn: 'দাতা সদস্য',
    fee: 500000,
    descEn: 'Annual donor membership',
    descBn: 'বাৎসরিক দাতা সদস্যপদ',
  },
  {
    key: 'lifetime',
    labelEn: 'Lifetime Member',
    labelBn: 'আজীবন সদস্য',
    fee: 500000,
    descEn: 'One-time lifetime membership',
    descBn: 'এককালীন আজীবন সদস্যপদ',
  },
  {
    key: 'volunteer',
    labelEn: 'Volunteer',
    labelBn: 'স্বেচ্ছাসেবক',
    fee: 0,
    descEn: 'Annual volunteer form',
    descBn: 'বাৎসরিক স্বেচ্ছাসেবক ফরম',
  },
];

function isValidPhoto(photo?: string | null): boolean {
  if (!photo) return true;
  if (!/^data:image\/(png|jpeg|jpg|webp);base64,/.test(photo)) return false;
  return photo.length <= 3_000_000; // ~2.2MB decoded
}

function isValidReceipt(receipt?: string): boolean {
  if (!receipt) return true;
  if (!/^data:(image\/(png|jpeg|jpg|webp)|application\/pdf);base64,/.test(receipt)) return false;
  return receipt.length <= 6_000_000; // ~4.5MB decoded
}

@Injectable()
export class MembersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  private async getCategories(): Promise<Category[]> {
    const setting = await this.prisma.siteSetting.findUnique({
      where: { key: 'memberCategories' },
    });
    let list = (setting?.value as unknown as Category[] | undefined) ?? [];
    const hasLegacyLifetimeFee = list.some(
      (category) => category.key === 'lifetime' && Number(category.fee) === 100000,
    );
    if (setting && hasLegacyLifetimeFee) {
      list = list.map((category) =>
        category.key === 'lifetime' ? { ...category, fee: 500000 } : category,
      );
      await this.prisma.siteSetting.update({
        where: { key: 'memberCategories' },
        data: { value: list as unknown as Prisma.InputJsonValue },
      });
    }
    const merged = DEFAULT_CATEGORIES.map((d) => {
      const found = list.find((c) => c.key === d.key);
      return found ? { ...d, ...found } : d;
    });
    for (const extra of list) {
      if (!DEFAULT_CATEGORIES.some((d) => d.key === extra.key)) merged.push(extra);
    }
    return merged;
  }

  async getPublicCategories() {
    return this.getCategories();
  }

  private async getTrusteeAssignments(): Promise<
    Array<{
      memberId: string;
      designation: string;
      designationBn?: string;
      company?: string;
      email?: string;
      phone?: string;
      displayOrder: number;
      addedAt: string;
    }>
  > {
    const setting = await this.prisma.siteSetting.findUnique({
      where: { key: 'boardOfTrustees' },
    });
    const raw = setting?.value;
    if (!Array.isArray(raw)) return [];
    return raw
      .filter(
        (item): item is Prisma.JsonObject =>
          Boolean(item && typeof item === 'object' && !Array.isArray(item)),
      )
      .map((item) => ({
        memberId: String(item.memberId || ''),
        designation: String(item.designation || 'Trustee'),
        designationBn: item.designationBn ? String(item.designationBn) : undefined,
        company: item.company ? String(item.company) : undefined,
        email: item.email ? String(item.email) : undefined,
        phone: item.phone ? String(item.phone) : undefined,
        displayOrder: Number.isFinite(Number(item.displayOrder)) ? Number(item.displayOrder) : 0,
        addedAt: item.addedAt ? String(item.addedAt) : new Date(0).toISOString(),
      }))
      .filter((item) => item.memberId.length > 0);
  }

  async getPublicBoardOfTrustees() {
    const assignments = await this.getTrusteeAssignments();
    if (assignments.length === 0) return [];
    const ids = assignments.map((a) => a.memberId);
    const members = await this.prisma.member.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        memberId: true,
        fullName: true,
        email: true,
        mobile: true,
        institution: true,
        fbLink: true,
        photo: true,
        user: {
          select: {
            email: true,
            phone: true,
            photo: true,
            institution: true,
            fbLink: true,
          },
        },
      },
    });
    const memberMap = new Map(members.map((m) => [m.id, m]));
    return assignments
      .map((a) => {
        const m = memberMap.get(a.memberId);
        if (!m) return null;
        return {
          id: m.id,
          memberId: m.memberId,
          fullName: m.fullName,
          designation: a.designation,
          designationBn: a.designationBn || a.designation,
          email: m.user?.email || m.email || null,
          phone: m.user?.phone || m.mobile || null,
          company: a.company || m.institution || m.user?.institution || null,
          photo: m.photo || m.user?.photo || null,
          fbLink: m.fbLink || m.user?.fbLink || null,
          displayOrder: a.displayOrder,
        };
      })
      .filter((row): row is NonNullable<typeof row> => row !== null)
      .sort(
        (a, b) =>
          a.displayOrder - b.displayOrder ||
          a.fullName.localeCompare(b.fullName),
      );
  }

  async adminGetBoardOfTrustees() {
    return this.getTrusteeAssignments();
  }

  async adminSetMemberTrustee(
    memberDbId: string,
    dto: TrusteeAssignmentDto,
    admin: AdminTokenPayload,
  ) {
    const member = await this.prisma.member.findUnique({
      where: { id: memberDbId },
      select: { id: true, fullName: true, memberId: true },
    });
    if (!member) throw new NotFoundException('Member not found');

    const current = await this.getTrusteeAssignments();
    const existingIdx = current.findIndex((t) => t.memberId === memberDbId);
    const nextEntry = {
      memberId: memberDbId,
      designation: dto.designation.trim(),
      ...(dto.designationBn?.trim() ? { designationBn: dto.designationBn.trim() } : {}),
      ...(dto.company?.trim() ? { company: dto.company.trim() } : {}),
      displayOrder:
        dto.displayOrder !== undefined && Number.isFinite(Number(dto.displayOrder))
          ? Math.max(0, Math.trunc(Number(dto.displayOrder)))
          : existingIdx >= 0
            ? current[existingIdx].displayOrder
            : current.length,
      addedAt: existingIdx >= 0 ? current[existingIdx].addedAt : new Date().toISOString(),
    };

    const updated =
      existingIdx >= 0
        ? current.map((t, i) => (i === existingIdx ? nextEntry : t))
        : [...current, nextEntry];

    await this.prisma.siteSetting.upsert({
      where: { key: 'boardOfTrustees' },
      create: {
        key: 'boardOfTrustees',
        value: updated as unknown as Prisma.InputJsonValue,
      },
      update: {
        value: updated as unknown as Prisma.InputJsonValue,
      },
    });

    await this.auditService.log(admin, {
      action: existingIdx >= 0 ? 'UPDATE' : 'CREATE',
      targetType: 'BoardOfTrustee',
      targetId: memberDbId,
      summary: `${existingIdx >= 0 ? 'Updated' : 'Added'} ${member.fullName} (${member.memberId}) as ${nextEntry.designation} on Board of Trustees`,
    });

    return nextEntry;
  }

  async adminRemoveMemberTrustee(
    memberDbId: string,
    admin: AdminTokenPayload,
  ) {
    const current = await this.getTrusteeAssignments();
    const existing = current.find((t) => t.memberId === memberDbId);
    if (!existing) return { removed: false };

    const updated = current.filter((t) => t.memberId !== memberDbId);
    await this.prisma.siteSetting.upsert({
      where: { key: 'boardOfTrustees' },
      create: {
        key: 'boardOfTrustees',
        value: updated as unknown as Prisma.InputJsonValue,
      },
      update: {
        value: updated as unknown as Prisma.InputJsonValue,
      },
    });

    await this.auditService.log(admin, {
      action: 'DELETE',
      targetType: 'BoardOfTrustee',
      targetId: memberDbId,
      summary: `Removed member ${memberDbId} from Board of Trustees`,
    });

    return { removed: true };
  }

  async getPublicDirectory(options: {
    category?: string;
    search?: string;
    page?: number;
    pageSize?: number;
  }) {
    const categories = await this.getCategories();
    const categoryMap = new Map(categories.map((c) => [c.key, c]));

    const search = options.search?.trim();
    const category = options.category?.trim();
    const searchWhere: Prisma.MemberWhereInput = search
      ? {
          OR: [
            { fullName: { contains: search, mode: 'insensitive' } },
            { memberId: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {};

    const baseWhere: Prisma.MemberWhereInput = {
      status: MemberStatus.APPROVED,
      ...searchWhere,
    };

    const where: Prisma.MemberWhereInput = {
      ...baseWhere,
      ...(category && category !== 'all' ? { category } : {}),
    };

    const page = Math.max(1, Math.trunc(options.page ?? 1));
    const pageSize = Math.min(60, Math.max(1, Math.trunc(options.pageSize ?? 24)));

    const [rows, total, groupedCounts] = await Promise.all([
      this.prisma.member.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { memberId: 'asc' }],
        take: pageSize,
        skip: (page - 1) * pageSize,
        select: {
          id: true,
          memberId: true,
          category: true,
          categoryLabelEn: true,
          categoryLabelBn: true,
          fullName: true,
          photo: true,
          gender: true,
          createdAt: true,
          user: {
            select: {
              photo: true,
              gender: true,
            },
          },
        },
      }),
      this.prisma.member.count({ where }),
      this.prisma.member.groupBy({
        by: ['category'],
        where: baseWhere,
        _count: { _all: true },
      }),
    ]);

    const countMap = new Map(
      groupedCounts.map((row) => [row.category, row._count._all]),
    );

    const items = rows.map((m) => {
      const cat = categoryMap.get(m.category);
      const labelEn = m.categoryLabelEn || cat?.labelEn || m.category;
      const labelBn = m.categoryLabelBn || cat?.labelBn || labelEn;
      return {
        id: m.id,
        memberId: m.memberId,
        fullName: m.fullName,
        category: m.category,
        categoryLabelEn: labelEn,
        categoryLabelBn: labelBn,
        photo: m.photo || m.user?.photo || null,
        gender: m.gender || m.user?.gender || null,
        joinedAt: m.createdAt,
      };
    });

    return {
      categories: categories.map((c) => ({
        key: c.key,
        labelEn: c.labelEn,
        labelBn: c.labelBn || c.labelEn,
        count: countMap.get(c.key) ?? 0,
      })),
      items,
      total,
      page,
      pageSize,
    };
  }

  async adminMemberPicker(search?: string) {
    const q = search?.trim();
    const rows = await this.prisma.member.findMany({
      where: q
        ? {
            OR: [
              { fullName: { contains: q, mode: 'insensitive' } },
              { memberId: { contains: q, mode: 'insensitive' } },
              { email: { contains: q, mode: 'insensitive' } },
              { mobile: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {},
      orderBy: [{ fullName: 'asc' }],
      take: 12,
      select: {
        id: true,
        memberId: true,
        fullName: true,
        email: true,
        mobile: true,
        institution: true,
        photo: true,
        presentAddress: true,
        status: true,
        user: {
          select: {
            email: true,
            phone: true,
            photo: true,
            institution: true,
          },
        },
      },
    });
    return rows.map((m) => ({
      id: m.id,
      memberId: m.memberId,
      fullName: m.fullName,
      email: m.user?.email || m.email || null,
      phone: m.user?.phone || m.mobile || null,
      organization: m.institution || m.user?.institution || null,
      photo: m.photo || m.user?.photo || null,
      presentAddress: m.presentAddress || null,
      status: m.status,
    }));
  }

  private async makeMemberId(): Promise<string> {
    for (let attempt = 0; attempt < 5; attempt++) {
      const id = `VBT-${randomBytes(3).toString('hex').toUpperCase()}`;
      const exists = await this.prisma.member.findUnique({ where: { memberId: id } });
      if (!exists) return id;
    }
    throw new BadRequestException('Could not allocate a member reference, please retry');
  }

  private async resolveUserId(dto: MemberCreateDto, authedUserId?: string): Promise<string> {
    if (authedUserId) return authedUserId;
    const normalizedEmail = dto.email?.trim().toLowerCase();
    const phone = dto.mobile?.trim() || null;
    if (!normalizedEmail && !phone) {
      throw new BadRequestException('Enter an email address or mobile number');
    }
    const existing = normalizedEmail
      ? await this.prisma.user.findUnique({ where: { email: normalizedEmail } })
      : await this.prisma.user.findUnique({ where: { phone: phone! } });
    if (existing) {
      if (!(await bcrypt.compare(dto.password, existing.passwordHash))) {
        throw new ConflictException(
          'This email or mobile number already has an account. Use its account password.',
        );
      }
      return existing.id;
    }

    const user = await this.prisma.user.create({
      data: {
        name: dto.fullName,
        email: normalizedEmail || null,
        phone: phone as string,
        role: 'USER',
        passwordHash: await bcrypt.hash(dto.password, 10),
      },
    });
    return user.id;
  }

  async createMember(dto: MemberCreateDto, userId?: string) {
    if (dto.consent !== true) {
      throw new BadRequestException('Consent to the declaration is required');
    }
    if (!isValidPhoto(dto.photo)) {
      throw new BadRequestException('Photo must be a valid PNG/JPEG/WebP data URL under 2MB');
    }
    if (dto.receipt && !isValidReceipt(dto.receipt)) {
      throw new BadRequestException('Payment receipt must be a PNG/JPG/WebP image or PDF under 5MB');
    }
    await assertTrxIdNotAlreadyAuthorized(this.prisma, dto.trxId);
    const categories = await this.getCategories();
    const category = categories.find((c) => c.key === dto.category);
    if (!category) {
      throw new BadRequestException(`Unknown member category: ${dto.category}`);
    }

    const [memberId, linkedUserId] = await Promise.all([
      this.makeMemberId(),
      this.resolveUserId(dto, userId),
    ]);

    const hasPaymentProof = Boolean(dto.trxId?.trim() || dto.receipt);
    const billingCycle = computeMemberBillingCycle(category.key);

    const data: Prisma.MemberUncheckedCreateInput = {
      memberId,
      category: category.key,
      categoryLabelEn: category.labelEn,
      categoryLabelBn: category.labelBn,
      fee: category.key === 'volunteer' ? 0 : category.fee,
      billingCycle,
      fullName: dto.fullName,
      fatherName: dto.fatherName,
      motherName: dto.motherName,
      nidNo: dto.nidNo,
      birthDate: dto.birthDate,
      gender: dto.gender,
      bloodGroup: dto.bloodGroup,
      mobile: (dto.mobile?.trim() || null) as string,
      email: dto.email?.trim() ? dto.email.trim().toLowerCase() : null,
      presentAddress: dto.presentAddress,
      permanentAddress: dto.permanentAddress,
      education: dto.education,
      profession: dto.profession,
      institution: dto.institution,
      emergencyContact: dto.emergencyContact,
      emergencyMobile: dto.emergencyMobile,
      volunteerExperience: dto.volunteerExperience,
      reference: dto.reference,
      fbLink: dto.fbLink,
      photo: dto.photo,
      paymentCategory: dto.paymentCategory?.trim() || null,
      paymentChannel: dto.paymentChannel?.trim() || null,
      accountPaidTo: dto.accountPaidTo?.trim() || null,
      senderAccount: dto.senderAccount?.trim() || null,
      trxId: dto.trxId?.trim() || null,
      receipt: dto.receipt || null,
      verificationStatus: hasPaymentProof ? 'PENDING_VERIFICATION' : 'NOT_REQUIRED',
      consent: dto.consent,
      status: 'PENDING',
      ...(linkedUserId ? { userId: linkedUserId } : {}),
    };

    const member = await this.prisma.member.create({
      data: {
        ...data,
        ...(hasPaymentProof
          ? {
              payments: {
                create: {
                  memberId,
                  type: 'INITIAL',
                  periodLabel: billingCycle === 'LIFETIME' ? 'Lifetime' : 'Initial Fee',
                  amount: category.fee ?? 0,
                  paymentCategory: dto.paymentCategory?.trim() || null,
                  paymentChannel: dto.paymentChannel?.trim() || null,
                  accountPaidTo: dto.accountPaidTo?.trim() || null,
                  senderAccount: dto.senderAccount?.trim() || null,
                  trxId: dto.trxId?.trim() || null,
                  receipt: dto.receipt || null,
                  verificationStatus: 'PENDING_VERIFICATION',
                },
              },
            }
          : {}),
      },
    });
    return {
      success: true,
      id: member.id,
      memberId: member.memberId,
      status: member.status,
      category: member.category,
      message:
        'Application submitted and your member portal account is ready. Our membership committee will review it; track the status with your member reference.',
    };
  }

  private async resolveMembershipDonation(dto: MembershipDonationQuoteDto) {
    const contact = dto.phoneOrEmail.trim();
    const reference = dto.memberId?.trim().toUpperCase() || null;
    const phones = memberPhoneVariants(contact);
    const contactFilter = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)
      ? Prisma.sql`LOWER(BTRIM("email")) = ${contact.toLowerCase()}`
      : phones.length
        ? Prisma.sql`REGEXP_REPLACE(TRANSLATE("mobile", '০১২৩৪৫৬৭৮৯', '0123456789'), '[^0-9]', '', 'g') IN (${Prisma.join(phones)})`
        : null;
    if (!contactFilter) throw new BadRequestException('Enter your registered member email or phone number');
    const matches = await this.prisma.$queryRaw<{
      id: string; memberId: string; fee: Prisma.Decimal; fullName: string;
      email: string | null; mobile: string; category: string;
      categoryLabelEn: string | null; categoryLabelBn: string | null;
    }[]>(Prisma.sql`
      SELECT "id", "memberId", "fee", "fullName", "email", "mobile",
        "category", "categoryLabelEn", "categoryLabelBn" FROM "Member"
      WHERE "status" = 'APPROVED' AND "fee" > 0 AND "category" <> 'volunteer'
        AND ("billingCycle" <> 'LIFETIME' OR "lastPaidAt" IS NULL)
        AND ${contactFilter}
        AND (${reference}::text IS NULL OR UPPER("memberId") = ${reference})
      LIMIT 2
    `);
    if (!matches.length) throw new BadRequestException('No payable approved membership found. Check your registered email or phone and member ID, or choose another donation fund.');
    if (matches.length > 1) throw new ConflictException('More than one membership matches. Enter your member ID to select the correct payment amount.');
    return matches[0];
  }

  private computeDonorPayableAmount(
    annualFee: Prisma.Decimal,
    category: string,
    billingCycle?: 'MONTHLY' | 'ANNUAL',
  ): Prisma.Decimal {
    if (category === 'donor' && billingCycle === 'MONTHLY') {
      return annualFee.div(12).toDecimalPlaces(2);
    }
    return annualFee;
  }

  async quoteMembershipDonation(dto: MembershipDonationQuoteDto) {
    const member = await this.resolveMembershipDonation(dto);
    const allowBillingChoice = member.category === 'donor';
    const billingCycle: 'MONTHLY' | 'ANNUAL' =
      allowBillingChoice && dto.billingCycle === 'MONTHLY' ? 'MONTHLY' : 'ANNUAL';
    const payable = this.computeDonorPayableAmount(member.fee, member.category, billingCycle);
    return {
      amount: payable.toFixed(2),
      currency: 'BDT',
      ...(allowBillingChoice
        ? {
            allowBillingChoice: true,
            billingCycle,
            annualAmount: member.fee.toFixed(2),
            monthlyAmount: member.fee.div(12).toDecimalPlaces(2).toFixed(2),
          }
        : {}),
      member: {
        name: member.fullName, email: member.email, phone: member.mobile,
        membershipType: member.categoryLabelEn || member.category,
        membershipTypeBn: member.categoryLabelBn || member.categoryLabelEn || member.category,
      },
    };
  }

  async submitMembershipDonation(dto: MembershipDonationPaymentDto) {
    const member = await this.resolveMembershipDonation(dto);
    const allowBillingChoice = member.category === 'donor';
    const billingCycle: 'MONTHLY' | 'ANNUAL' | undefined = allowBillingChoice
      ? dto.billingCycle === 'MONTHLY'
        ? 'MONTHLY'
        : 'ANNUAL'
      : undefined;
    const payable = this.computeDonorPayableAmount(member.fee, member.category, billingCycle);
    if (!new Prisma.Decimal(dto.expectedAmount).equals(payable)) {
      throw new ConflictException('The membership amount has changed. Check the amount again before submitting.');
    }
    const payload = {
      ref: member.memberId,
      paymentCategory: dto.paymentCategory,
      paymentChannel: dto.paymentChannel,
      accountPaidTo: dto.accountPaidTo,
      senderAccount: dto.senderAccount,
      trxId: dto.trxId,
      receipt: dto.receipt,
    };
    const result = billingCycle
      ? await this.submitMemberPayment(payload, true, payable, billingCycle)
      : await this.submitMemberPayment(payload, true, payable);
    return { success: result.success, paymentId: result.paymentId,
      verificationStatus: result.verificationStatus, message: result.message };
  }

  async submitMemberPayment(
    dto: MemberPayFeeDto,
    approvedOnly = false,
    expectedFee?: Prisma.Decimal,
    overrideBillingCycle?: 'MONTHLY' | 'ANNUAL',
  ) {
    const ref = dto.ref.trim();
    if (!dto.trxId?.trim() && !dto.receipt) {
      throw new BadRequestException('Please enter the Transaction / Reference ID or upload your payment receipt.');
    }
    if (dto.receipt && !isValidPaymentReceipt(dto.receipt)) {
      throw new BadRequestException('Payment receipt must be a PNG/JPG/WebP image or PDF under 5MB');
    }
    await assertTrxIdNotAlreadyAuthorized(this.prisma, dto.trxId);

    const member = await this.prisma.member.findFirst({
      where: {
        OR: [{ memberId: { equals: ref, mode: 'insensitive' } }, { id: ref }],
        ...(approvedOnly ? { status: 'APPROVED' as const } : {}),
      },
    });
    if (!member) throw new NotFoundException('Member reference not found');

    if (member.category === 'volunteer' || Number(member.fee || 0) <= 0) {
      throw new BadRequestException('Volunteer membership does not require any payment or donation.');
    }
    if (approvedOnly && (Number(member.fee || 0) <= 0 ||
        (member.billingCycle === 'LIFETIME' && member.lastPaidAt))) {
      throw new BadRequestException('No membership payment is due. Choose another donation fund.');
    }
    const expectedBase = this.computeDonorPayableAmount(
      new Prisma.Decimal(member.fee || 0),
      member.category,
      overrideBillingCycle,
    );
    if (expectedFee && !expectedFee.equals(expectedBase)) {
      throw new ConflictException('The membership amount has changed. Check the amount again before submitting.');
    }

    const payType = dto.type || (member.lastPaidAt ? 'RENEWAL' : 'INITIAL');
    const amount = Number(expectedFee ?? member.fee ?? 0);
    const billingCycle = overrideBillingCycle || member.billingCycle || computeMemberBillingCycle(member.category);
    const periodLabel =
      billingCycle === 'LIFETIME'
        ? 'Lifetime'
        : billingCycle === 'MONTHLY'
          ? 'Monthly Fee'
          : payType === 'RENEWAL'
            ? 'Annual Renewal'
            : 'Initial Fee';

    const payment = await this.prisma.$transaction(async (tx) => {
      const created = await tx.memberPayment.create({
        data: {
          memberDbId: member.id,
          memberId: member.memberId,
          type: payType,
          periodLabel,
          amount,
          paymentCategory: dto.paymentCategory?.trim() || null,
          paymentChannel: dto.paymentChannel?.trim() || null,
          accountPaidTo: dto.accountPaidTo?.trim() || null,
          senderAccount: dto.senderAccount?.trim() || null,
          trxId: dto.trxId?.trim() || null,
          receipt: dto.receipt || null,
          verificationStatus: 'PENDING_VERIFICATION',
        },
      });
      await tx.member.update({
        where: { id: member.id },
        data: {
          paymentCategory: dto.paymentCategory?.trim() || null,
          paymentChannel: dto.paymentChannel?.trim() || null,
          accountPaidTo: dto.accountPaidTo?.trim() || null,
          senderAccount: dto.senderAccount?.trim() || null,
          trxId: dto.trxId?.trim() || null,
          receipt: dto.receipt || null,
          verificationStatus: 'PENDING_VERIFICATION',
          verificationNote: null,
          ...(overrideBillingCycle ? { billingCycle: overrideBillingCycle } : {}),
        },
      });
      return created;
    });

    return {
      success: true,
      memberId: member.memberId,
      paymentId: payment.id,
      type: payType,
      verificationStatus: 'PENDING_VERIFICATION',
      message: 'Payment proof submitted and queued for admin verification.',
    };
  }

  async getStatusByRef(ref: string) {
    const clean = ref.trim();
    const member = await this.prisma.member.findFirst({
      where: { OR: [{ memberId: { equals: clean, mode: 'insensitive' } }, { id: clean }] },
      select: {
        memberId: true,
        category: true,
        categoryLabelEn: true,
        categoryLabelBn: true,
        status: true,
        createdAt: true,
      },
    });
    if (!member) throw new NotFoundException('Member reference not found');
    return member;
  }

  async getMyMemberships(userId: string) {
    return this.prisma.member.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        memberId: true,
        fullName: true,
        category: true,
        categoryLabelEn: true,
        categoryLabelBn: true,
        fee: true,
        billingCycle: true,
        status: true,
        clubApplicationStatus: true,
        clubApplicationDetails: true,
        clubAppliedAt: true,
        clubAdminNote: true,
        verificationStatus: true,
        verificationNote: true,
        paymentChannel: true,
        trxId: true,
        lastPaidAt: true,
        validUntil: true,
        bloodGroup: true,
        mobile: true,
        email: true,
        profession: true,
        presentAddress: true,
        photo: true,
        adminNote: true,
        approvedAt: true,
        createdAt: true,
        updatedAt: true,
        payments: {
          orderBy: { createdAt: 'desc' },
          take: 20,
          select: {
            id: true,
            type: true,
            periodLabel: true,
            amount: true,
            paymentCategory: true,
            paymentChannel: true,
            trxId: true,
            verificationStatus: true,
            verificationNote: true,
            verifiedAt: true,
            periodStart: true,
            periodEnd: true,
            createdAt: true,
          },
        },
        donations: {
          where: { status: 'CONFIRMED', verificationStatus: 'AUTHORIZED' },
          orderBy: { createdAt: 'desc' },
          take: 20,
          select: { id: true, txnId: true, amount: true, type: true, paymentChannel: true,
            verifiedAt: true, createdAt: true },
        },
      },
    });
  }

  async submitClubApplication(userId: string, memberId: string, details: string) {
    const member = await this.prisma.member.findFirst({
      where: { memberId, userId },
      select: { id: true, memberId: true, fullName: true, status: true, clubApplicationStatus: true },
    });
    if (!member) throw new NotFoundException('Member profile not found');
    if (member.status !== 'APPROVED') {
      throw new ForbiddenException('Only approved members can apply to join the club');
    }
    if (member.clubApplicationStatus === 'APPROVED') {
      throw new ConflictException('This member is already approved as a club member');
    }
    if (member.clubApplicationStatus === 'PENDING') {
      throw new ConflictException('A club application is already awaiting review');
    }
    const cleanDetails = details.trim();
    if (!cleanDetails || cleanDetails.length > 2000) {
      throw new BadRequestException('Application details must be between 1 and 2000 characters');
    }

    const application = await this.prisma.member.update({
      where: { id: member.id },
      data: {
        clubApplicationStatus: 'PENDING',
        clubApplicationDetails: cleanDetails,
        clubAppliedAt: new Date(),
        clubAdminNote: null,
      },
      select: {
        memberId: true,
        clubApplicationStatus: true,
        clubAppliedAt: true,
      },
    });
    return { success: true, ...application };
  }

  async adminSetClubApplication(
    id: string,
    status: ClubApplicationStatus,
    note?: string,
    actor?: AdminTokenPayload,
  ) {
    const member = await this.prisma.member.findUnique({
      where: { id },
      select: { id: true, memberId: true, fullName: true, clubApplicationStatus: true },
    });
    if (!member) throw new NotFoundException('Member not found');
    if (!member.clubApplicationStatus) {
      throw new BadRequestException('This member has no club application to review');
    }
    const updated = await this.prisma.member.update({
      where: { id },
      data: {
        clubApplicationStatus: status,
        clubAdminNote: note?.trim() || null,
      },
      select: {
        memberId: true,
        clubApplicationStatus: true,
        clubAdminNote: true,
        clubAppliedAt: true,
      },
    });
    await this.auditService.log(actor, {
      action: 'CLUB_APPLICATION_STATUS',
      targetType: 'Member',
      targetId: member.memberId,
      summary: `Set club application for ${member.fullName} (${member.memberId}) to ${status}`,
    });
    return { success: true, ...updated };
  }

  async getMyChatCategories(userId: string) {
    const memberships = await this.prisma.member.findMany({
      where: { userId, status: 'APPROVED' },
      orderBy: [{ categoryLabelEn: 'asc' }, { category: 'asc' }],
      select: {
        category: true,
        categoryLabelEn: true,
        categoryLabelBn: true,
      },
      distinct: ['category'],
    });
    return memberships;
  }

  async getAdminChatCategories() {
    return (await this.getCategories()).map(({ key, labelEn, labelBn }) => ({
      category: key,
      labelEn,
      labelBn: labelBn ?? null,
    }));
  }

  private async assertChatAccess(userId: string, category: string) {
    const cleanCategory = category.trim();
    const categories = await this.getCategories();
    if (!categories.some((item) => item.key === cleanCategory)) {
      throw new NotFoundException('Member category not found');
    }
    const membership = await this.prisma.member.findFirst({
      where: { userId, category: cleanCategory, status: 'APPROVED' },
      select: { id: true },
    });
    if (!membership) throw new ForbiddenException('Approved membership in this category is required');
    return cleanCategory;
  }

  async listMemberChatMessages(userId: string, category: string) {
    const authorizedCategory = await this.assertChatAccess(userId, category);
    const messages = await this.prisma.memberChatMessage.findMany({
      where: { category: authorizedCategory },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        category: true,
        body: true,
        userId: true,
        createdAt: true,
        updatedAt: true,
        user: { select: { name: true } },
      },
    });
    return messages.reverse();
  }

  async createMemberChatMessage(userId: string, category: string, body: string) {
    const authorizedCategory = await this.assertChatAccess(userId, category);
    const cleanBody = body.trim();
    if (!cleanBody || cleanBody.length > 2000) {
      throw new BadRequestException('Message must be between 1 and 2000 characters');
    }
    return this.prisma.memberChatMessage.create({
      data: { category: authorizedCategory, userId, body: cleanBody },
      select: {
        id: true,
        category: true,
        body: true,
        userId: true,
        createdAt: true,
        updatedAt: true,
        user: { select: { name: true } },
      },
    });
  }

  async updateMemberChatMessage(userId: string, id: string, body: string) {
    const message = await this.prisma.memberChatMessage.findUnique({
      where: { id },
      select: { id: true, userId: true, category: true },
    });
    if (!message) throw new NotFoundException('Chat message not found');
    if (message.userId !== userId) throw new ForbiddenException('You can only edit your own messages');
    await this.assertChatAccess(userId, message.category);
    const cleanBody = body.trim();
    if (!cleanBody || cleanBody.length > 2000) {
      throw new BadRequestException('Message must be between 1 and 2000 characters');
    }
    return this.prisma.memberChatMessage.update({
      where: { id },
      data: { body: cleanBody },
      select: {
        id: true,
        category: true,
        body: true,
        userId: true,
        createdAt: true,
        updatedAt: true,
        user: { select: { name: true } },
      },
    });
  }

  async removeMemberChatMessage(userId: string, id: string) {
    const message = await this.prisma.memberChatMessage.findUnique({
      where: { id },
      select: { id: true, userId: true, category: true },
    });
    if (!message) throw new NotFoundException('Chat message not found');
    if (message.userId !== userId) throw new ForbiddenException('You can only delete your own messages');
    await this.assertChatAccess(userId, message.category);
    await this.prisma.memberChatMessage.delete({ where: { id } });
    return { success: true };
  }

  async adminListMemberChatMessages(category?: string) {
    const where: Prisma.MemberChatMessageWhereInput = {};
    if (category?.trim()) {
      const cleanCategory = category.trim();
      if (!(await this.getCategories()).some((item) => item.key === cleanCategory)) {
        throw new NotFoundException('Member category not found');
      }
      where.category = cleanCategory;
    }
    return this.prisma.memberChatMessage.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: {
        id: true,
        category: true,
        body: true,
        userId: true,
        createdAt: true,
        updatedAt: true,
        user: { select: { name: true } },
      },
    });
  }

  async adminRemoveMemberChatMessage(id: string, actor?: AdminTokenPayload) {
    const message = await this.prisma.memberChatMessage.findUnique({
      where: { id },
      select: { id: true, category: true, user: { select: { name: true } } },
    });
    if (!message) throw new NotFoundException('Chat message not found');
    await this.prisma.memberChatMessage.delete({ where: { id } });
    await this.auditService.log(actor, {
      action: 'MEMBER_CHAT_MESSAGE_DELETE',
      targetType: 'MemberChatMessage',
      targetId: id,
      summary: `Deleted a ${message.category} category chat message from ${message.user.name}`,
    });
    return { success: true };
  }

  async adminList(options: {
    status?: string;
    category?: string;
    validity?: string;
    search?: string;
    page?: number;
    pageSize?: number;
  }) {
    const now = new Date();
    const soon = new Date(now);
    soon.setDate(soon.getDate() + 30);

    const validityWhere: Prisma.MemberWhereInput = (() => {
      switch (options.validity) {
        case 'UNPAID':
          return { lastPaidAt: null, verificationStatus: { in: ['NOT_REQUIRED', 'REJECTED'] } };
        case 'PENDING_VERIFY':
          return { verificationStatus: 'PENDING_VERIFICATION' };
        case 'ACTIVE':
          return {
            lastPaidAt: { not: null },
            OR: [{ billingCycle: 'LIFETIME' }, { validUntil: { gt: soon } }],
          };
        case 'EXPIRING':
          return { billingCycle: 'ANNUAL', validUntil: { gt: now, lte: soon } };
        case 'EXPIRED':
          return { billingCycle: 'ANNUAL', validUntil: { lte: now } };
        default:
          return {};
      }
    })();

    const where: Prisma.MemberWhereInput = {
      ...(options.status ? { status: options.status as MemberStatus } : {}),
      ...(options.category ? { category: options.category } : {}),
      ...validityWhere,
      ...(options.search
        ? {
            OR: [
              { fullName: { contains: options.search, mode: 'insensitive' } },
              { email: { contains: options.search, mode: 'insensitive' } },
              { mobile: { contains: options.search } },
              { memberId: { contains: options.search, mode: 'insensitive' } },
              { trxId: { contains: options.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const page = Math.max(1, Math.trunc(options.page ?? 1));
    const pageSize = Math.min(100, Math.max(1, Math.trunc(options.pageSize ?? 50)));
    const [items, total] = await Promise.all([
      this.prisma.member.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: pageSize,
        skip: (page - 1) * pageSize,
        select: {
          id: true,
          memberId: true,
          category: true,
          categoryLabelEn: true,
          categoryLabelBn: true,
          fee: true,
          billingCycle: true,
          fullName: true,
          email: true,
          mobile: true,
          gender: true,
          bloodGroup: true,
          paymentCategory: true,
          paymentChannel: true,
          trxId: true,
          verificationStatus: true,
          verificationNote: true,
          verifiedAt: true,
          lastPaidAt: true,
          validUntil: true,
          status: true,
          createdAt: true,
        },
      }),
      this.prisma.member.count({ where }),
    ]);
    return { items, total, page, pageSize };
  }

  async adminStats() {
    const [total, byStatus, byCategory] = await Promise.all([
      this.prisma.member.count(),
      this.prisma.member.groupBy({ by: ['status'], _count: true }),
      this.prisma.member.groupBy({ by: ['category'], _count: true }),
    ]);
    return {
      total,
      byStatus: Object.fromEntries(byStatus.map((s) => [s.status, s._count])),
      byCategory: Object.fromEntries(byCategory.map((c) => [c.category, c._count])),
    };
  }

  async adminGet(id: string) {
    const member = await this.prisma.member.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, email: true, name: true, photo: true } },
        payments: { orderBy: { createdAt: 'desc' }, take: 30 },
      },
    });
    if (!member) throw new NotFoundException('Member not found');
    return {
      ...member,
      photo: member.photo || member.user?.photo || null,
    };
  }

  async adminCreateMember(dto: AdminMemberCreateDto, actor?: AdminTokenPayload) {
    const categories = await this.getCategories();
    const category = categories.find((c) => c.key === dto.category);
    if (!category) {
      throw new BadRequestException(`Unknown member category: ${dto.category}`);
    }
    const memberId = await this.makeMemberId();
    const status = (dto.status as MemberStatus) || 'APPROVED';
    const billingCycle = computeMemberBillingCycle(category.key);

    // Always create or link a User account for the member
    const phone = dto.mobile.trim();
    const email = dto.email?.trim() ? dto.email.trim().toLowerCase() : null;
    let linkedUser = await this.prisma.user.findFirst({
      where: { phone: { in: memberPhoneVariants(phone) } },
    });
    if (!linkedUser && email) {
      linkedUser = await this.prisma.user.findUnique({ where: { email } });
    }
    let generatedPassword: string | undefined;
    if (!linkedUser) {
      const suppliedPassword = dto.password?.trim();
      const rawPassword = suppliedPassword || randomBytes(6).toString('hex');
      if (!suppliedPassword) generatedPassword = rawPassword;
      linkedUser = await this.prisma.user.create({
        data: {
          name: dto.fullName,
          phone,
          email,
          role: 'USER',
          passwordHash: await bcrypt.hash(rawPassword, 10),
        },
      });
    } else if (dto.password?.trim()) {
      await this.prisma.user.update({
        where: { id: linkedUser.id },
        data: { passwordHash: await bcrypt.hash(dto.password.trim(), 10) },
      });
    }

    const member = await this.prisma.member.create({
      data: {
        memberId,
        category: category.key,
        categoryLabelEn: category.labelEn,
        categoryLabelBn: category.labelBn,
        fee: category.key === 'volunteer' ? 0 : category.fee,
        billingCycle,
        fullName: dto.fullName,
        mobile: phone,
        email,
        presentAddress: dto.presentAddress,
        profession: dto.profession,
        gender: dto.gender,
        bloodGroup: dto.bloodGroup,
        consent: true,
        status,
        adminNote: dto.adminNote,
        approvedAt: status === 'APPROVED' ? new Date() : null,
        approvedById: status === 'APPROVED' ? actor?.sub : null,
        userId: linkedUser.id,
      },
    });
    await this.auditService.log(actor, {
      action: 'MEMBER_CREATE',
      targetType: 'Member',
      targetId: member.memberId,
      summary: `Created member ${member.fullName} (${member.memberId}, ${member.category}) — ${status}`,
    });
    return {
      success: true,
      id: member.id,
      memberId: member.memberId,
      status: member.status,
      ...(generatedPassword ? { initialPassword: generatedPassword } : {}),
    };
  }

  async adminSetStatus(
    id: string,
    status: MemberStatus,
    note?: string,
    actor?: AdminTokenPayload,
  ) {
    const member = await this.prisma.member.findUnique({ where: { id } });
    if (!member) throw new NotFoundException('Member not found');
    const updated = await this.prisma.member.update({
      where: { id },
      data: {
        status,
        adminNote: note,
        approvedAt: status === 'APPROVED' ? new Date() : null,
        approvedById: status === 'APPROVED' ? actor?.sub : null,
      },
    });
    await this.auditService.log(actor, {
      action: 'MEMBER_STATUS',
      targetType: 'Member',
      targetId: updated.memberId,
      summary: `Set member ${updated.fullName} (${updated.memberId}) status to ${status}${note ? ` — "${note}"` : ''}`,
    });
    return {
      success: true,
      memberId: updated.memberId,
      status: updated.status,
      adminNote: updated.adminNote,
      approvedAt: updated.approvedAt,
    };
  }

  async adminUpdate(id: string, dto: MemberUpdateDto, actor?: AdminTokenPayload) {
    const member = await this.prisma.member.findUnique({ where: { id } });
    if (!member) throw new NotFoundException('Member not found');
    if (dto.photo !== undefined && !isValidPhoto(dto.photo)) {
      throw new BadRequestException('Photo must be a valid PNG/JPEG/WebP data URL under 2MB');
    }

    let categoryFields: Prisma.MemberUncheckedUpdateInput = {};
    if (dto.category && dto.category !== member.category) {
      const categories = await this.getCategories();
      const cat = categories.find((c) => c.key === dto.category);
      if (cat) {
        categoryFields = {
          category: cat.key,
          categoryLabelEn: cat.labelEn,
          categoryLabelBn: cat.labelBn,
          fee: dto.fee !== undefined ? dto.fee : cat.fee,
          billingCycle: dto.billingCycle || computeMemberBillingCycle(cat.key),
        };
      } else {
        throw new BadRequestException('Unknown membership category');
      }
    }

    let validUntilValue: Date | null | undefined = undefined;
    if (dto.validUntil !== undefined) {
      if (dto.validUntil === null || dto.validUntil === '') {
        validUntilValue = null;
      } else {
        const parsed = new Date(dto.validUntil);
        if (Number.isNaN(parsed.getTime())) {
          throw new BadRequestException('validUntil must be a valid date');
        }
        validUntilValue = parsed;
      }
    }

    const nextStatus = dto.status as MemberStatus | undefined;

    const normalizedPhoto =
      dto.photo === undefined ? undefined : dto.photo || null;

    const updated = await this.prisma.member.update({
      where: { id },
      data: {
        ...categoryFields,
        ...(dto.fee !== undefined && !categoryFields.fee ? { fee: dto.fee } : {}),
        ...(dto.billingCycle && !categoryFields.billingCycle ? { billingCycle: dto.billingCycle } : {}),
        ...(validUntilValue !== undefined ? { validUntil: validUntilValue } : {}),
        ...(dto.verificationStatus ? { verificationStatus: dto.verificationStatus } : {}),
        ...(nextStatus
          ? {
              status: nextStatus,
              approvedAt: nextStatus === 'APPROVED' ? member.approvedAt ?? new Date() : null,
              approvedById: nextStatus === 'APPROVED' ? member.approvedById ?? actor?.sub : null,
            }
          : {}),
        fullName: dto.fullName,
        fatherName: dto.fatherName,
        motherName: dto.motherName,
        nidNo: dto.nidNo,
        birthDate: dto.birthDate,
        gender: dto.gender,
        bloodGroup: dto.bloodGroup,
        mobile: dto.mobile,
        email: dto.email?.toLowerCase(),
        presentAddress: dto.presentAddress,
        permanentAddress: dto.permanentAddress,
        education: dto.education,
        profession: dto.profession,
        institution: dto.institution,
        emergencyContact: dto.emergencyContact,
        emergencyMobile: dto.emergencyMobile,
        volunteerExperience: dto.volunteerExperience,
        reference: dto.reference,
        fbLink: dto.fbLink,
        adminNote: dto.adminNote,
        photo: normalizedPhoto,
      },
    });

    // Keep linked User profile paired with admin edits (photo + shared profile fields + optional password reset)
    const nextPassword = dto.password?.trim();
    let targetUserId = member.userId;
    if (!targetUserId && nextPassword) {
      const phone = (dto.mobile ?? member.mobile ?? '').trim();
      const email = (dto.email ?? member.email ?? '').trim().toLowerCase() || null;
      let existingUser = phone
        ? await this.prisma.user.findFirst({ where: { phone: { in: memberPhoneVariants(phone) } } })
        : null;
      if (!existingUser && email) {
        existingUser = await this.prisma.user.findUnique({ where: { email } });
      }
      if (!existingUser) {
        existingUser = await this.prisma.user.create({
          data: {
            name: updated.fullName,
            phone: phone || null,
            email,
            role: 'USER',
            passwordHash: await bcrypt.hash(nextPassword, 10),
          },
        });
      }
      targetUserId = existingUser.id;
      await this.prisma.member.update({
        where: { id },
        data: { userId: targetUserId },
      });
    }

    if (targetUserId) {
      const userSyncData: Prisma.UserUpdateInput = {
        ...(dto.fullName !== undefined ? { name: dto.fullName } : {}),
        ...(dto.email !== undefined && dto.email.trim() ? { email: dto.email.trim().toLowerCase() } : {}),
        ...(dto.mobile !== undefined && dto.mobile.trim() ? { phone: dto.mobile.trim() } : {}),
        ...(dto.fatherName !== undefined ? { fatherName: dto.fatherName || null } : {}),
        ...(dto.motherName !== undefined ? { motherName: dto.motherName || null } : {}),
        ...(dto.nidNo !== undefined ? { nidNo: dto.nidNo || null } : {}),
        ...(dto.birthDate !== undefined ? { birthDate: dto.birthDate || null } : {}),
        ...(dto.gender !== undefined ? { gender: dto.gender || null } : {}),
        ...(dto.bloodGroup !== undefined ? { bloodGroup: dto.bloodGroup || null } : {}),
        ...(dto.presentAddress !== undefined ? { presentAddress: dto.presentAddress || null } : {}),
        ...(dto.permanentAddress !== undefined ? { permanentAddress: dto.permanentAddress || null } : {}),
        ...(dto.education !== undefined ? { education: dto.education || null } : {}),
        ...(dto.profession !== undefined ? { profession: dto.profession || null } : {}),
        ...(dto.institution !== undefined ? { institution: dto.institution || null } : {}),
        ...(dto.emergencyContact !== undefined ? { emergencyContact: dto.emergencyContact || null } : {}),
        ...(dto.emergencyMobile !== undefined ? { emergencyMobile: dto.emergencyMobile || null } : {}),
        ...(dto.volunteerExperience !== undefined ? { volunteerExperience: dto.volunteerExperience || null } : {}),
        ...(dto.reference !== undefined ? { reference: dto.reference || null } : {}),
        ...(dto.fbLink !== undefined ? { fbLink: dto.fbLink || null } : {}),
        ...(normalizedPhoto !== undefined ? { photo: normalizedPhoto } : {}),
        ...(nextPassword ? { passwordHash: await bcrypt.hash(nextPassword, 10) } : {}),
      };
      if (Object.keys(userSyncData).length > 0) {
        await this.prisma.user.update({
          where: { id: targetUserId },
          data: userSyncData,
        });
      }
    }

    await this.auditService.log(actor, {
      action: 'MEMBER_UPDATE',
      targetType: 'Member',
      targetId: updated.memberId,
      summary: `Updated member ${updated.fullName} (${updated.memberId})`,
    });
    return { success: true, id: updated.id, memberId: updated.memberId };
  }

  async adminRecordPayment(id: string, dto: AdminMemberPaymentDto, actor?: AdminTokenPayload) {
    const member = await this.prisma.member.findUnique({ where: { id } });
    if (!member) throw new NotFoundException('Member not found');
    if (dto.receipt && !isValidPaymentReceipt(dto.receipt)) {
      throw new BadRequestException('Payment receipt must be a PNG/JPG/WebP image or PDF under 5MB');
    }
    await assertTrxIdNotAlreadyAuthorized(this.prisma, dto.trxId);

    const autoAuthorize = dto.autoAuthorize !== false;
    const paidAt = new Date();
    const billingCycle = member.billingCycle || computeMemberBillingCycle(member.category);
    const windowInfo = autoAuthorize
      ? computeMemberValidityWindow(member.validUntil, billingCycle, paidAt)
      : null;

    const payType = dto.type || (member.lastPaidAt ? 'RENEWAL' : 'INITIAL');
    const amount = dto.amount !== undefined ? dto.amount : Number(member.fee || 0);
    const nextVerification = autoAuthorize ? 'AUTHORIZED' : 'PENDING_VERIFICATION';
    const paymentCategory = dto.paymentCategory?.trim() || 'CASH';
    const paymentChannel = dto.paymentChannel?.trim() || 'Cash / Office Receipt';

    const payment = await this.prisma.$transaction(async (tx) => {
      const created = await tx.memberPayment.create({
        data: {
          memberDbId: member.id,
          memberId: member.memberId,
          type: payType,
          periodLabel: windowInfo?.periodLabel || (payType === 'RENEWAL' ? 'Annual Renewal' : 'Initial Fee'),
          amount,
          paymentCategory,
          paymentChannel,
          accountPaidTo: dto.accountPaidTo?.trim() || null,
          senderAccount: dto.senderAccount?.trim() || null,
          trxId: dto.trxId?.trim() || `OFF-${Date.now().toString(36).toUpperCase()}`,
          receipt: dto.receipt || null,
          verificationStatus: nextVerification,
          verificationNote: dto.note?.trim() || null,
          verifiedAt: autoAuthorize ? paidAt : null,
          verifiedByEmail: autoAuthorize ? actor?.email ?? null : null,
          periodStart: windowInfo?.periodStart ?? null,
          periodEnd: windowInfo?.periodEnd ?? null,
        },
      });
      await tx.member.update({
        where: { id: member.id },
        data: {
          billingCycle,
          paymentCategory,
          paymentChannel,
          accountPaidTo: created.accountPaidTo,
          senderAccount: created.senderAccount,
          trxId: created.trxId,
          receipt: created.receipt,
          verificationStatus: nextVerification,
          verificationNote: created.verificationNote,
          ...(autoAuthorize
            ? {
                verifiedAt: paidAt,
                verifiedByEmail: actor?.email ?? null,
                lastPaidAt: paidAt,
                validUntil: windowInfo?.validUntil ?? null,
              }
            : {}),
        },
      });
      return created;
    });

    await this.auditService.log(actor, {
      action: autoAuthorize ? 'PAYMENT_AUTHORIZED' : 'MEMBER_PAYMENT_RECORDED',
      targetType: 'Member',
      targetId: member.memberId,
      summary: `Recorded ${payType.toLowerCase()} fee ৳${amount} (${paymentChannel}) for ${member.fullName} (${member.memberId}) — ${nextVerification}`,
    });

    return {
      success: true,
      payment,
      lastPaidAt: autoAuthorize ? paidAt : member.lastPaidAt,
      validUntil: autoAuthorize ? windowInfo?.validUntil ?? null : member.validUntil,
    };
  }

  async adminRemove(id: string, actor?: AdminTokenPayload) {
    const member = await this.prisma.member.findUnique({ where: { id } });
    if (!member) throw new NotFoundException('Member not found');
    await this.prisma.member.delete({ where: { id } });
    await this.auditService.log(actor, {
      action: 'MEMBER_DELETE',
      targetType: 'Member',
      targetId: member.memberId,
      summary: `Deleted member ${member.fullName} (${member.memberId})`,
    });
    return { success: true };
  }

  async createRegistration(dto: RegistrationCreateDto) {
    if (dto.consent !== undefined && dto.consent !== true) {
      throw new BadRequestException('Consent to the declaration is required');
    }
    const slug = dto.slug?.trim() || 'saint-martin-trip-2026';
    const tag = dto.tag?.trim() || (slug === 'saint-martin-trip-2026' ? 'saintmartin' : slug);

    const activity = await this.prisma.activity.findFirst({
      where: dto.activityId ? { id: dto.activityId } : { slug },
    });

    if (activity && !activity.registrationEnabled) {
      throw new BadRequestException('Registration is currently closed for this event');
    }
    if (activity?.registrationDeadline && new Date() > activity.registrationDeadline) {
      throw new BadRequestException('The registration deadline for this event has passed');
    }

    const tiers = Array.isArray(activity?.ticketTiers)
      ? (activity.ticketTiers as Array<{
          id: string;
          nameEn: string;
          price?: number;
          capacity?: number | null;
        }>)
      : [];
    const selectedTier = dto.tierId ? tiers.find((t) => t.id === dto.tierId) : undefined;
    if (dto.tierId && tiers.length > 0 && !selectedTier) {
      throw new BadRequestException('Selected ticket tier was not found');
    }

    let isWaitlisted = false;
    let initialStatus = 'NEW';

    if (activity) {
      const existingActive = await this.prisma.registration.findMany({
        where: {
          OR: [{ activityId: activity.id }, { slug: activity.slug }],
          status: { in: ['NEW', 'APPROVED'] },
          isWaitlisted: false,
        },
        select: { tierId: true },
      });
      const globalFull = Boolean(activity.capacity && existingActive.length >= activity.capacity);
      const tierCount = selectedTier
        ? existingActive.filter((r) => r.tierId === selectedTier.id).length
        : 0;
      const tierFull = Boolean(selectedTier?.capacity && tierCount >= selectedTier.capacity);

      if (globalFull || tierFull) {
        if (activity.waitlistEnabled) {
          isWaitlisted = true;
          initialStatus = 'WAITLISTED';
        } else {
          throw new BadRequestException(
            tierFull ? `The "${selectedTier?.nameEn}" tier is sold out` : 'Event registration capacity is full',
          );
        }
      }
    }

    const formSchema = (activity?.formSchema ?? null) as {
      fields?: Array<{
        id: string;
        type: string;
        labelEn: string;
        required?: boolean;
        tierIds?: string[];
        condition?: { fieldId: string; operator?: string; value: string };
      }>;
    } | null;

    const answers = dto.answers && typeof dto.answers === 'object' ? dto.answers : {};
    if (formSchema?.fields && Array.isArray(formSchema.fields)) {
      for (const field of formSchema.fields) {
        if (field.tierIds && field.tierIds.length > 0 && selectedTier && !field.tierIds.includes(selectedTier.id)) {
          continue;
        }
        if (field.condition?.fieldId) {
          const depVal = String(answers[field.condition.fieldId] ?? '');
          const op = field.condition.operator || 'equals';
          const matches = op === 'not_equals' ? depVal !== field.condition.value : depVal === field.condition.value;
          if (!matches) continue;
        }
        if (field.required) {
          const val = answers[field.id];
          const empty =
            val === undefined ||
            val === null ||
            (typeof val === 'string' && !val.trim()) ||
            (typeof val === 'boolean' && val !== true) ||
            (Array.isArray(val) && val.length === 0);
          if (empty) {
            throw new BadRequestException(`Please complete required field: ${field.labelEn}`);
          }
        }
      }
    }

    const ticketAmount = selectedTier
      ? Number(selectedTier.price || 0)
      : Number(dto.ticketAmount || 0);
    const donationAmount = Math.max(0, Number(dto.donationAmount || 0));
    const baseAmount = ticketAmount + donationAmount;
    const feeCovered = Boolean(dto.feeCovered && activity?.feeCoverageEnabled && baseAmount > 0);
    const feeRate = Number(activity?.feePercent || 1.85);
    const feeExtra = feeCovered ? Math.round(baseAmount * (feeRate / 100) * 100) / 100 : 0;
    const totalAmount = Math.round((baseAmount + feeExtra) * 100) / 100;

    const paymentType =
      selectedTier?.id || dto.paymentType?.trim() || (totalAmount > 0 ? 'bkash' : 'free');
    const requiresPayment = !isWaitlisted && (activity ? totalAmount > 0 : paymentType !== 'free');

    if (requiresPayment && (!dto.bkashTrxId?.trim() || !dto.receipt)) {
      throw new BadRequestException('Payment Transaction ID / Reference and receipt screenshot are required');
    }
    if (dto.receipt && !isValidReceipt(dto.receipt)) {
      throw new BadRequestException('Receipt must be a PNG/JPG/WebP image or PDF under 5MB');
    }
    if (dto.bkashTrxId?.trim()) {
      await assertTrxIdNotAlreadyAuthorized(this.prisma, dto.bkashTrxId);
    }

    const checkInCode = `VBT-${randomBytes(4).toString('hex').toUpperCase()}`;

    try {
      const registration = await this.prisma.registration.create({
        data: {
          name: dto.name.trim(),
          mobile: dto.mobile.trim(),
          email: dto.email?.trim().toLowerCase() || null,
          emergency: dto.emergency?.trim(),
          organization: dto.organization?.trim(),
          bloodGroup: dto.bloodGroup,
          address: dto.address?.trim(),
          reference: dto.reference?.trim(),
          fbProfile: dto.fbProfile?.trim(),
          photo: dto.photo || null,
          paymentType,
          tierId: selectedTier?.id || dto.tierId || null,
          tierName: selectedTier?.nameEn || dto.tierName || null,
          ticketAmount: activity || dto.ticketAmount !== undefined ? ticketAmount : null,
          donationAmount: donationAmount > 0 ? donationAmount : null,
          feeCovered,
          totalAmount: totalAmount > 0 ? totalAmount : null,
          paymentCategory: dto.paymentCategory?.trim() || (requiresPayment ? 'MOBILE_BANKING' : null),
          paymentChannel: dto.paymentChannel?.trim() || (requiresPayment ? 'bKash' : null),
          accountPaidTo: dto.accountPaidTo?.trim() || null,
          senderAccount: dto.senderAccount?.trim() || null,
          bkashTrxId: dto.bkashTrxId?.trim() || null,
          receipt: dto.receipt || null,
          verificationStatus:
            requiresPayment || dto.bkashTrxId?.trim() || dto.receipt
              ? 'PENDING_VERIFICATION'
              : 'NOT_REQUIRED',
          answers: Object.keys(answers).length > 0 ? (answers as Prisma.InputJsonValue) : Prisma.JsonNull,
          tributeName: dto.tributeName?.trim() || null,
          newsletterOptIn: Boolean(dto.newsletterOptIn),
          isWaitlisted,
          checkInCode,
          consent: dto.consent ?? true,
          status: initialStatus,
          activityId: activity?.id || dto.activityId || null,
          slug,
          tag,
        },
      });
      return {
        success: true,
        id: registration.id,
        tag: registration.tag,
        checkInCode: registration.checkInCode,
        isWaitlisted: registration.isWaitlisted,
        totalAmount: registration.totalAmount ? Number(registration.totalAmount) : 0,
        message: isWaitlisted
          ? 'Event capacity is full — you have been placed on the priority waitlist.'
          : requiresPayment
            ? 'Registration recorded. Our team will verify your payment and confirm your pass shortly.'
            : 'Registration confirmed! Save your Check-In Pass code for event entry.',
      };
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        const target = (e.meta?.target as string[] | undefined) ?? [];
        throw new BadRequestException(
          target.includes('email')
            ? 'This email address is already registered for this event.'
            : 'This mobile number is already registered for this event.',
        );
      }
      throw e;
    }
  }

  async adminListRegistrations(options: {
    tag?: string;
    search?: string;
    page?: number;
    pageSize?: number;
  }) {
    const where: Prisma.RegistrationWhereInput = {
      ...(options.tag ? { tag: options.tag } : {}),
      ...(options.search
        ? {
            OR: [
              { name: { contains: options.search, mode: 'insensitive' } },
              { mobile: { contains: options.search } },
              { organization: { contains: options.search, mode: 'insensitive' } },
              { tag: { contains: options.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const page = options.page ?? 1;
    const pageSize = options.pageSize ?? 50;
    const [items, total] = await Promise.all([
      this.prisma.registration.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: pageSize,
        skip: (page - 1) * pageSize,
        select: {
          id: true,
          slug: true,
          tag: true,
          activityId: true,
          name: true,
          mobile: true,
          email: true,
          emergency: true,
          organization: true,
          bloodGroup: true,
          address: true,
          reference: true,
          fbProfile: true,
          photo: true,
          paymentType: true,
          tierId: true,
          tierName: true,
          ticketAmount: true,
          donationAmount: true,
          feeCovered: true,
          totalAmount: true,
          paymentCategory: true,
          paymentChannel: true,
          accountPaidTo: true,
          senderAccount: true,
          bkashTrxId: true,
          receipt: true,
          verificationStatus: true,
          verificationNote: true,
          verifiedAt: true,
          verifiedByEmail: true,
          answers: true,
          tributeName: true,
          newsletterOptIn: true,
          isWaitlisted: true,
          checkInCode: true,
          checkedInAt: true,
          adminNote: true,
          approvedAt: true,
          status: true,
          createdAt: true,
        },
      }),
      this.prisma.registration.count({ where }),
    ]);
    return { items, total, page, pageSize };
  }

  async adminGetRegistration(id: string) {
    const registration = await this.prisma.registration.findUnique({ where: { id } });
    if (!registration) throw new NotFoundException('Registration not found');
    return registration;
  }

  async adminUpdateRegistration(
    id: string,
    dto: RegistrationUpdateDto,
    actor?: AdminTokenPayload,
  ) {
    const existing = await this.prisma.registration.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Registration not found');
    const updated = await this.prisma.registration.update({
      where: { id },
      data: {
        name: dto.name,
        mobile: dto.mobile,
        email: dto.email?.toLowerCase(),
        emergency: dto.emergency,
        organization: dto.organization,
        address: dto.address,
        bkashTrxId: dto.bkashTrxId,
        adminNote: dto.adminNote,
      },
    });
    await this.auditService.log(actor, {
      action: 'REGISTRATION_UPDATE',
      targetType: 'Registration',
      targetId: id,
      summary: `Updated registration for ${updated.name} (${updated.mobile})`,
    });
    return { success: true, id: updated.id };
  }

  async adminSetRegistrationStatus(
    id: string,
    status: string,
    note?: string,
    actor?: AdminTokenPayload,
  ) {
    const registration = await this.prisma.registration.findUnique({ where: { id } });
    if (!registration) throw new NotFoundException('Registration not found');
    const verificationStatus =
      status === 'APPROVED'
        ? 'AUTHORIZED'
        : status === 'REJECTED'
          ? 'REJECTED'
          : registration.verificationStatus;
    const updated = await this.prisma.registration.update({
      where: { id },
      data: {
        status,
        adminNote: note,
        approvedAt: status === 'APPROVED' ? new Date() : null,
        verificationStatus,
        verificationNote: note ?? registration.verificationNote,
        verifiedAt: status === 'APPROVED' || status === 'REJECTED' ? new Date() : null,
        verifiedByEmail: actor?.email ?? null,
      },
    });
    await this.auditService.log(actor, {
      action: 'REGISTRATION_STATUS',
      targetType: 'Registration',
      targetId: updated.id,
      summary: `Set registration for ${updated.name} (${updated.mobile}) to ${status}${note ? ` — "${note}"` : ''}`,
    });
    return {
      success: true,
      id: updated.id,
      status: updated.status,
      adminNote: updated.adminNote,
      approvedAt: updated.approvedAt,
    };
  }

  async adminRegistrationStats() {
    const [total, byTag, byStatus] = await Promise.all([
      this.prisma.registration.count(),
      this.prisma.registration.groupBy({ by: ['tag'], _count: true }),
      this.prisma.registration.groupBy({ by: ['status'], _count: true }),
    ]);
    return {
      total,
      byTag: Object.fromEntries(byTag.map((t) => [t.tag, t._count])),
      byStatus: Object.fromEntries(byStatus.map((s) => [s.status, s._count])),
    };
  }

  async adminCheckInRegistration(id: string, checkedIn: boolean, actor?: AdminTokenPayload) {
    const registration = await this.prisma.registration.findUnique({ where: { id } });
    if (!registration) throw new NotFoundException('Registration not found');
    const updated = await this.prisma.registration.update({
      where: { id },
      data: {
        checkedInAt: checkedIn ? new Date() : null,
      },
    });
    await this.auditService.log(actor, {
      action: 'REGISTRATION_CHECKIN',
      targetType: 'Registration',
      targetId: updated.id,
      summary: `${checkedIn ? 'Checked in' : 'Cleared check-in for'} ${updated.name} (${updated.checkInCode || updated.id.slice(0, 8)})`,
    });
    return { success: true, id: updated.id, checkedInAt: updated.checkedInAt };
  }

  async adminCheckInByCode(code: string, actor?: AdminTokenPayload) {
    const clean = code.trim().toUpperCase();
    if (!clean) throw new BadRequestException('Check-in code is required');
    const registration = await this.prisma.registration.findFirst({
      where: { OR: [{ checkInCode: clean }, { id: clean }] },
    });
    if (!registration) throw new NotFoundException(`No registration found matching code "${clean}"`);
    if (registration.status === 'REJECTED') {
      throw new BadRequestException('This registration was declined and cannot check in');
    }
    const updated = await this.prisma.registration.update({
      where: { id: registration.id },
      data: { checkedInAt: registration.checkedInAt || new Date() },
    });
    await this.auditService.log(actor, {
      action: 'REGISTRATION_CHECKIN',
      targetType: 'Registration',
      targetId: updated.id,
      summary: `Checked in ${updated.name} via pass code ${clean}`,
    });
    return {
      success: true,
      alreadyCheckedIn: Boolean(registration.checkedInAt),
      registration: updated,
    };
  }

  async adminRemoveRegistration(id: string, actor?: AdminTokenPayload) {
    const registration = await this.prisma.registration.findUnique({ where: { id } });
    if (!registration) throw new NotFoundException('Registration not found');
    await this.prisma.registration.delete({ where: { id } });
    await this.auditService.log(actor, {
      action: 'REGISTRATION_DELETE',
      targetType: 'Registration',
      targetId: id,
      summary: `Deleted registration for ${registration.name} (${registration.mobile})`,
    });
    return { success: true };
  }

  async adminBackfillMemberUsers(actor?: AdminTokenPayload) {
    const unlinked = await this.prisma.member.findMany({
      where: { userId: null },
      select: { id: true, memberId: true, fullName: true, mobile: true, email: true },
    });
    let linked = 0;
    let created = 0;
    for (const member of unlinked) {
      const phone = member.mobile?.trim() || null;
      const email = member.email?.trim().toLowerCase() || null;
      let user = phone
        ? await this.prisma.user.findUnique({ where: { phone } })
        : null;
      if (!user && email) {
        user = await this.prisma.user.findUnique({ where: { email } });
      }
      if (!user) {
        if (!phone && !email) continue;
        const tempPassword = randomBytes(8).toString('hex');
        user = await this.prisma.user.create({
          data: {
            name: member.fullName,
            phone: phone ?? undefined,
            email: email ?? undefined,
            role: 'USER',
            passwordHash: await bcrypt.hash(tempPassword, 10),
          } as Parameters<typeof this.prisma.user.create>[0]['data'],
        });
        created++;
      } else {
        linked++;
      }
      await this.prisma.member.update({
        where: { id: member.id },
        data: { userId: user.id },
      });
    }
    await this.auditService.log(actor, {
      action: 'MEMBER_BACKFILL_USERS',
      targetType: 'Member',
      targetId: 'bulk',
      summary: `Backfilled user accounts: ${linked} linked to existing users, ${created} new user accounts created`,
    });
    return { success: true, total: unlinked.length, linked, created };
  }
}
