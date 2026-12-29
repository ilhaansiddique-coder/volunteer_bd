import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import type { AdvisorDto, AdvisorQueryDto, AdvisorUpdateDto } from './advisory-council.dto';

const PHOTO_MIMES = ['image/jpeg', 'image/png', 'image/webp'] as const;
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

const meta = {
  id: true, nameEn: true, nameBn: true, designationEn: true, designationBn: true,
  organizationEn: true, organizationBn: true, email: true, emailPublic: true,
  photoMime: true, displayOrder: true, status: true, createdAt: true, updatedAt: true,
} satisfies Prisma.AdvisoryMemberSelect;

function parsePhoto(data?: string, mime?: string) {
  if (!data || !mime) return {};
  if (!(PHOTO_MIMES as readonly string[]).includes(mime))
    throw new BadRequestException('Photo must be a JPG, PNG or WebP.');
  const buf = Buffer.from(data, 'base64');
  if (buf.length > MAX_PHOTO_BYTES)
    throw new BadRequestException('Photo must be under 2 MB.');
  return { photoData: buf, photoMime: mime };
}

@Injectable()
export class AdvisoryCouncilService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: AdvisorQueryDto, admin: boolean) {
    const page = query.page ?? 1, pageSize = query.pageSize ?? 20;
    const q = query.search?.trim();
    const where: Prisma.AdvisoryMemberWhereInput = {
      ...(!admin ? { status: 'ACTIVE' } : query.status && query.status !== 'all' ? { status: query.status } : {}),
      ...(q ? { OR: [
        { nameEn: { contains: q, mode: Prisma.QueryMode.insensitive } },
        { nameBn: { contains: q, mode: Prisma.QueryMode.insensitive } },
        { designationEn: { contains: q, mode: Prisma.QueryMode.insensitive } },
        { organizationEn: { contains: q, mode: Prisma.QueryMode.insensitive } },
      ] } : {}),
    };
    const [rawItems, total, all, active, inactive, withEmail] = await Promise.all([
      this.prisma.advisoryMember.findMany({
        where, select: meta,
        orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
        skip: (page - 1) * pageSize, take: pageSize,
      }),
      this.prisma.advisoryMember.count({ where }),
      this.prisma.advisoryMember.count(),
      this.prisma.advisoryMember.count({ where: { status: 'ACTIVE' } }),
      this.prisma.advisoryMember.count({ where: { status: 'INACTIVE' } }),
      this.prisma.advisoryMember.count({ where: { email: { not: null } } }),
    ]);
    // Mask email on public API unless emailPublic is set
    const items = admin ? rawItems : rawItems.map((m) => ({
      ...m,
      email: m.emailPublic ? m.email : null,
    }));
    return {
      items, total, page, pageSize,
      ...(admin ? { summary: { total: all, active, inactive, withEmail } } : {}),
    };
  }

  async get(id: string, admin: boolean) {
    const row = await this.prisma.advisoryMember.findFirst({
      where: { id, ...(!admin ? { status: 'ACTIVE' } : {}) },
      select: meta,
    });
    if (!row) throw new NotFoundException('Advisor not found.');
    return row;
  }

  async create(dto: AdvisorDto) {
    if (dto.email) await this.checkEmailUnique(dto.email);
    const { photoData, photoMime, removePhoto, ...fields } = dto;
    const photo = parsePhoto(photoData, photoMime);
    return this.prisma.advisoryMember.create({
      data: { ...fields, displayOrder: fields.displayOrder ?? 0, ...photo },
      select: meta,
    });
  }

  async update(id: string, dto: AdvisorUpdateDto) {
    await this.get(id, true);
    if (dto.email) await this.checkEmailUnique(dto.email, id);
    const { photoData, photoMime, removePhoto, ...fields } = dto;
    const photo = dto.removePhoto
      ? { photoData: null, photoMime: null }
      : parsePhoto(photoData, photoMime);
    return this.prisma.advisoryMember.update({
      where: { id }, select: meta,
      data: { ...fields, ...photo },
    });
  }

  async photo(id: string, admin: boolean) {
    const row = await this.prisma.advisoryMember.findFirst({
      where: { id, ...(!admin ? { status: 'ACTIVE' } : {}) },
      select: { photoData: true, photoMime: true },
    });
    if (!row?.photoData || !row.photoMime) throw new NotFoundException('Photo not found.');
    return { data: Buffer.from(row.photoData), type: row.photoMime };
  }

  async remove(id: string) {
    await this.get(id, true);
    await this.prisma.advisoryMember.delete({ where: { id } });
    return { deleted: true };
  }

  private async checkEmailUnique(email: string, excludeId?: string) {
    const existing = await this.prisma.advisoryMember.findFirst({
      where: { email: email.toLowerCase(), ...(excludeId ? { id: { not: excludeId } } : {}) },
    });
    if (existing) throw new ConflictException('An advisor with this email already exists.');
  }
}
