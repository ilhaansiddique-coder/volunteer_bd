import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { ProductType } from '@prisma/client';
import { DEFAULT_PAYMENT_ACCOUNTS } from '../../common/payment-accounts';

@Injectable()
export class SiteService {
  constructor(private readonly prisma: PrismaService) {}

  async getSettingsMap(): Promise<Record<string, unknown>> {
    const rows = await this.prisma.siteSetting.findMany();
    const map: Record<string, unknown> = {};
    for (const row of rows) {
      map[row.key] = row.value;
    }
    if (!Array.isArray(map['paymentAccounts']) || map['paymentAccounts'].length === 0) {
      map['paymentAccounts'] = DEFAULT_PAYMENT_ACCOUNTS;
    }
    return map;
  }

  async getHero() {
    return this.prisma.hero.findFirst({
      where: { enabled: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  async getAbout() {
    return this.prisma.aboutSection.findFirst({ where: { enabled: true } });
  }

  async getLeadershipMessages() {
    return this.prisma.leadershipMessage.findMany({
      where: { enabled: true },
      orderBy: [{ order: 'asc' }, { role: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async getFunds() {
    return this.prisma.fund.findMany({
      where: { enabled: true },
      orderBy: { order: 'asc' },
    });
  }

  async getVideos() {
    return this.prisma.homeVideo.findMany({
      where: { enabled: true },
      orderBy: { order: 'asc' },
    });
  }

  async getSliders() {
    return this.prisma.homeSlider.findMany({
      where: { enabled: true },
      orderBy: { order: 'asc' },
    });
  }

  async getInstitutions() {
    return this.prisma.institution.findMany({
      where: { enabled: true },
      orderBy: { order: 'asc' },
    });
  }

  async getProducts(type?: string) {
    const where =
      type && Object.values(ProductType).includes(type as ProductType)
        ? { type: type as ProductType, published: true }
        : { published: true };
    return this.prisma.product.findMany({ where, orderBy: { order: 'asc' } });
  }

  async getFaqs() {
    return this.prisma.faq.findMany({
      where: { published: true },
      orderBy: { order: 'asc' },
    });
  }

  async getZakatNisab() {
    const settings = await this.getSettingsMap();
    return settings['zakatNisab'] ?? null;
  }

  async getSiteBag() {
    const [
      settings,
      hero,
      about,
      leadershipMessages,
      funds,
      videos,
      sliders,
      institutions,
      products,
      faqs,
    ] = await Promise.all([
      this.getSettingsMap(),
      this.getHero(),
      this.getAbout(),
      this.getLeadershipMessages(),
      this.getFunds(),
      this.getVideos(),
      this.getSliders(),
      this.getInstitutions(),
      this.getProducts(),
      this.getFaqs(),
    ]);
    return {
      settings,
      hero,
      about,
      leadershipMessages,
      funds,
      videos,
      sliders,
      institutions,
      products,
      faqs,
    };
  }
}