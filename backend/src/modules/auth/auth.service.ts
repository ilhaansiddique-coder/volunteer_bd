import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { createTransport } from 'nodemailer';
import { ConfigService } from '../../config/config.service';
import { memberPhoneVariants } from '../../common/member-contact';
import { AuditService } from '../../database/audit.service';
import { PrismaService } from '../../database/prisma.service';
import type { AdminTokenPayload } from '../admin/admin.guard';
import type { UpdateProfileDto } from './auth.dto';
import type { UserTokenPayload } from './user.guard';

function isValidProfilePhoto(val?: string | null): boolean {
  if (!val) return true;
  if (val.startsWith('data:')) {
    if (!/^data:image\/(png|jpeg|jpg|webp);base64,/.test(val)) return false;
    return val.length <= 2_800_000;
  }
  return val.length <= 500;
}

function serializeUserProfile(user: {
  id: string;
  email: string | null;
  name: string;
  phone: string | null;
  role: string;
  fatherName: string | null;
  motherName: string | null;
  nidNo: string | null;
  birthDate: string | null;
  gender: string | null;
  bloodGroup: string | null;
  photo: string | null;
  presentAddress: string | null;
  permanentAddress: string | null;
  education: string | null;
  profession: string | null;
  institution: string | null;
  emergencyContact: string | null;
  emergencyMobile: string | null;
  volunteerExperience: string | null;
  reference: string | null;
  fbLink: string | null;
  createdAt: Date;
}) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    role: user.role,
    fatherName: user.fatherName,
    motherName: user.motherName,
    nidNo: user.nidNo,
    birthDate: user.birthDate,
    gender: user.gender,
    bloodGroup: user.bloodGroup,
    photo: user.photo,
    presentAddress: user.presentAddress,
    permanentAddress: user.permanentAddress,
    education: user.education,
    profession: user.profession,
    institution: user.institution,
    emergencyContact: user.emergencyContact,
    emergencyMobile: user.emergencyMobile,
    volunteerExperience: user.volunteerExperience,
    reference: user.reference,
    fbLink: user.fbLink,
    createdAt: user.createdAt,
  };
}

export interface AuthResult {
  success: boolean;
  token?: string;
  user: { id: string; email?: string | null; name: string; phone?: string | null; role: string };
}

