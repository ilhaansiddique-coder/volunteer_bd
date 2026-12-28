import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { isEmail } from 'class-validator';
import { PrismaService } from '../../database/prisma.service';
import { FeedbackCreateDto, FeedbackQueryDto, FeedbackUpdateDto } from './feedback.dto';

const metadata = {
  id: true, name: true, contact: true, category: true, subject: true, details: true,
  attachmentName: true, attachmentType: true, status: true, response: true,
  responsePublic: true, publishSummary: true, publicSubject: true, internalNotes: true,
  createdAt: true, updatedAt: true,
} satisfies Prisma.FeedbackSelect;

function contactValue(value: string) {
  const contact = value.trim();
  const digits = contact.replace(/[\s()+-]/g, '');
  if (!isEmail(contact) && !(/^\+?[\d\s()-]+$/.test(contact) && digits.length >= 7 && digits.length <= 15)) {
    throw new BadRequestException('Enter a valid phone number or email address.');
  }
  return contact;
}

function attachmentValue(input: { attachmentName?: string; attachmentType?: string; attachmentData?: string }) {
  if (!input.attachmentData) {
    if (input.attachmentName || input.attachmentType) throw new BadRequestException('Attachment data is missing.');
    return {};
  }
  const data = Buffer.from(input.attachmentData, 'base64');
  const type = input.attachmentType;
  const valid = (type === 'application/pdf' && data.subarray(0, 5).toString() === '%PDF-')
    || (type === 'image/png' && data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])))
    || (type === 'image/jpeg' && data[0] === 255 && data[1] === 216 && data[2] === 255);
  if (!valid || data.length > 5 * 1024 * 1024) throw new BadRequestException('Choose a PDF, JPG or PNG up to 5 MB.');
  const name = (input.attachmentName || 'attachment').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 200);
  return { attachmentName: name, attachmentType: type, attachmentData: data };
}

@Injectable()
export class FeedbackService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: FeedbackCreateDto) {
    const { attachmentName, attachmentType, attachmentData, ...fields } = dto;
    if (!fields.name.trim() || !fields.subject.trim() || !fields.details.trim()) throw new BadRequestException('Complete all required fields.');
    const row = await this.prisma.feedback.create({
      data: { ...fields, name: fields.name.trim(), contact: contactValue(fields.contact), subject: fields.subject.trim(), details: fields.details.trim(),
        ...attachmentValue({ attachmentName, attachmentType, attachmentData }) },
      select: { id: true, status: true },
    });
    return { reference: row.id, status: row.status };
  }

  async list(query: FeedbackQueryDto) {
    const page = query.page ?? 1, pageSize = query.pageSize ?? 10;
    const search = query.search?.trim();
    const where: Prisma.FeedbackWhereInput = {
      ...(query.category && query.category !== 'all' ? { category: query.category } : {}),
      ...(query.status && query.status !== 'all' ? { status: query.status } : {}),
      ...(search ? { OR: ['id', 'name', 'subject'].map((field) => ({ [field]: { contains: search, mode: 'insensitive' } })) } : {}),
    };
    const [items, total, groups] = await Promise.all([
      this.prisma.feedback.findMany({ where, select: metadata, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.feedback.count({ where }),
      this.prisma.feedback.groupBy({ by: ['status'], _count: { _all: true } }),
    ]);
    return { items, total, page, pageSize, summary: Object.fromEntries(groups.map((g) => [g.status, g._count._all])) };
  }

  async summaries(query: FeedbackQueryDto) {
    const page = query.page ?? 1, pageSize = query.pageSize ?? 10;
    const where = { publishSummary: true, publicSubject: { not: null } };
    const [rows, total] = await Promise.all([
      this.prisma.feedback.findMany({ where, select: { id: true, category: true, publicSubject: true, status: true, response: true, responsePublic: true, createdAt: true },
        orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.feedback.count({ where }),
    ]);
    return { items: rows.map(({ id, category, publicSubject, status, response, responsePublic, createdAt }) =>
      ({ reference: id, category, subject: publicSubject, status, response: responsePublic ? response : null, createdAt })), total, page, pageSize };
  }

  async publicStatus(id: string) {
    const row = await this.prisma.feedback.findUnique({ where: { id }, select: { id: true, status: true, response: true, responsePublic: true } });
    if (!row) throw new NotFoundException('Reference not found.');
    return { reference: row.id, status: row.status, response: row.responsePublic ? row.response : null };
  }

  async get(id: string) {
    const row = await this.prisma.feedback.findUnique({ where: { id }, select: metadata });
    if (!row) throw new NotFoundException('Entry not found.');
    return row;
  }

  async update(id: string, dto: FeedbackUpdateDto) {
    const current = await this.get(id);
    const { attachmentName, attachmentType, attachmentData, removeAttachment, ...fields } = dto;
    if (fields.contact !== undefined) fields.contact = contactValue(fields.contact);
    if (fields.publishSummary && !(fields.publicSubject ?? current.publicSubject)?.trim()) {
      throw new BadRequestException('Enter a public summary subject before publishing.');
    }
    if (current.publishSummary && fields.publicSubject !== undefined && !fields.publicSubject.trim() && fields.publishSummary !== false) {
      throw new BadRequestException('A published summary needs a public subject.');
    }
    return this.prisma.feedback.update({ where: { id }, select: metadata, data: {
      ...fields, ...(removeAttachment ? { attachmentName: null, attachmentType: null, attachmentData: null } : {}),
      ...attachmentValue({ attachmentName, attachmentType, attachmentData }),
    } });
  }

  async attachment(id: string) {
    const row = await this.prisma.feedback.findUnique({ where: { id }, select: { attachmentName: true, attachmentType: true, attachmentData: true } });
    if (!row?.attachmentData || !row.attachmentType) throw new NotFoundException('Attachment not found.');
    return { name: row.attachmentName || 'attachment', type: row.attachmentType, data: Buffer.from(row.attachmentData) };
  }

  async remove(id: string) {
    await this.get(id);
    await this.prisma.feedback.delete({ where: { id } });
    return { deleted: true };
  }
}
