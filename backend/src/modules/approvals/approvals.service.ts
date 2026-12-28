import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { ApprovalDto, ApprovalQueryDto, ApprovalUpdateDto, approvalFileMimes } from './approvals.dto';

const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8 MB

const meta = {
  id: true, titleEn: true, titleBn: true, type: true,
  issuingAuthorityEn: true, issuingAuthorityBn: true,
  issueDate: true, fileType: true, fileName: true,
  status: true, createdAt: true, updatedAt: true,
} satisfies Prisma.ApprovalRecordSelect;

function parseFile(fileData: string, fileType: string, fileName: string) {
  if (!(approvalFileMimes as readonly string[]).includes(fileType))
    throw new BadRequestException('File must be a PDF, JPG, PNG or WebP.');
  const data = Buffer.from(fileData, 'base64');
  if (data.length > MAX_FILE_BYTES)
    throw new BadRequestException('File must be under 8 MB.');
  return { data, type: fileType, name: (fileName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 180) || 'file') };
}

@Injectable()
export class ApprovalsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ApprovalQueryDto, admin: boolean) {
    const page = query.page ?? 1, pageSize = query.pageSize ?? 12;
    const search = query.search?.trim();
    const where: Prisma.ApprovalRecordWhereInput = {
      ...(!admin ? { status: 'PUBLISHED' } : query.status && query.status !== 'all' ? { status: query.status } : {}),
      ...(query.type && query.type !== 'all' ? { type: query.type } : {}),
      ...(search ? { OR: ['titleEn', 'titleBn', 'issuingAuthorityEn', 'issuingAuthorityBn'].map((f) => ({ [f]: { contains: search, mode: Prisma.QueryMode.insensitive } })) } : {}),
    };
    const [items, total, all, published, certs, crests] = await Promise.all([
      this.prisma.approvalRecord.findMany({ where, select: meta, orderBy: [{ issueDate: 'desc' }, { createdAt: 'desc' }], skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.approvalRecord.count({ where }),
      this.prisma.approvalRecord.count(),
      this.prisma.approvalRecord.count({ where: { status: 'PUBLISHED' } }),
      this.prisma.approvalRecord.count({ where: { type: 'CERTIFICATE' } }),
      this.prisma.approvalRecord.count({ where: { type: 'CREST' } }),
    ]);
    return { items, total, page, pageSize, ...(admin ? { summary: { total: all, published, certificates: certs, crests } } : {}) };
  }

  async get(id: string, admin: boolean) {
    const row = await this.prisma.approvalRecord.findFirst({ where: { id, ...(!admin ? { status: 'PUBLISHED' } : {}) }, select: meta });
    if (!row) throw new NotFoundException('Record not found.');
    return row;
  }

  async create(dto: ApprovalDto) {
    const { fileData, fileType, fileName, issueDate, ...fields } = dto;
    const f = parseFile(fileData, fileType, fileName);
    return this.prisma.approvalRecord.create({
      data: { ...fields, issueDate: issueDate ? new Date(issueDate) : null, fileName: f.name, fileType: f.type, fileData: f.data },
      select: meta,
    });
  }

  async update(id: string, dto: ApprovalUpdateDto) {
    await this.get(id, true);
    const { fileData, fileType, fileName, issueDate, ...fields } = dto;
    const f = fileData && fileType && fileName ? parseFile(fileData, fileType, fileName) : null;
    return this.prisma.approvalRecord.update({
      where: { id }, select: meta,
      data: {
        ...fields,
        ...(issueDate !== undefined ? { issueDate: issueDate ? new Date(issueDate) : null } : {}),
        ...(f ? { fileName: f.name, fileType: f.type, fileData: f.data } : {}),
      },
    });
  }

  async file(id: string, admin: boolean, download: boolean) {
    const row = await this.prisma.approvalRecord.findFirst({
      where: { id, ...(!admin ? { status: 'PUBLISHED' } : {}) },
      select: { fileData: true, fileType: true, fileName: true },
    });
    if (!row) throw new NotFoundException('File not found.');
    return { data: Buffer.from(row.fileData), type: row.fileType, name: row.fileName, download };
  }

  async remove(id: string) {
    await this.get(id, true);
    await this.prisma.approvalRecord.delete({ where: { id } });
    return { deleted: true };
  }
}
