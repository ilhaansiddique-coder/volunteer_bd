import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { NoticeCategoryDto, NoticeCategoryUpdateDto } from './notices.dto';

const fields = { id: true, nameEn: true, nameBn: true, active: true } satisfies Prisma.NoticeCategorySelect;

@Injectable()
export class NoticeCategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  list(admin: boolean) {
    return this.prisma.noticeCategory.findMany({
      where: admin ? {} : { active: true },
      select: { ...fields, ...(admin ? { _count: { select: { notices: true } } } : {}) },
      orderBy: { nameEn: 'asc' },
    });
  }
  async requireActive(id: string) {
    const row = await this.prisma.noticeCategory.findUnique({ where: { id }, select: fields });
    if (!row?.active) throw new BadRequestException('Choose an active notice category.');
  }
  private async checkName(name: string, id?: string) {
    const existing = await this.prisma.noticeCategory.findFirst({
      where: { nameEn: { equals: name, mode: 'insensitive' }, ...(id ? { id: { not: id } } : {}) }, select: { id: true },
    });
    if (existing) throw new ConflictException('A category with this English name already exists.');
  }
  async create(dto: NoticeCategoryDto) {
    const nameEn = dto.nameEn.trim(), nameBn = dto.nameBn.trim();
    if (nameEn.length < 2 || nameBn.length < 2) throw new BadRequestException('Enter both category names.');
    await this.checkName(nameEn);
    return this.prisma.noticeCategory.create({ data: { nameEn, nameBn, active: dto.active ?? true }, select: fields });
  }
  async update(id: string, dto: NoticeCategoryUpdateDto) {
    const exists = await this.prisma.noticeCategory.findUnique({ where: { id }, select: { id: true } });
    if (!exists) throw new NotFoundException('Category not found.');
    const nameEn = dto.nameEn?.trim(), nameBn = dto.nameBn?.trim();
    if ((nameEn !== undefined && nameEn.length < 2) || (nameBn !== undefined && nameBn.length < 2))
      throw new BadRequestException('Enter both category names.');
    if (nameEn !== undefined) await this.checkName(nameEn, id);
    return this.prisma.noticeCategory.update({ where: { id }, select: fields,
      data: { ...(nameEn !== undefined ? { nameEn } : {}), ...(nameBn !== undefined ? { nameBn } : {}),
        ...(dto.active !== undefined ? { active: dto.active } : {}) } });
  }
  async remove(id: string) {
    const row = await this.prisma.noticeCategory.findUnique({ where: { id }, select: { _count: { select: { notices: true } } } });
    if (!row) throw new NotFoundException('Category not found.');
    if (row._count.notices) throw new ConflictException('This category is in use. Disable it instead.');
    try { await this.prisma.noticeCategory.delete({ where: { id } }); }
    catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003')
        throw new ConflictException('This category is in use. Disable it instead.');
      throw error;
    }
    return { deleted: true };
  }
}
