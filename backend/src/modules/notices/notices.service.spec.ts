import { PrismaService } from '../../database/prisma.service';
import { NoticeCategoriesService } from './notice-categories.service';
import { NoticesService } from './notices.service';

describe('notice publication status', () => {
  it.each([
    ['PUBLISHED', true],
    ['DRAFT', false],
    ['ARCHIVED', false],
  ])('stores %s with the corresponding publication flag', async (status, published) => {
    const update = jest.fn().mockResolvedValue({ status, published });
    const prisma = { notice: {
      findFirst: jest.fn().mockResolvedValue({ id: 'notice-1', category: 'ANNOUNCEMENT',
        publishedAt: new Date('2026-01-01T00:00:00Z'), expiresAt: null }),
      update,
    } } as unknown as PrismaService;
    const service = new NoticesService(prisma, {} as NoticeCategoriesService);
    await service.update('notice-1', { status });
    expect(update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'notice-1' }, data: expect.objectContaining({ status, published }),
    }));
  });
});
