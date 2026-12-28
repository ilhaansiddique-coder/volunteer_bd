import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { MediaCoverageDto, MediaCoverageQueryDto, MediaCoverageUpdateDto, MediaSourceDto, MediaSourceUpdateDto, MediaTypeDto, MediaTypeUpdateDto } from './media-coverage.dto';

export type LogoFile = { buffer: Buffer; mimetype: string; size: number };
const sourceFields = { id: true, nameEn: true, nameBn: true, mediaType: true, logoMime: true } satisfies Prisma.MediaSourceSelect;
const coverageFields = {
  id: true, sourceId: true, publishedOn: true, headlineEn: true, headlineBn: true, descriptionEn: true,
  descriptionBn: true, newsUrl: true, status: true, featured: true, logoMime: true, source: { select: sourceFields },
} satisfies Prisma.MediaCoverageSelect;
function logo(file?: LogoFile) {
  if (!file) return {};
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.mimetype) || file.size > 2 * 1024 * 1024)
    throw new BadRequestException('Choose a PNG, JPG or WebP logo up to 2 MB.');
  return { logoData: Uint8Array.from(file.buffer), logoMime: file.mimetype };
}
function duplicate(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')
    throw new ConflictException('This name or news URL is already in use.');
  throw error;
}
@Injectable()
export class MediaCoverageService {
  constructor(private readonly prisma: PrismaService) {}

