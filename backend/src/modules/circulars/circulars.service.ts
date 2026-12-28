import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { CircularCreateDto, CircularQueryDto, CircularUpdateDto } from './circulars.dto';

const metadata = {
  id: true, kind: true, focusArea: true, departmentEn: true, departmentBn: true, titleEn: true, titleBn: true, descriptionEn: true, descriptionBn: true,
  publicationDate: true, deadline: true, status: true, applicationUrl: true, onlineEnabled: true, pdfName: true,
  createdAt: true, updatedAt: true,
} satisfies Prisma.CircularSelect;

export function todayInDhaka() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const part = (name: string) => parts.find((item) => item.type === name)?.value;
  return new Date(`${part('year')}-${part('month')}-${part('day')}T00:00:00.000Z`);
}

function parseDate(value: string) {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new BadRequestException('Enter a valid calendar date.');
  }
  return date;
}

function pdfFields(dto: CircularUpdateDto) {
  if (dto.removePdf && dto.pdfData === undefined) return { pdfData: null, pdfName: null };
  if (dto.pdfData === undefined) return {};
  const data = Buffer.from(dto.pdfData, 'base64');
  if (data.length > 5 * 1024 * 1024 || data.subarray(0, 5).toString() !== '%PDF-') {
    throw new BadRequestException('Upload a PDF file no larger than 5 MB.');
  }
  return { pdfData: data, pdfName: dto.pdfName?.trim() || 'circular.pdf' };
}

type CircularMetadata = Prisma.CircularGetPayload<{ select: typeof metadata }>;
export type CircularKind = 'CAREER' | 'INTERNSHIP' | 'VOLUNTEER';

function withState(row: CircularMetadata, today: Date) {
  const state = row.status === 'DRAFT' ? 'draft'
    : row.status === 'CLOSED' || row.deadline < today ? 'closed'
    : row.publicationDate > today ? 'scheduled' : 'open';
  const slug = row.kind === 'VOLUNTEER' ? 'volunteer-recruitment' : row.kind === 'INTERNSHIP' ? 'internship-opportunities' : 'career-opportunities';
  const externalApplicationUrl = row.kind !== 'CAREER' ? row.applicationUrl : null;
  return {
    ...row, state, externalApplicationUrl,
    applicationUrl: row.onlineEnabled ? externalApplicationUrl || `/pages/${slug}/apply/${row.id}` : null,
  };
}

@Injectable()
export class CircularsService {
  constructor(private readonly prisma: PrismaService) {}

  private visible(today: Date): Prisma.CircularWhereInput {
    return { status: { in: ['PUBLISHED', 'CLOSED'] }, publicationDate: { lte: today } };
  }

