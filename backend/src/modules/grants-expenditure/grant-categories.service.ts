import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { GrantCategoryDto, GrantCategoryUpdateDto } from './grants-expenditure.dto';

const categoryFields = { id: true, nameEn: true, nameBn: true, active: true } satisfies Prisma.GrantCategorySelect;

@Injectable()
export class GrantCategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(admin: boolean) {
    if (!admin) return this.prisma.grantCategory.findMany({
      where: { active: true }, select: categoryFields, orderBy: { nameEn: 'asc' },
    });
    return this.prisma.grantCategory.findMany({
      select: { ...categoryFields, _count: { select: { statements: true } } }, orderBy: { nameEn: 'asc' },
    });
  }

  async requireActive(id: string) {
    const row = await this.prisma.grantCategory.findUnique({ where: { id }, select: categoryFields });
    if (!row?.active) throw new BadRequestException('Choose an active category.');
  }

  private async checkName(name: string, id?: string) {
    const existing = await this.prisma.grantCategory.findFirst({
      where: { nameEn: { equals: name, mode: 'insensitive' }, ...(id ? { id: { not: id } } : {}) }, select: { id: true },
    });
    if (existing) throw new ConflictException('A category with this English name already exists.');
  }

  async create(dto: GrantCategoryDto) {
    const nameEn = dto.nameEn.trim(), nameBn = dto.nameBn.trim();
    if (nameEn.length < 2 || nameBn.length < 2) throw new BadRequestException('Enter both category names.');
    await this.checkName(nameEn);
    return this.prisma.grantCategory.create({ data: { nameEn, nameBn, active: dto.active ?? true }, select: categoryFields });
  }

  async update(id: string, dto: GrantCategoryUpdateDto) {
    const row = await this.prisma.grantCategory.findUnique({ where: { id }, select: { id: true } });
    if (!row) throw new NotFoundException('Category not found.');
    const nameEn = dto.nameEn?.trim(), nameBn = dto.nameBn?.trim();
    if ((nameEn !== undefined && nameEn.length < 2) || (nameBn !== undefined && nameBn.length < 2))
      throw new BadRequestException('Enter both category names.');
    if (nameEn !== undefined) await this.checkName(nameEn, id);
    return this.prisma.grantCategory.update({ where: { id }, select: categoryFields,
      data: { ...(nameEn !== undefined ? { nameEn } : {}), ...(nameBn !== undefined ? { nameBn } : {}),
        ...(dto.active !== undefined ? { active: dto.active } : {}) } });
  }

  async remove(id: string) {
    const row = await this.prisma.grantCategory.findUnique({ where: { id }, select: { _count: { select: { statements: true } } } });
    if (!row) throw new NotFoundException('Category not found.');
    if (row._count.statements) throw new ConflictException('This category is in use. Disable it instead.');
    try { await this.prisma.grantCategory.delete({ where: { id } }); }
    catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003')
        throw new ConflictException('This category is in use. Disable it instead.');
      throw error;
    }
    return { deleted: true };
  }
}