export interface ResetResult {
  success: boolean;
  resetToken?: string;
  resetEmail?: string;
  expiresAt?: string;
  delivery?: 'dev' | 'email';
  message?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly auditService: AuditService,
  ) {}

  private async signToken(user: { id: string; email?: string | null; role: string }) {
    const payload: UserTokenPayload = { sub: user.id, email: user.email ?? null, role: user.role };
    return this.jwtService.signAsync(payload, {
      secret: this.configService.get('JWT_ACCESS_SECRET'),
      expiresIn: this.configService.get('USER_JWT_EXPIRY', '30d') as `${number}d`,
    });
  }

  private toResult(user: {
    id: string;
    email?: string | null;
    name: string;
    phone?: string | null;
    role: string;
  }): AuthResult {
    return {
      success: true,
      user: { id: user.id, email: user.email ?? undefined, name: user.name, phone: user.phone, role: user.role },
    };
  }

  async signup(input: { name: string; email?: string; password: string; phone?: string }) {
    const phone = input.phone?.trim() || null;
    const email = input.email?.trim().toLowerCase() || null;
    if (!phone && !email) {
      throw new BadRequestException('Either a mobile number or an email address is required');
    }
    if (phone) {
      const byPhone = await this.prisma.user.findUnique({ where: { phone } });
      if (byPhone) throw new ConflictException('An account with this phone number already exists');
    }
    if (email) {
      const byEmail = await this.prisma.user.findUnique({ where: { email } });
      if (byEmail) throw new ConflictException('An account with this email already exists');
    }
    const passwordHash = await bcrypt.hash(input.password, 10);
    const user = await this.prisma.user.create({
      data: {
        name: input.name,
        email,
        phone,
        passwordHash,
        role: 'USER',
      },
    });
    const token = await this.signToken(user);
    return { ...this.toResult(user), token };
  }

  async signin(input: { identifier: string; password: string }) {
    const identifier = input.identifier.trim();
    const isEmail = identifier.includes('@');
    let user = isEmail
      ? await this.prisma.user.findUnique({ where: { email: identifier.toLowerCase() } })
      : await this.prisma.user.findFirst({
          where: { phone: { in: memberPhoneVariants(identifier) } },
        });

    // Fall back to member ID lookup (case-insensitive) if email/phone lookup found nothing
    if (!user && !isEmail) {
      const member = await this.prisma.member.findFirst({
        where: {
          memberId: { equals: identifier, mode: 'insensitive' },
        },
        select: { userId: true, email: true, mobile: true },
      });
      if (member?.userId) {
        user = await this.prisma.user.findUnique({ where: { id: member.userId } });
      }
      if (!user && member?.email) {
        user = await this.prisma.user.findUnique({ where: { email: member.email.toLowerCase() } });
      }
      if (!user && member?.mobile) {
        user = await this.prisma.user.findFirst({
          where: { phone: { in: memberPhoneVariants(member.mobile) } },
        });
      }
    }

    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
      throw new BadRequestException('Invalid credentials');
    }
    const token = await this.signToken(user);
    return { ...this.toResult(user), token };
  }

  async forgotPassword(identifier: string): Promise<ResetResult> {
    const smtpHost = this.configService.getOrNull('SMTP_HOST')?.trim() || '';
    const smtpUser = this.configService.getOrNull('SMTP_USER')?.trim() || '';
    const smtpPass = this.configService.getOrNull('SMTP_PASS') || '';
    const smtpConfigured = Boolean(smtpHost || smtpUser || smtpPass);
    if (this.configService.isProduction && !smtpConfigured) {
      throw new ServiceUnavailableException(
        'Password reset email is not configured. Please contact support.',
      );
    }
    if (smtpConfigured && (!smtpHost || !smtpUser || !smtpPass)) {
      throw new ServiceUnavailableException('Password reset email configuration is incomplete.');
    }
    const smtpPort = Number.parseInt(this.configService.getOrNull('SMTP_PORT') || '587', 10);
    if (smtpConfigured && (!Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535)) {
      throw new ServiceUnavailableException('Password reset email port is invalid.');
    }
    const secure =
      this.configService.getOrNull('SMTP_SECURE')?.toLowerCase() === 'true' ||
      smtpPort === 465;
    const resetUrl = smtpConfigured
      ? new URL(
          'reset-password',
          `${(this.configService.getOrNull('FRONTEND_URL') || 'http://localhost:3000').replace(/\/+$/, '')}/`,
        )
      : null;

    const contact = identifier.trim();
    let user = contact.includes('@')
      ? await this.prisma.user.findUnique({ where: { email: contact.toLowerCase() } })
      : await this.prisma.user.findUnique({ where: { phone: contact } });

    // Fall back to member ID lookup
    if (!user && !contact.includes('@')) {
      const member = await this.prisma.member.findUnique({
        where: { memberId: contact },
        select: { userId: true },
      });
      if (member?.userId) {
        user = await this.prisma.user.findUnique({ where: { id: member.userId } });
      }
    }
    const result: ResetResult = { success: true };
    if (!user?.email) {
      result.message =
        'If the account has a recovery email, a reset link will be sent there. Phone-only accounts need to contact support to add a recovery email.';
      return result;
    }
    const email = user.email.toLowerCase();
    const resetToken = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(resetToken).digest('hex');
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await this.prisma.$transaction([
      this.prisma.passwordResetToken.updateMany({
        where: { email, usedAt: null },
        data: { usedAt: new Date() },
      }),
      this.prisma.passwordResetToken.create({
        data: { email, tokenHash, expiresAt },
      }),
    ]);
    if (smtpConfigured) {
      if (!resetUrl) throw new ServiceUnavailableException('Password reset URL could not be created.');
      resetUrl.searchParams.set('email', email);
      resetUrl.searchParams.set('token', resetToken);
      const transporter = createTransport({
        host: smtpHost,
        port: smtpPort,
        secure,
        auth: { user: smtpUser, pass: smtpPass },
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 15_000,
      });
      await transporter.sendMail({
        from: this.configService.getOrNull('SMTP_FROM') || smtpUser,
        to: email,
        subject: 'Reset your Volunteer Bangladesh Trust password',
        text: `Use this link to reset your password. The link expires in 30 minutes:\n\n${resetUrl.toString()}`,
        html: `<p>Use the link below to reset your password. It expires in 30 minutes.</p><p><a href="${resetUrl.toString().replace(/&/g, '&amp;')}">Reset password</a></p>`,
      });
      result.delivery = 'email';
      result.message = 'If an account exists for that email, a password reset link will be sent.';
    } else {
      // No mail transport configured — return the token so the flow stays testable.
      result.delivery = 'dev';
      result.resetToken = resetToken;
      result.expiresAt = expiresAt.toISOString();
      result.message =
        'No SMTP configured — returning the reset token directly (dev mode).';
      result.resetEmail = email;
    }
    return result;
  }

  async resetPassword(input: { email: string; token: string; newPassword: string }) {
    const email = input.email.toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new NotFoundException('No account found for that email');
    const tokenHash = createHash('sha256').update(input.token).digest('hex');
    const record = await this.prisma.passwordResetToken.findFirst({
      where: { email, tokenHash, usedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    if (!record) throw new BadRequestException('Invalid or already used reset token');
    if (record.expiresAt < new Date()) {
      throw new BadRequestException('Reset token has expired');
    }
    const passwordHash = await bcrypt.hash(input.newPassword, 10);
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: { passwordHash },
      }),
      this.prisma.admin.updateMany({
        where: { email },
        data: { passwordHash },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.passwordResetToken.updateMany({
        where: { email, usedAt: null },
        data: { usedAt: new Date() },
      }),
    ]);
    return { success: true, message: 'Password updated. You can now sign in.' };
  }

  async me(payload: UserTokenPayload) {
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) throw new NotFoundException('Account not found');
    return serializeUserProfile(user);
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const existing = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!existing) throw new NotFoundException('Account not found');
    if (dto.photo && !isValidProfilePhoto(dto.photo)) {
      throw new BadRequestException('Photo must be a valid PNG/JPEG/WebP data URL under 2MB');
    }

    const normalizedEmail =
      dto.email !== undefined ? dto.email.trim().toLowerCase() || null : undefined;
    if (normalizedEmail && normalizedEmail !== existing.email) {
      const taken = await this.prisma.user.findUnique({ where: { email: normalizedEmail } });
      if (taken && taken.id !== userId) {
        throw new ConflictException('An account with this email already exists');
      }
    }

    const normalizedPhone =
      dto.phone !== undefined ? dto.phone.trim() || null : undefined;
    if (normalizedPhone && normalizedPhone !== existing.phone) {
      const takenPhone = await this.prisma.user.findUnique({ where: { phone: normalizedPhone } });
      if (takenPhone && takenPhone.id !== userId) {
        throw new ConflictException('An account with this phone number already exists');
      }
    }

    const clean = (v: string | undefined) => (v === undefined ? undefined : v.trim() || null);

    const profileData = {
      ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
      ...(normalizedEmail !== undefined ? { email: normalizedEmail } : {}),
      ...(normalizedPhone !== undefined ? { phone: normalizedPhone } : {}),
      fatherName: clean(dto.fatherName),
      motherName: clean(dto.motherName),
      nidNo: clean(dto.nidNo),
      birthDate: clean(dto.birthDate),
      gender: clean(dto.gender),
      bloodGroup: clean(dto.bloodGroup),
      photo: dto.photo === undefined ? undefined : dto.photo || null,
      presentAddress: clean(dto.presentAddress),
      permanentAddress: clean(dto.permanentAddress),
      education: clean(dto.education),
      profession: clean(dto.profession),
      institution: clean(dto.institution),
      emergencyContact: clean(dto.emergencyContact),
      emergencyMobile: clean(dto.emergencyMobile),
      volunteerExperience: clean(dto.volunteerExperience),
      reference: clean(dto.reference),
      fbLink: clean(dto.fbLink),
    };

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: profileData,
    });

    await this.prisma.member.updateMany({
      where: { userId },
      data: {
        ...(dto.name !== undefined ? { fullName: dto.name.trim() } : {}),
        ...(normalizedEmail !== undefined ? { email: normalizedEmail } : {}),
        ...(normalizedPhone !== undefined ? { mobile: normalizedPhone } : {}),
        fatherName: clean(dto.fatherName),
        motherName: clean(dto.motherName),
        nidNo: clean(dto.nidNo),
        birthDate: clean(dto.birthDate),
        gender: clean(dto.gender),
        bloodGroup: clean(dto.bloodGroup),
        photo: dto.photo === undefined ? undefined : dto.photo || null,
        presentAddress: clean(dto.presentAddress),
        permanentAddress: clean(dto.permanentAddress),
        education: clean(dto.education),
        profession: clean(dto.profession),
        institution: clean(dto.institution),
        emergencyContact: clean(dto.emergencyContact),
        emergencyMobile: clean(dto.emergencyMobile),
        volunteerExperience: clean(dto.volunteerExperience),
        reference: clean(dto.reference),
        fbLink: clean(dto.fbLink),
      },
    });

    return serializeUserProfile(updated);
  }

  async adminListUsers(page = 1, pageSize = 50) {
    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        take: pageSize,
        skip: (page - 1) * pageSize,
        orderBy: { createdAt: 'desc' },
        select: { id: true, email: true, name: true, phone: true, role: true, createdAt: true },
      }),
      this.prisma.user.count(),
    ]);
    return { items, total, page, pageSize };
  }

  async adminCreateUser(
    input: {
      name: string;
      email?: string;
      role?: string;
      phone: string;
      password: string;
    },
    actor?: AdminTokenPayload,
  ) {
    const requestedRole = input.role ?? 'USER';
    const isSuperAdmin = actor?.role === 'SUPER_ADMIN';
    if (!isSuperAdmin && requestedRole !== 'USER') {
      throw new ForbiddenException('Only Super Admin can create Admin or Super Admin accounts');
    }
    if (input.password.length < 6 || input.password.length > 128) {
      throw new BadRequestException('Password must be between 6 and 128 characters');
    }

    const phone = input.phone.trim();
    const email = input.email?.trim().toLowerCase() || null;
    if ((requestedRole === 'ADMIN' || requestedRole === 'SUPER_ADMIN') && !email) {
      throw new BadRequestException('Email is required for Admin and Super Admin accounts');
    }

    const byPhone = await this.prisma.user.findUnique({ where: { phone } });
    if (byPhone) throw new ConflictException('A user with this phone number already exists');
    if (email) {
      const byEmail = await this.prisma.user.findUnique({ where: { email } });
      if (byEmail) throw new ConflictException('A user with this email already exists');
    }
    if ((requestedRole === 'ADMIN' || requestedRole === 'SUPER_ADMIN') && email) {
      const byAdminEmail = await this.prisma.admin.findUnique({ where: { email } });
      if (byAdminEmail) throw new ConflictException('An admin account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name: input.name.trim(),
          email,
          phone,
          role: requestedRole,
          passwordHash,
        },
      });
      if ((requestedRole === 'ADMIN' || requestedRole === 'SUPER_ADMIN') && email) {
        await tx.admin.upsert({
          where: { email },
          update: { name: input.name.trim(), role: requestedRole, passwordHash },
          create: { email, name: input.name.trim(), role: requestedRole, passwordHash },
        });
      }
      return created;
    });

    await this.auditService.log(actor, {
      action: 'USER_CREATE',
      targetType: 'User',
      targetId: user.id,
      summary: `Created user ${user.name} (${email || phone}) with role ${requestedRole}`,
    });

    return { success: true, id: user.id };
  }

  async adminUpdateUser(
    id: string,
    input: { name?: string; email?: string | null; phone?: string; role?: string; password?: string },
    actor?: AdminTokenPayload,
  ) {
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('User not found');

    const isSuperAdmin = actor?.role === 'SUPER_ADMIN';
    const existingAdmin = existing.email
      ? await this.prisma.admin.findUnique({ where: { email: existing.email.toLowerCase() } })
      : null;
    const targetIsSuperAdmin =
      existing.role === 'SUPER_ADMIN' || existingAdmin?.role === 'SUPER_ADMIN';

    if (targetIsSuperAdmin && !isSuperAdmin) {
      throw new ForbiddenException('Admins cannot modify a Super Admin');
    }
    if (!isSuperAdmin && input.role && input.role !== 'USER' && input.role !== existing.role) {
      throw new ForbiddenException('Only Super Admin can assign Admin or Super Admin roles');
    }

    const nextRole = input.role ?? existing.role;
    const nextEmail =
      input.email === undefined ? existing.email : input.email?.trim().toLowerCase() || null;
    const nextPhone = input.phone?.trim() || existing.phone;
    if ((nextRole === 'ADMIN' || nextRole === 'SUPER_ADMIN') && !nextEmail) {
      throw new BadRequestException('Email is required for Admin and Super Admin accounts');
    }
    if (nextEmail && nextEmail !== existing.email) {
      const taken = await this.prisma.user.findUnique({ where: { email: nextEmail } });
      if (taken && taken.id !== existing.id) {
        throw new ConflictException('An account with this email already exists');
      }
    }
    if (nextEmail && (nextRole === 'ADMIN' || nextRole === 'SUPER_ADMIN')) {
      const adminWithEmail = await this.prisma.admin.findUnique({ where: { email: nextEmail } });
      if (adminWithEmail && adminWithEmail.id !== existingAdmin?.id) {
        throw new ConflictException('An admin account with this email already exists');
      }
    }
    if (input.password && (input.password.length < 6 || input.password.length > 128)) {
      throw new BadRequestException('Password must be between 6 and 128 characters');
    }
    const nextPasswordHash = input.password ? await bcrypt.hash(input.password, 10) : undefined;

    const user = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id },
        data: {
          name: input.name?.trim(),
          email: nextEmail,
          phone: nextPhone,
          role: nextRole,
          ...(nextPasswordHash ? { passwordHash: nextPasswordHash } : {}),
        },
      });

      if (nextRole === 'ADMIN' || nextRole === 'SUPER_ADMIN') {
        if (!nextEmail) throw new BadRequestException('Email is required for Admin and Super Admin accounts');
        await tx.admin.upsert({
          where: { email: nextEmail },
          update: {
            name: updated.name,
            role: nextRole,
            ...(nextPasswordHash ? { passwordHash: nextPasswordHash } : {}),
          },
          create: {
            email: nextEmail,
            name: updated.name,
            role: nextRole,
            passwordHash: nextPasswordHash ?? updated.passwordHash,
          },
        });
      }
      if (
        existingAdmin &&
        (nextRole === 'USER' || (existing.email && existing.email.toLowerCase() !== nextEmail?.toLowerCase()))
      ) {
        await tx.admin.delete({ where: { id: existingAdmin.id } });
      }
      return updated;
    });

    await this.auditService.log(actor, {
      action: 'USER_UPDATE',
      targetType: 'User',
      targetId: user.id,
      summary: `Updated user ${user.name} (${user.email || user.phone}) — role: ${user.role}`,
    });

    return {
      success: true,
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      role: user.role,
    };
  }

  async adminRemoveUser(id: string, actor?: AdminTokenPayload) {
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('User not found');

    const isSuperAdmin = actor?.role === 'SUPER_ADMIN';
    const existingAdmin = existing.email
      ? await this.prisma.admin.findUnique({ where: { email: existing.email.toLowerCase() } })
      : null;
    const targetIsSuperAdmin =
      existing.role === 'SUPER_ADMIN' || existingAdmin?.role === 'SUPER_ADMIN';

    if (targetIsSuperAdmin && !isSuperAdmin) {
      throw new ForbiddenException('Admins cannot delete a Super Admin');
    }
    if (
      actor?.sub === existing.id ||
      (actor?.email && existing.email && actor.email.toLowerCase() === existing.email.toLowerCase())
    ) {
      throw new BadRequestException('Cannot delete your own active account');
    }
    if (targetIsSuperAdmin) {
      const superAdminCount = await this.prisma.user.count({ where: { role: 'SUPER_ADMIN' } });
      if (superAdminCount <= 1) {
        throw new BadRequestException('Cannot delete the last Super Admin account');
      }
    }

    await this.prisma.$transaction(async (tx) => {
      if (existingAdmin) await tx.admin.delete({ where: { id: existingAdmin.id } });
      await tx.user.delete({ where: { id } });
    });

    await this.auditService.log(actor, {
      action: 'USER_DELETE',
      targetType: 'User',
      targetId: existing.id,
      summary: `Deleted user ${existing.name} (${existing.email || existing.phone}, role: ${existing.role})`,
    });

    return { success: true };
  }
}