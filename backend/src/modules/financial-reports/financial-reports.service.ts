import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { FinancialReportDto, FinancialReportQueryDto, FinancialReportUpdateDto } from './financial-reports.dto';

const metadata = {
  id: true, titleEn: true, titleBn: true, descriptionEn: true, descriptionBn: true, publishedOn: true,
  fiscalYear: true, reportType: true, status: true, pdfName: true, coverType: true, createdAt: true, updatedAt: true,
} satisfies Prisma.FinancialReportSelect;

function pdfBytes(encoded: string) {
  const data = Buffer.from(encoded, 'base64');
  if (data.length > 4 * 1024 * 1024 || data.subarray(0, 5).toString() !== '%PDF-')
    throw new BadRequestException('Choose a PDF up to 4 MB.');
  return data;
}
function coverBytes(encoded?: string, type?: string) {
  if (!encoded && !type) return {};
  if (!encoded || !type) throw new BadRequestException('Choose a JPG or PNG cover.');
  const data = Buffer.from(encoded, 'base64');
  const valid = (type === 'image/png' && data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])))
    || (type === 'image/jpeg' && data[0] === 255 && data[1] === 216 && data[2] === 255);
  if (!valid || data.length > 1024 * 1024) throw new BadRequestException('Choose a JPG or PNG cover up to 1 MB.');
  return { coverData: data, coverType: type };
}
function safeName(name: string) {
  return (name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 180).replace(/\.pdf$/i, '') || 'report') + '.pdf';
}

@Injectable()
export class FinancialReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: FinancialReportQueryDto, admin: boolean) {
    const page = query.page ?? 1, pageSize = query.pageSize ?? 10;
    const search = query.search?.trim();
    const where: Prisma.FinancialReportWhereInput = {
      ...(!admin ? { status: 'PUBLISHED' } : query.status && query.status !== 'all' ? { status: query.status } : {}),
      ...(query.year ? { fiscalYear: query.year } : {}),
      ...(query.reportType && query.reportType !== 'all' ? { reportType: query.reportType } : {}),
      ...(search ? { OR: ['titleEn', 'titleBn', 'descriptionEn', 'descriptionBn'].map((field) => ({ [field]: { contains: search, mode: 'insensitive' } })) } : {}),
    };
    const [items, total, years, all, published, covers, latest] = await Promise.all([
      this.prisma.financialReport.findMany({ where, select: metadata, orderBy: [{ publishedOn: 'desc' }, { createdAt: 'desc' }], skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.financialReport.count({ where }),
      this.prisma.financialReport.findMany({ where: admin ? {} : { status: 'PUBLISHED' }, distinct: ['fiscalYear'], select: { fiscalYear: true }, orderBy: { fiscalYear: 'desc' } }),
      this.prisma.financialReport.count(),
      this.prisma.financialReport.count({ where: { status: 'PUBLISHED' } }),
      this.prisma.financialReport.count({ where: { coverType: { not: null } } }),
      this.prisma.financialReport.findFirst({ orderBy: { fiscalYear: 'desc' }, select: { fiscalYear: true } }),
    ]);
    return { items, total, page, pageSize, years: years.map((y) => y.fiscalYear),
      ...(admin ? { summary: { total: all, published, covers, latestYear: latest?.fiscalYear ?? null } } : {}) };
  }
  async get(id: string, admin: boolean) {
    const row = await this.prisma.financialReport.findFirst({ where: { id, ...(!admin ? { status: 'PUBLISHED' } : {}) }, select: metadata });
    if (!row) throw new NotFoundException('Report not found.');
    return row;
  }
  create(dto: FinancialReportDto) {
    const { pdfData, pdfType, pdfName, coverData, coverType, ...fields } = dto;
    if (pdfType !== 'application/pdf') throw new BadRequestException('Choose a PDF file.');
    return this.prisma.financialReport.create({ data: { ...fields, publishedOn: new Date(fields.publishedOn), pdfName: safeName(pdfName), pdfData: pdfBytes(pdfData), ...coverBytes(coverData, coverType) }, select: metadata });
  }
  async update(id: string, dto: FinancialReportUpdateDto) {
    await this.get(id, true);
    const { pdfData, pdfType, pdfName, coverData, coverType, removeCover, ...fields } = dto;
    if (pdfData && pdfType !== 'application/pdf') throw new BadRequestException('Choose a PDF file.');
    return this.prisma.financialReport.update({ where: { id }, select: metadata, data: {
      ...fields, ...(fields.publishedOn ? { publishedOn: new Date(fields.publishedOn) } : {}),
      ...(pdfName ? { pdfName: safeName(pdfName) } : {}), ...(pdfData ? { pdfData: pdfBytes(pdfData) } : {}),
      ...(removeCover ? { coverData: null, coverType: null } : {}), ...coverBytes(coverData, coverType),
    } });
  }
  async file(id: string, admin: boolean, cover: boolean) {
    const row = await this.prisma.financialReport.findFirst({ where: { id, ...(!admin ? { status: 'PUBLISHED' } : {}) },
      select: { pdfName: true, pdfData: true, coverType: true, coverData: true } });
    if (!row || (cover && (!row.coverData || !row.coverType))) throw new NotFoundException('File not found.');
    return cover ? { data: Buffer.from(row.coverData!), type: row.coverType!, name: row.coverType === 'image/png' ? 'cover.png' : 'cover.jpg' }
      : { data: Buffer.from(row.pdfData), type: 'application/pdf', name: row.pdfName };
  }
  async remove(id: string) {
    await this.get(id, true);
    await this.prisma.financialReport.delete({ where: { id } });
    return { deleted: true };
  }
}
