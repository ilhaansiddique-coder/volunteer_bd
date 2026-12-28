import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

interface ListOptions {
  featured?: boolean;
  limit?: number;
  search?: string;
}

@Injectable()
export class CmsService {
  constructor(private readonly prisma: PrismaService) {}

  async getActivities(options: ListOptions = {}) {
    return this.prisma.activity.findMany({
      where: {
        published: true,
        ...(options.featured ? { featured: true } : {}),
      },
      orderBy: [{ featured: 'desc' }, { order: 'asc' }],
      take: options.limit,
    });
  }

  async getActivityBySlug(slug: string) {
    const activity = await this.prisma.activity.findFirst({
      where: { slug, published: true },
    });
    if (!activity) return null;

    const [registrations, confirmedDonations] = await Promise.all([
      this.prisma.registration.findMany({
        where: {
          OR: [{ activityId: activity.id }, { slug: activity.slug }],
          status: { not: 'REJECTED' },
        },
        select: { tierId: true, status: true, isWaitlisted: true, totalAmount: true },
      }),
      this.prisma.donation.findMany({
        where: { activityId: activity.id, status: 'CONFIRMED' },
        select: { amount: true },
      }),
    ]);

    const tierCounts: Record<string, number> = {};
    let registeredCount = 0;
    let waitlistedCount = 0;
    let confirmedRegistrationsTotal = 0;

    for (const r of registrations) {
      if (r.isWaitlisted || r.status === 'WAITLISTED') {
        waitlistedCount += 1;
      } else {
        registeredCount += 1;
        if (r.tierId) {
          tierCounts[r.tierId] = (tierCounts[r.tierId] || 0) + 1;
        }
      }
      if (r.status === 'APPROVED' && r.totalAmount != null) {
        confirmedRegistrationsTotal += Number(r.totalAmount);
      }
    }

    const confirmedDonationsTotal = confirmedDonations.reduce((acc, d) => acc + Number(d.amount || 0), 0);
    const seedRaised = Number(activity.raisedAmount || 0);

    return {
      ...activity,
      stats: {
        registeredCount,
        waitlistedCount,
        tierCounts,
        confirmedDonationsTotal,
        confirmedRegistrationsTotal,
        totalRaised: seedRaised + confirmedDonationsTotal + confirmedRegistrationsTotal,
      },
    };
  }

  async getBlogs(options: ListOptions = {}) {
    return this.prisma.blogPost.findMany({
      where: {
        published: true,
        ...(options.search
          ? {
              OR: [
                { titleEn: { contains: options.search, mode: 'insensitive' } },
                { excerptEn: { contains: options.search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { publishedAt: 'desc' },
      take: options.limit,
    });
  }

  async getBlogBySlug(slug: string) {
    return this.prisma.blogPost.findFirst({
      where: { slug, published: true },
    });
  }

  async getGallery(category?: string) {
    const categories = await this.prisma.galleryImage.findMany({
      where: { published: true },
      select: { category: true },
      distinct: ['category'],
      orderBy: { category: 'asc' },
    });
    const images = await this.prisma.galleryImage.findMany({
      where: { published: true, ...(category ? { category } : {}) },
      orderBy: { order: 'asc' },
    });
    return { categories: categories.map((c) => c.category), images };
  }

  async getNotices() {
    return this.prisma.notice.findMany({
      where: { published: true, status: 'PUBLISHED', publishedAt: { lte: new Date() }, OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
      select: { id: true, titleEn: true, titleBn: true, contentEn: true, contentBn: true, publishedAt: true, style: true },
      orderBy: { publishedAt: 'desc' },
    });
  }

  async getNotice(id: string) {
    return this.prisma.notice.findFirst({
      where: { id, published: true, status: 'PUBLISHED', publishedAt: { lte: new Date() }, OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
      select: { id: true, titleEn: true, titleBn: true, contentEn: true, contentBn: true, publishedAt: true, style: true },
    });
  }
}
