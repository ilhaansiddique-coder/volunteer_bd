import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { CircularsService, type CircularKind } from './circulars.service';
import { CareerApplicationCreateDto, CareerApplicationQueryDto, CareerApplicationStatusDto } from './career-applications.dto';

const applicationMetadata = {
  id: true, circularId: true, fullName: true, email: true, phone: true, education: true,
  experience: true, coverLetter: true, cvName: true, status: true, createdAt: true,
  circular: { select: { titleEn: true, titleBn: true } },
} satisfies Prisma.CareerApplicationSelect;

@Injectable()
export class CareerApplicationsService {
  constructor(private readonly prisma: PrismaService, private readonly circulars: CircularsService) {}

  async form(circularId: string, kind: CircularKind = 'CAREER') {
    const circular = await this.circulars.get(circularId, false, kind);
    return {
      id: circular.id, titleEn: circular.titleEn, titleBn: circular.titleBn,
      deadline: circular.deadline, open: circular.onlineEnabled && !circular.externalApplicationUrl && circular.state === 'open',
    };
  }

  async submit(circularId: string, dto: CareerApplicationCreateDto, kind: CircularKind = 'CAREER') {
    const form = await this.form(circularId, kind);
    if (!form.open) throw new BadRequestException('Applications for this circular are closed.');
    if (![dto.fullName, dto.phone, dto.education].every((value) => value.trim())) {
      throw new BadRequestException('Complete all required fields.');
    }
    const cv = Buffer.from(dto.cvData, 'base64');
    if (cv.length > 5 * 1024 * 1024 || cv.subarray(0, 5).toString() !== '%PDF-') {
      throw new BadRequestException('Upload a PDF CV no larger than 5 MB.');
    }
    try {
      const row = await this.prisma.careerApplication.create({
        data: {
          circularId, fullName: dto.fullName.trim(), email: dto.email.trim().toLowerCase(),
          phone: dto.phone.trim(), education: dto.education.trim(),
          experience: dto.experience?.trim() || null, coverLetter: dto.coverLetter?.trim() || null,
          cvName: dto.cvName.trim() || 'cv.pdf', cvData: cv, consentAt: new Date(),
        },
        select: { id: true },
      });
      return { reference: row.id };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('An application with this email has already been submitted for this circular.');
      }
      throw error;
    }
  }

  async list(query: CareerApplicationQueryDto, kind: CircularKind = 'CAREER') {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;
    const filters: Prisma.CareerApplicationWhereInput[] = [{ circular: { kind } }];
    if (query.circularId) filters.push({ circularId: query.circularId });
    if (query.status && query.status !== 'all') filters.push({ status: query.status });
    if (query.search?.trim()) {
      const contains = query.search.trim();
      filters.push({ OR: [
        { fullName: { contains, mode: 'insensitive' } }, { email: { contains, mode: 'insensitive' } },
        { circular: { titleEn: { contains, mode: 'insensitive' } } },
        { circular: { titleBn: { contains, mode: 'insensitive' } } },
      ] });
    }
    const where = { AND: filters };
    const [items, total, grouped] = await Promise.all([
      this.prisma.careerApplication.findMany({ where, select: applicationMetadata, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.careerApplication.count({ where }),
      this.prisma.careerApplication.groupBy({
        by: ['status'], _count: { _all: true },
        where: { circular: { kind }, ...(query.circularId ? { circularId: query.circularId } : {}) },
      }),
    ]);
    const summary = Object.fromEntries(grouped.map((item) => [item.status, item._count._all]));
    return { items, total, page, pageSize, summary };
  }

  async cv(id: string, kind: CircularKind = 'CAREER') {
    const row = await this.prisma.careerApplication.findFirst({ where: { id, circular: { kind } }, select: { cvData: true } });
    if (!row) throw new NotFoundException('Application not found.');
    return Buffer.from(row.cvData);
  }

  async status(id: string, dto: CareerApplicationStatusDto, kind: CircularKind = 'CAREER') {
    const exists = await this.prisma.careerApplication.findFirst({ where: { id, circular: { kind } }, select: { id: true } });
    if (!exists) throw new NotFoundException('Application not found.');
    return this.prisma.careerApplication.update({ where: { id }, data: { status: dto.status }, select: applicationMetadata });
  }

  async remove(id: string, kind: CircularKind = 'CAREER') {
    const exists = await this.prisma.careerApplication.findFirst({ where: { id, circular: { kind } }, select: { id: true } });
    if (!exists) throw new NotFoundException('Application not found.');
    await this.prisma.careerApplication.delete({ where: { id } });
    return { deleted: true };
  }
}
