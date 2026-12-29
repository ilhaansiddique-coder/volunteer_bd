import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import type { AdvisoryMemberDto, UpdateAdvisoryMemberDto } from './advisory.dto';

const PHOTO_RE = /^data:image\/(png|jpeg|jpg|webp);base64,/;

function decodePhoto(photo?: string): { photoData: Uint8Array<ArrayBuffer> | null; photoMime: string | null } {
  if (!photo || photo === 'REMOVE') return { photoData: null, photoMime: null };
  if (!PHOTO_RE.test(photo)) {
    throw new BadRequestException('Photo must be a valid PNG/JPEG/WebP data URL under 2MB');
  }
  if (photo.length > 2_800_000) {
    throw new BadRequestException('Photo must be under 2MB');
  }
  const base64 = photo.slice(photo.indexOf(',') + 1);
  const raw = Buffer.from(base64, 'base64');
  const buf = new Uint8Array(raw.length);
  buf.set(raw);
  if (buf.length > 2 * 1024 * 1024) {
    throw new BadRequestException('Photo must be under 2MB');
  }
  const mime = photo.slice(5, photo.indexOf(';'));
  return { photoData: buf, photoMime: mime };
}

type MemberRow = {
  id: string;
  nameEn: string;
  nameBn: string;
  designationEn: string;
  designationBn: string;
  organizationEn: string;
  organizationBn: string;
  email: string | null;
  emailPublic: boolean;
  photoData: Uint8Array | null;
  photoMime: string | null;
  displayOrder: number;
  status: string;
  createdAt: Date;
  updatedAt: Date;
};

function serialize(m: MemberRow) {
  const { photoData, photoMime, ...rest } = m;
  return {
    ...rest,
    photo: photoData
      ? `data:${photoMime || 'image/jpeg'};base64,${Buffer.from(photoData).toString('base64')}`
      : null,
  };
}

const LIST_SELECT = {
  id: true,
  nameEn: true,
  nameBn: true,
  designationEn: true,
  designationBn: true,
  organizationEn: true,
  organizationBn: true,
  email: true,
  emailPublic: true,
  photoData: true,
  photoMime: true,
  displayOrder: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.AdvisoryMemberSelect;

@Injectable()
export class AdvisoryService {
  constructor(private readonly prisma: PrismaService) {}

  async list(status?: string) {
    const items = await this.prisma.advisoryMember.findMany({
      where: status ? { status } : undefined,
      orderBy: [{ displayOrder: 'asc' }, { nameEn: 'asc' }],
      select: LIST_SELECT,
    });
    return items.map(serialize);
  }

  async create(dto: AdvisoryMemberDto) {
    const { photoData, photoMime } = decodePhoto(dto.photo);
    const member = await this.prisma.advisoryMember.create({
      data: {
        nameEn: dto.nameEn.trim(),
        nameBn: dto.nameBn.trim(),
        designationEn: dto.designationEn.trim(),
        designationBn: dto.designationBn.trim(),
        organizationEn: dto.organizationEn.trim(),
        organizationBn: dto.organizationBn.trim(),
        email: dto.email?.trim().toLowerCase() || null,
        emailPublic: dto.emailPublic ?? false,
        photoData,
        photoMime,
        displayOrder: dto.displayOrder ?? 0,
        status: dto.status ?? 'ACTIVE',
      },
      select: LIST_SELECT,
    });
    return serialize(member);
  }

  async update(id: string, dto: UpdateAdvisoryMemberDto) {
    const existing = await this.prisma.advisoryMember.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Advisory member not found');
    const { photoData, photoMime } = dto.photo !== undefined ? decodePhoto(dto.photo) : {};
    const member = await this.prisma.advisoryMember.update({
      where: { id },
      data: {
        ...(dto.nameEn !== undefined ? { nameEn: dto.nameEn.trim() } : {}),
        ...(dto.nameBn !== undefined ? { nameBn: dto.nameBn.trim() } : {}),
        ...(dto.designationEn !== undefined ? { designationEn: dto.designationEn.trim() } : {}),
        ...(dto.designationBn !== undefined ? { designationBn: dto.designationBn.trim() } : {}),
        ...(dto.organizationEn !== undefined ? { organizationEn: dto.organizationEn.trim() } : {}),
        ...(dto.organizationBn !== undefined ? { organizationBn: dto.organizationBn.trim() } : {}),
        ...(dto.email !== undefined ? { email: dto.email?.trim().toLowerCase() || null } : {}),
        ...(dto.emailPublic !== undefined ? { emailPublic: dto.emailPublic } : {}),
        ...(dto.photo !== undefined ? { photoData, photoMime } : {}),
        ...(dto.displayOrder !== undefined ? { displayOrder: dto.displayOrder } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
      },
      select: LIST_SELECT,
    });
    return serialize(member);
  }

  async remove(id: string) {
    const existing = await this.prisma.advisoryMember.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Advisory member not found');
    await this.prisma.advisoryMember.delete({ where: { id } });
    return { success: true };
  }
}
