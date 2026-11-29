import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuditService } from '../../database/audit.service';
import { PrismaService } from '../../database/prisma.service';
import type { AdminTokenPayload } from '../admin/admin.guard';
import type { LandingPageUpsertDto } from './landing.dto';

function isValidCoverPhoto(value?: string | null): boolean {
  if (!value) return true;
  if (value.startsWith('data:')) {
    return /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,/.test(value) && value.length <= 4_500_000;
  }
  return value.length <= 1000;
}

@Injectable()
export class LandingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  getPublished() {
    return this.prisma.landingPage.findMany({
      where: { published: true },
      orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async getBySlug(slug: string) {
    const page = await this.prisma.landingPage.findFirst({
      where: { slug, published: true },
    });
    if (!page) throw new NotFoundException('Landing page not found');
    return page;
  }

  adminList() {
    return this.prisma.landingPage.findMany({
      orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
      select: {
        id: true,
        slug: true,
        titleEn: true,
        titleBn: true,
        coverPhoto: true,
        published: true,
        order: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async adminGet(id: string) {
    const page = await this.prisma.landingPage.findUnique({ where: { id } });
    if (!page) throw new NotFoundException('Landing page not found');
    return page;
  }

  async adminCreate(dto: LandingPageUpsertDto, actor?: AdminTokenPayload) {
    if (dto.coverPhoto && !isValidCoverPhoto(dto.coverPhoto)) {
      throw new BadRequestException('coverPhoto must be a URL/path or PNG/JPEG/WebP/SVG data URL');
    }
    try {
      const page = await this.prisma.landingPage.create({
        data: {
          slug: dto.slug,
          titleEn: dto.titleEn,
          titleBn: dto.titleBn,
          subtitleEn: dto.subtitleEn,
          subtitleBn: dto.subtitleBn,
          coverPhoto: dto.coverPhoto,
          sections: dto.sections as Prisma.InputJsonValue | undefined,
          published: dto.published ?? true,
          order: dto.order ?? 0,
        },
      });
      await this.auditService.log(actor, {
        action: 'LANDING_CREATE',
        targetType: 'LandingPage',
        targetId: page.slug,
        summary: `Created landing page "${page.titleEn}" (/${page.slug})`,
      });
      return { success: true, id: page.id, slug: page.slug };
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') {
        throw new ConflictException('A landing page with this slug already exists');
      }
      throw error;
    }
  }

  async adminDuplicate(id: string, actor?: AdminTokenPayload) {
    const existing = await this.prisma.landingPage.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Landing page not found');

    let nextSlug = `${existing.slug}-copy`;
    let suffix = 2;
    while (await this.prisma.landingPage.findUnique({ where: { slug: nextSlug } })) {
      nextSlug = `${existing.slug}-copy-${suffix++}`;
    }

    const page = await this.prisma.landingPage.create({
      data: {
        slug: nextSlug,
        titleEn: `${existing.titleEn} (Copy)`,
        titleBn: existing.titleBn ? `${existing.titleBn} (কপি)` : null,
        subtitleEn: existing.subtitleEn,
        subtitleBn: existing.subtitleBn,
        coverPhoto: existing.coverPhoto,
        sections: (existing.sections as Prisma.InputJsonValue | undefined) ?? undefined,
        published: false,
        order: existing.order + 1,
      },
    });
    await this.auditService.log(actor, {
      action: 'LANDING_CREATE',
      targetType: 'LandingPage',
      targetId: page.slug,
      summary: `Duplicated landing page "${existing.slug}" as "${page.slug}"`,
    });
    return { success: true, id: page.id, slug: page.slug };
  }

  async adminUpdate(id: string, dto: LandingPageUpsertDto, actor?: AdminTokenPayload) {
    const existing = await this.prisma.landingPage.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Landing page not found');
    if (dto.coverPhoto && !isValidCoverPhoto(dto.coverPhoto)) {
      throw new BadRequestException('coverPhoto must be a URL/path or PNG/JPEG/WebP/SVG data URL');
    }
    try {
      const page = await this.prisma.landingPage.update({
        where: { id },
        data: {
          slug: dto.slug,
          titleEn: dto.titleEn,
          titleBn: dto.titleBn,
          subtitleEn: dto.subtitleEn,
          subtitleBn: dto.subtitleBn,
          coverPhoto: dto.coverPhoto,
          sections: dto.sections as Prisma.InputJsonValue | undefined,
          published: dto.published ?? existing.published,
          order: dto.order ?? existing.order,
        },
      });
      await this.auditService.log(actor, {
        action: 'LANDING_UPDATE',
        targetType: 'LandingPage',
        targetId: page.slug,
        summary: `Updated landing page "${page.titleEn}" (/${page.slug})`,
      });
      return { success: true, id: page.id, slug: page.slug };
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') {
        throw new ConflictException('A landing page with this slug already exists');
      }
      throw error;
    }
  }

  async adminRemove(id: string, actor?: AdminTokenPayload) {
    const existing = await this.prisma.landingPage.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Landing page not found');
    await this.prisma.landingPage.delete({ where: { id } });
    await this.auditService.log(actor, {
      action: 'LANDING_DELETE',
      targetType: 'LandingPage',
      targetId: existing.slug,
      summary: `Deleted landing page "${existing.titleEn}" (/${existing.slug})`,
    });
    return { success: true };
  }
}
