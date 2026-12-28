import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { NoticeDto, NoticeQueryDto, NoticeUpdateDto } from './notices.dto';
import { NoticeCategoriesService } from './notice-categories.service';

export type NoticeFile = { buffer: Buffer; originalname: string; mimetype: string; size: number };
const metadata = {
  id: true, titleEn: true, titleBn: true, contentEn: true, contentBn: true, publishedAt: true,
  category: true, categoryInfo: { select: { id: true, nameEn: true, nameBn: true, active: true } },
  status: true, pinned: true, expiresAt: true, fileName: true, fileMime: true, fileSize: true,
} satisfies Prisma.NoticeSelect;
const fileTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

function attachment(file?: NoticeFile) {
  if (!file) return {};
  if (!fileTypes.includes(file.mimetype) || file.size > 10 * 1024 * 1024)
    throw new BadRequestException('Choose a PDF, JPG, PNG or WebP file up to 10 MB.');
  return { fileData: Uint8Array.from(file.buffer), fileMime: file.mimetype, fileSize: file.size,
    fileName: file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 200) || 'notice' };
}
function expiryDate(value: string) {
  const date = new Date(value);
  date.setUTCHours(23, 59, 59, 999);
  return date;
}

@Injectable()
export class NoticesService {
  constructor(private readonly prisma: PrismaService, private readonly categories: NoticeCategoriesService) {}

  private publicWhere(): Prisma.NoticeWhereInput {
    const now = new Date();
    return { status: 'PUBLISHED', published: true, publishedAt: { lte: now }, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] };
  }
  async list(query: NoticeQueryDto, admin = false) {
    const page = query.page ?? 1, limit = query.limit ?? 12;
    const filters: Prisma.NoticeWhereInput[] = [admin ? {} : this.publicWhere()];
    if (query.category && query.category !== 'all') filters.push({ category: query.category });
    if (admin && query.status && query.status !== 'all') filters.push({ status: query.status });
    if (query.q?.trim()) filters.push({ OR: [
      { titleEn: { contains: query.q.trim(), mode: 'insensitive' } }, { titleBn: { contains: query.q.trim(), mode: 'insensitive' } },
    ] });
    if (query.year || query.month) {
      const year = query.year ?? new Date().getUTCFullYear(), month = query.month;
      const start = new Date(Date.UTC(year, month ? month - 1 : 0, 1));
      const end = new Date(Date.UTC(month === 12 ? year + 1 : year, month ? month % 12 : 0, 1));
      if (!month) end.setUTCFullYear(year + 1);
      filters.push({ publishedAt: { gte: start, lt: end } });
    }
    const where = { AND: filters };
    const [items, total, dates, all, published, drafts, pdfs, images] = await Promise.all([
      this.prisma.notice.findMany({ where, select: metadata, orderBy: [{ pinned: 'desc' }, { publishedAt: 'desc' }], skip: (page - 1) * limit, take: limit }),
      this.prisma.notice.count({ where }),
      this.prisma.notice.findMany({ where: admin ? {} : this.publicWhere(), select: { publishedAt: true }, orderBy: { publishedAt: 'desc' } }),
      admin ? this.prisma.notice.count() : Promise.resolve(0),
      admin ? this.prisma.notice.count({ where: { status: 'PUBLISHED' } }) : Promise.resolve(0),
      admin ? this.prisma.notice.count({ where: { status: 'DRAFT' } }) : Promise.resolve(0),
      admin ? this.prisma.notice.count({ where: { fileMime: 'application/pdf' } }) : Promise.resolve(0),
      admin ? this.prisma.notice.count({ where: { fileMime: { in: ['image/jpeg', 'image/png', 'image/webp'] } } }) : Promise.resolve(0),
    ]);
    return { items, total, page, limit, years: [...new Set(dates.map((d) => d.publishedAt.getUTCFullYear()))],
      ...(admin ? { summary: { total: all, published, drafts, pdfs, images } } : {}) };
  }
  async get(id: string, admin = false) {
    const row = await this.prisma.notice.findFirst({ where: { id, ...(admin ? {} : this.publicWhere()) }, select: metadata });
    if (!row) throw new NotFoundException('Notice not found.');
    return row;
  }
  async create(dto: NoticeDto, file?: NoticeFile) {
    if (!file) throw new BadRequestException('Choose an attachment.');
    await this.categories.requireActive(dto.category);
    const { publishedAt, expiresAt, ...fields } = dto;
    if (expiresAt && expiryDate(expiresAt) < new Date(publishedAt)) throw new BadRequestException('Expiry must follow publication.');
    return this.prisma.notice.create({ select: metadata, data: { ...fields, published: fields.status === 'PUBLISHED',
      publishedAt: new Date(publishedAt), expiresAt: expiresAt ? expiryDate(expiresAt) : null, ...attachment(file) } });
  }
  async update(id: string, dto: NoticeUpdateDto, file?: NoticeFile) {
    const current = await this.get(id, true);
    const { publishedAt, expiresAt, ...fields } = dto;
    if (fields.category && fields.category !== current.category) await this.categories.requireActive(fields.category);
    const publication = publishedAt ? new Date(publishedAt) : current.publishedAt;
    const expiry = expiresAt !== undefined ? (expiresAt ? expiryDate(expiresAt) : null) : current.expiresAt;
    if (expiry && expiry < publication) throw new BadRequestException('Expiry must follow publication.');
    return this.prisma.notice.update({ where: { id }, select: metadata, data: { ...fields,
      ...(fields.status ? { published: fields.status === 'PUBLISHED' } : {}),
      ...(publishedAt ? { publishedAt: new Date(publishedAt) } : {}),
      ...(expiresAt !== undefined ? { expiresAt: expiry } : {}), ...attachment(file) } });
  }
  async file(id: string, admin: boolean) {
    const row = await this.prisma.notice.findFirst({ where: { id, ...(admin ? {} : this.publicWhere()) },
      select: { fileData: true, fileMime: true, fileName: true } });
    if (!row?.fileData || !row.fileMime) throw new NotFoundException('Attachment not found.');
    return { data: Buffer.from(row.fileData), type: row.fileMime, name: row.fileName || 'notice' };
  }
  async remove(id: string) {
    await this.get(id, true);
    await this.prisma.notice.delete({ where: { id } });
    return { deleted: true };
  }
}