  async list(query: CircularQueryDto, admin: boolean, kind: CircularKind = 'CAREER') {
    const today = todayInDhaka();
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;
    const filters: Prisma.CircularWhereInput[] = [{ kind }];
    if (kind === 'VOLUNTEER' && query.focusArea) filters.push({ focusArea: query.focusArea });
    if (query.department?.trim()) filters.push({ departmentEn: { equals: query.department.trim(), mode: 'insensitive' } });
    if (!admin) filters.push(this.visible(today));
    if (query.search?.trim()) {
      const contains = query.search.trim();
      filters.push({ OR: [
        { titleEn: { contains, mode: 'insensitive' } }, { titleBn: { contains, mode: 'insensitive' } },
        { descriptionEn: { contains, mode: 'insensitive' } }, { descriptionBn: { contains, mode: 'insensitive' } },
      ] });
    }
    if (query.status === 'open') filters.push({ status: 'PUBLISHED', publicationDate: { lte: today }, deadline: { gte: today } });
    if (query.status === 'closed') filters.push({ OR: [
      { status: 'CLOSED' }, { status: 'PUBLISHED', deadline: { lt: today } },
    ] });
    if (admin && query.status === 'draft') filters.push({ status: 'DRAFT' });
    if (admin && query.status === 'published') filters.push({ status: 'PUBLISHED' });
    const where: Prisma.CircularWhereInput = { AND: filters };
    const [rows, total] = await Promise.all([
      this.prisma.circular.findMany({ where, select: metadata, orderBy: [{ publicationDate: 'desc' }, { createdAt: 'desc' }], skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.circular.count({ where }),
    ]);
    const summary = admin ? await Promise.all([
      this.prisma.circular.count({ where: { kind } }),
      this.prisma.circular.count({ where: { kind, status: 'PUBLISHED', publicationDate: { lte: today }, deadline: { gte: today } } }),
      this.prisma.circular.count({ where: { kind, OR: [{ status: 'CLOSED' }, { status: 'PUBLISHED', deadline: { lt: today } }] } }),
      this.prisma.circular.count({ where: { kind, onlineEnabled: true } }),
    ]) : null;
    return {
      items: rows.map((row) => withState(row, today)), total, page, pageSize,
      ...(summary ? { summary: { total: summary[0], active: summary[1], expired: summary[2], online: summary[3] } } : {}),
    };
  }

  async departments(kind: CircularKind) {
    return this.prisma.circular.findMany({
      where: { kind, ...this.visible(todayInDhaka()), departmentEn: { not: null } },
      select: { departmentEn: true, departmentBn: true },
      distinct: ['departmentEn', 'departmentBn'], orderBy: { departmentEn: 'asc' },
    });
  }

  async get(id: string, admin: boolean, kind: CircularKind = 'CAREER') {
    const today = todayInDhaka();
    const row = await this.prisma.circular.findFirst({
      where: { id, kind, ...(admin ? {} : this.visible(today)) }, select: metadata,
    });
    if (!row) throw new NotFoundException('Circular not found.');
    return withState(row, today);
  }

  async pdf(id: string, admin: boolean, kind: CircularKind = 'CAREER') {
    const row = await this.prisma.circular.findFirst({
      where: { id, kind, ...(admin ? {} : this.visible(todayInDhaka())) }, select: { pdfData: true },
    });
    if (!row?.pdfData) throw new NotFoundException('PDF not found.');
    return Buffer.from(row.pdfData);
  }

  async create(dto: CircularCreateDto, kind: CircularKind = 'CAREER') {
    if (![dto.titleEn, dto.titleBn, dto.descriptionEn, dto.descriptionBn].every((value) => value.trim())) {
      throw new BadRequestException('Titles and descriptions are required in both languages.');
    }
    const publicationDate = parseDate(dto.publicationDate);
    const deadline = parseDate(dto.deadline);
    if (deadline < publicationDate) throw new BadRequestException('Deadline must be on or after publication date.');
    const row = await this.prisma.circular.create({
      data: {
        titleEn: dto.titleEn.trim(), titleBn: dto.titleBn.trim(),
        descriptionEn: dto.descriptionEn.trim(), descriptionBn: dto.descriptionBn.trim(),
        kind, focusArea: kind === 'VOLUNTEER' ? dto.focusArea || 'OTHER' : null,
        departmentEn: dto.departmentEn?.trim() || null, departmentBn: dto.departmentBn?.trim() || null,
        applicationUrl: kind !== 'CAREER' ? dto.applicationUrl?.trim() || null : null,
        publicationDate, deadline, status: dto.status, onlineEnabled: dto.onlineEnabled ?? false,
        ...pdfFields(dto),
      },
      select: metadata,
    });
    return withState(row, todayInDhaka());
  }

  async update(id: string, dto: CircularUpdateDto, kind: CircularKind = 'CAREER') {
    if ([dto.titleEn, dto.titleBn, dto.descriptionEn, dto.descriptionBn].some((value) => value !== undefined && (typeof value !== 'string' || !value.trim()))) {
      throw new BadRequestException('Titles and descriptions cannot be blank.');
    }
    const existing = await this.get(id, true, kind);
    const publicationDate = dto.publicationDate ? parseDate(dto.publicationDate) : existing.publicationDate;
    const deadline = dto.deadline ? parseDate(dto.deadline) : existing.deadline;
    if (deadline < publicationDate) throw new BadRequestException('Deadline must be on or after publication date.');
    const row = await this.prisma.circular.update({
      where: { id },
      data: {
        ...(dto.titleEn !== undefined ? { titleEn: dto.titleEn.trim() } : {}),
        ...(dto.titleBn !== undefined ? { titleBn: dto.titleBn.trim() } : {}),
        ...(dto.descriptionEn !== undefined ? { descriptionEn: dto.descriptionEn.trim() } : {}),
        ...(dto.descriptionBn !== undefined ? { descriptionBn: dto.descriptionBn.trim() } : {}),
        publicationDate, deadline,
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.onlineEnabled !== undefined ? { onlineEnabled: dto.onlineEnabled } : {}),
        ...(kind === 'VOLUNTEER' && dto.focusArea !== undefined ? { focusArea: dto.focusArea } : {}),
        ...(kind !== 'CAREER' && dto.applicationUrl !== undefined ? { applicationUrl: dto.applicationUrl?.trim() || null } : {}),
        ...(dto.departmentEn !== undefined ? { departmentEn: dto.departmentEn?.trim() || null } : {}),
        ...(dto.departmentBn !== undefined ? { departmentBn: dto.departmentBn?.trim() || null } : {}),
        ...pdfFields(dto),
      },
      select: metadata,
    });
    return withState(row, todayInDhaka());
  }

  async remove(id: string, kind: CircularKind = 'CAREER', deleteApplications = false) {
    await this.get(id, true, kind);
    if (deleteApplications && kind === 'VOLUNTEER') {
      await this.prisma.$transaction([
        this.prisma.careerApplication.deleteMany({ where: { circularId: id } }),
        this.prisma.circular.delete({ where: { id } }),
      ]);
      return { deleted: true };
    }
    if (await this.prisma.careerApplication.count({ where: { circularId: id } })) {
      throw new BadRequestException('This circular has applications. Close it to retain the records.');
    }
    await this.prisma.circular.delete({ where: { id } });
    return { deleted: true };
  }
}