  async types() {
    return this.prisma.mediaType.findMany({ orderBy: { nameEn: 'asc' } });
  }
  async saveType(dto: MediaTypeDto | MediaTypeUpdateDto, id?: string) {
    if (id && !await this.prisma.mediaType.findUnique({ where: { id } })) throw new NotFoundException('Media type not found.');
    const nameEn = dto.nameEn?.trim();
    if (nameEn !== undefined && nameEn.length < 2) throw new BadRequestException('Enter a media type name.');
    const data = { ...(nameEn !== undefined ? { nameEn } : {}), ...(dto.nameBn !== undefined ? { nameBn: dto.nameBn.trim() || null } : {}) };
    try {
      return id ? await this.prisma.mediaType.update({ where: { id }, data })
        : await this.prisma.mediaType.create({ data: { ...data, nameEn: nameEn! } });
    } catch (error) { return duplicate(error); }
  }
  async removeType(id: string) {
    if (!await this.prisma.mediaType.findUnique({ where: { id } })) throw new NotFoundException('Media type not found.');
    if (await this.prisma.mediaSource.count({ where: { mediaType: id } })) throw new ConflictException('This media type is used by media outlets. Reassign them first.');
    await this.prisma.mediaType.delete({ where: { id } });
    return { deleted: true };
  }
  async sources() {
    return this.prisma.mediaSource.findMany({ select: { ...sourceFields, _count: { select: { coverage: true } } }, orderBy: { nameEn: 'asc' } });
  }
  async saveSource(dto: MediaSourceDto | MediaSourceUpdateDto, file?: LogoFile, id?: string) {
    const { removeLogo, ...fields } = dto;
    if (id) await this.source(id);
    if (dto.mediaType && !await this.prisma.mediaType.findUnique({ where: { id: dto.mediaType } }))
      throw new BadRequestException('Choose an existing media type.');
    const data = { ...fields, ...(removeLogo ? { logoData: null, logoMime: null } : {}), ...logo(file) };
    try {
      return id ? await this.prisma.mediaSource.update({ where: { id }, data, select: sourceFields })
        : await this.prisma.mediaSource.create({ data: { ...data, nameEn: dto.nameEn!, mediaType: dto.mediaType! }, select: sourceFields });
    } catch (error) { return duplicate(error); }
  }
  async source(id: string) {
    const row = await this.prisma.mediaSource.findUnique({ where: { id }, select: sourceFields });
    if (!row) throw new NotFoundException('Media source not found.');
    return row;
  }
  async list(query: MediaCoverageQueryDto, admin = false) {
    const page = query.page ?? 1, limit = query.limit ?? 10, q = query.q?.trim();
    const where: Prisma.MediaCoverageWhereInput = {
      ...(!admin ? { status: 'PUBLISHED' } : query.status && query.status !== 'all' ? { status: query.status } : {}),
      ...(query.mediaType && query.mediaType !== 'all' ? { source: { mediaType: query.mediaType } } : {}),
      ...(query.year ? { publishedOn: { gte: new Date(Date.UTC(query.year, 0, 1)), lt: new Date(Date.UTC(query.year + 1, 0, 1)) } } : {}),
      ...(q ? { OR: [
        ...['headlineEn', 'headlineBn', 'descriptionEn', 'descriptionBn'].map((field) => ({ [field]: { contains: q, mode: 'insensitive' } })),
        { source: { OR: [{ nameEn: { contains: q, mode: 'insensitive' } }, { nameBn: { contains: q, mode: 'insensitive' } }] } },
      ] } : {}),
    };
    const [items, total, dates, all, published, drafts, archived, mediaTypes] = await Promise.all([
      this.prisma.mediaCoverage.findMany({ where, select: coverageFields, orderBy: [{ featured: 'desc' }, { publishedOn: query.sort === 'oldest' ? 'asc' : 'desc' }], skip: (page - 1) * limit, take: limit }),
      this.prisma.mediaCoverage.count({ where }),
      this.prisma.mediaCoverage.findMany({ where: admin ? {} : { status: 'PUBLISHED' }, select: { publishedOn: true }, orderBy: { publishedOn: 'desc' } }),
      admin ? this.prisma.mediaCoverage.count() : Promise.resolve(0),
      admin ? this.prisma.mediaCoverage.count({ where: { status: 'PUBLISHED' } }) : Promise.resolve(0),
      admin ? this.prisma.mediaCoverage.count({ where: { status: 'DRAFT' } }) : Promise.resolve(0),
      admin ? this.prisma.mediaCoverage.count({ where: { status: 'ARCHIVED' } }) : Promise.resolve(0),
      admin ? this.prisma.mediaType.count() : Promise.resolve(0),
    ]);
    return { items, total, page, limit, years: [...new Set(dates.map((d) => d.publishedOn.getUTCFullYear()))],
      ...(admin ? { summary: { total: all, published, drafts, archived, mediaTypes } } : {}) };
  }
  async get(id: string, admin = false) {
    const row = await this.prisma.mediaCoverage.findFirst({ where: { id, ...(!admin ? { status: 'PUBLISHED' } : {}) }, select: coverageFields });
    if (!row) throw new NotFoundException('Coverage not found.');
    return row;
  }
  async save(dto: MediaCoverageDto | MediaCoverageUpdateDto, file?: LogoFile, id?: string) {
    if (id) await this.get(id, true);
    if (dto.sourceId) await this.source(dto.sourceId);
    const { publishedOn, newsUrl, removeLogo, ...fields } = dto;
    const data = { ...fields, ...(publishedOn ? { publishedOn: new Date(publishedOn) } : {}),
      ...(newsUrl !== undefined ? { newsUrl: newsUrl.trim() || null } : {}),
      ...(removeLogo ? { logoData: null, logoMime: null } : {}), ...logo(file) };
    try {
      return id ? await this.prisma.mediaCoverage.update({ where: { id }, data, select: coverageFields })
        : await this.prisma.mediaCoverage.create({ data: { ...data, sourceId: dto.sourceId!, publishedOn: new Date(dto.publishedOn!),
          headlineEn: dto.headlineEn!, descriptionEn: dto.descriptionEn!, status: dto.status! }, select: coverageFields });
    } catch (error) { return duplicate(error); }
  }
  async remove(id: string) {
    await this.get(id, true);
    await this.prisma.mediaCoverage.delete({ where: { id } });
    return { deleted: true };
  }
  async removeSource(id: string) {
    await this.source(id);
    if (await this.prisma.mediaCoverage.count({ where: { sourceId: id } })) throw new ConflictException('This source is in use.');
    await this.prisma.mediaSource.delete({ where: { id } });
    return { deleted: true };
  }
  async logoFile(id: string, source: boolean, admin: boolean) {
    if (source) {
      const row = await this.prisma.mediaSource.findUnique({ where: { id }, select: { logoData: true, logoMime: true } });
      if (!row?.logoData || !row.logoMime) throw new NotFoundException('Logo not found.');
      return { data: Buffer.from(row.logoData), type: row.logoMime };
    }
    const row = await this.prisma.mediaCoverage.findFirst({ where: { id, ...(!admin ? { status: 'PUBLISHED' } : {}) },
      select: { logoData: true, logoMime: true, source: { select: { logoData: true, logoMime: true } } } });
    const data = row?.logoData || row?.source.logoData, type = row?.logoMime || row?.source.logoMime;
    if (!data || !type) throw new NotFoundException('Logo not found.');
    return { data: Buffer.from(data), type };
  }
}

