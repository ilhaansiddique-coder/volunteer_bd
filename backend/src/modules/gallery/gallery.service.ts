import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { AlbumDto, AlbumUpdateDto, AlbumQueryDto, GalleryCategoryDto, GalleryCategoryUpdateDto, PhotoUpdateDto } from './gallery.dto';

export type UploadedPhoto = { buffer: Buffer; mimetype: string; size: number };
export type ImagePipeline = {
  rotate(): ImagePipeline; clone(): ImagePipeline;
  resize(width: number, height?: number, options?: { fit: string; withoutEnlargement: boolean }): ImagePipeline;
  webp(options: { quality: number }): ImagePipeline;
  toBuffer(): Promise<Buffer>;
  toBuffer(options: { resolveWithObject: true }): Promise<{ data: Buffer; info: { width: number; height: number } }>;
};
export const photoFields = { id: true, albumId: true, caption: true, legacyUrl: true, width: true, height: true, sizeBytes: true, sortOrder: true,
  mediaType: true, sourceType: true, externalUrl: true, posterUrl: true, hasPoster: true, durationSeconds: true } satisfies Prisma.GalleryPhotoSelect;
const albumFields = {
  id: true, titleEn: true, titleBn: true, descriptionEn: true, descriptionBn: true, slug: true, eventDate: true,
  categoryId: true, category: true, coverPhotoId: true, featured: true, status: true, sortOrder: true,
  _count: { select: { photos: true } },
} satisfies Prisma.GalleryAlbumSelect;
const slugBase = (text: string) => text.toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 180) || 'album';

@Injectable()
export class GalleryService {
  constructor(private readonly db: PrismaService) {}
  private async slug(text: string, category = false) {
    const base = slugBase(text);
    let candidate = base, n = 1;
    while (category ? await this.db.galleryCategory.findUnique({ where: { slug: candidate } })
      : await this.db.galleryAlbum.findUnique({ where: { slug: candidate } })) candidate = base + '-' + (++n);
    return candidate;
  }
  async categories() { return this.db.galleryCategory.findMany({ orderBy: { nameEn: 'asc' } }); }
  private async withCovers<T extends { coverPhotoId: string | null }>(items: T[]) {
    const ids = items.flatMap(a => a.coverPhotoId ? [a.coverPhotoId] : []);
    const photos = await this.db.galleryPhoto.findMany({ where: { id: { in: ids } }, select: photoFields });
    const covers = new Map(photos.map(p => [p.id, p]));
    return items.map(a => ({ ...a, cover: a.coverPhotoId ? covers.get(a.coverPhotoId) ?? null : null }));
  }
  private async withCounts<T extends { id: string }>(items: T[]) {
    const counts = await this.db.galleryPhoto.groupBy({ by: ['albumId', 'mediaType'], where: { albumId: { in: items.map(a => a.id) } }, _count: { _all: true } });
    return items.map(a => ({ ...a, photoCount: counts.find(c => c.albumId === a.id && c.mediaType === 'PHOTO')?._count._all ?? 0,
      videoCount: counts.find(c => c.albumId === a.id && c.mediaType === 'VIDEO')?._count._all ?? 0 }));
  }
  async saveCategory(dto: GalleryCategoryDto | GalleryCategoryUpdateDto, id?: string) {
    if (id && !await this.db.galleryCategory.findUnique({ where: { id } })) throw new NotFoundException('Category not found.');
    const data = { ...(dto.nameEn !== undefined ? { nameEn: dto.nameEn.trim() } : {}), ...(dto.nameBn !== undefined ? { nameBn: dto.nameBn.trim() || null } : {}) };
    if (data.nameEn !== undefined && data.nameEn.length < 2) throw new BadRequestException('Enter a category name.');
    return id ? this.db.galleryCategory.update({ where: { id }, data }) :
      this.db.galleryCategory.create({ data: { ...data, nameEn: data.nameEn!, slug: await this.slug(data.nameEn!, true) } });
  }
  async deleteCategory(id: string) {
    if (!await this.db.galleryCategory.findUnique({ where: { id } })) throw new NotFoundException('Category not found.');
    await this.db.galleryCategory.delete({ where: { id } }); return { deleted: true };
  }
  async list(query: AlbumQueryDto, admin = false, home = false) {
    const page = query.page ?? 1, limit = home ? 6 : Math.min(query.limit ?? 12, 50);
    const where: Prisma.GalleryAlbumWhereInput = {
      ...(!admin ? { status: 'PUBLISHED' } : {}),
      ...(home ? { featured: true } : {}),
      ...(query.category && query.category !== 'all' ? { categoryId: query.category } : {}),
      ...(query.type && query.type !== 'all' ? { photos: { some: { mediaType: query.type === 'video' ? 'VIDEO' : 'PHOTO' } } } : {}),
      ...(query.search?.trim() ? { OR: [
        { titleEn: { contains: query.search.trim(), mode: 'insensitive' } },
        { titleBn: { contains: query.search.trim(), mode: 'insensitive' } },
        { descriptionEn: { contains: query.search.trim(), mode: 'insensitive' } },
        { descriptionBn: { contains: query.search.trim(), mode: 'insensitive' } },
      ] } : {}),
    };
    const orderBy: Prisma.GalleryAlbumOrderByWithRelationInput[] = home || query.sort === 'order'
      ? [{ featured: 'desc' }, { sortOrder: 'asc' }, { eventDate: { sort: 'desc', nulls: 'last' } }, { id: 'asc' }]
      : [{ eventDate: { sort: query.sort === 'date_asc' ? 'asc' : 'desc', nulls: 'last' } }, { createdAt: 'desc' }];
    const [items, total, categories] = await Promise.all([
      this.db.galleryAlbum.findMany({ where, select: albumFields, orderBy, skip: (page - 1) * limit, take: limit }),
      this.db.galleryAlbum.count({ where }), this.categories(),
    ]);
    if (home && items.length < 6) {
      const extra = await this.db.galleryAlbum.findMany({ where: { status: 'PUBLISHED', id: { notIn: items.map(x => x.id) } },
        select: albumFields, orderBy: [{ eventDate: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }], take: 6 - items.length });
      return { items: await this.withCounts(await this.withCovers([...items, ...extra])), total, page, limit, categories };
    }
    return { items: await this.withCounts(await this.withCovers(items)), total, page, limit, categories };
  }
  async detail(key: string, admin = false, byId = false) {
    const album = await this.db.galleryAlbum.findFirst({
      where: { ...(byId ? { id: key } : { slug: key }), ...(!admin ? { status: 'PUBLISHED' } : {}) },
      select: { ...albumFields, photos: { select: photoFields, orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] } },
    });
    if (!album) throw new NotFoundException('Album not found.');
    return { ...album, photoCount: album.photos.filter(p => p.mediaType === 'PHOTO').length,
      videoCount: album.photos.filter(p => p.mediaType === 'VIDEO').length };
  }
  async save(dto: AlbumDto | AlbumUpdateDto, id?: string) {
    if (id) await this.detail(id, true, true);
    if (dto.categoryId && !await this.db.galleryCategory.findUnique({ where: { id: dto.categoryId } }))
      throw new BadRequestException('Choose an existing category.');
    const { eventDate, categoryId, ...fields } = dto;
    const data = { ...fields, ...(eventDate !== undefined ? { eventDate: eventDate ? new Date(eventDate) : null } : {}),
      ...(categoryId !== undefined ? { categoryId: categoryId || null } : {}) };
    if (id) return this.db.galleryAlbum.update({ where: { id }, data, select: albumFields });
    const title = dto.titleEn?.trim();
    if (!title || title.length < 2) throw new BadRequestException('Enter an album title.');
    return this.db.galleryAlbum.create({ data: { ...data, titleEn: title, slug: await this.slug(title) }, select: albumFields });
  }
  async deleteAlbum(id: string) {
    await this.detail(id, true, true);
    await this.db.galleryAlbum.delete({ where: { id } }); return { deleted: true };
  }
  async upload(id: string, files: UploadedPhoto[]) {
    await this.detail(id, true, true);
    if (!files?.length || files.length > 20) throw new BadRequestException('Choose 1–20 photos.');
    const sharp = require('sharp') as (input: Buffer) => ImagePipeline;
    const processed: { imageData: Uint8Array<ArrayBuffer>; thumbData: Uint8Array<ArrayBuffer>; width: number; height: number; sizeBytes: number }[] = [];
    for (const file of files) {
      if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.mimetype) || file.size > 10 * 1024 * 1024)
        throw new BadRequestException('Choose JPG, PNG, WebP or AVIF photos up to 10 MB each.');
      try {
        const image = sharp(file.buffer).rotate();
        const main = await image.clone().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
        const thumb = await image.clone().resize(400, 400, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 75 }).toBuffer();
        processed.push({ imageData: Uint8Array.from(main.data), thumbData: Uint8Array.from(thumb), width: main.info.width,
          height: main.info.height, sizeBytes: main.data.length });
      } catch { throw new BadRequestException('A photo could not be processed.'); }
    }
    return this.db.$transaction(async tx => {
      await tx.$queryRaw`SELECT "id" FROM "GalleryAlbum" WHERE "id" = ${id} FOR UPDATE`;
      const album = await tx.galleryAlbum.findUnique({ where: { id }, select: { coverPhotoId: true } });
      if (!album) throw new NotFoundException('Album not found.');
      const last = await tx.galleryPhoto.aggregate({ where: { albumId: id }, _max: { sortOrder: true } });
      const start = (last._max.sortOrder ?? -1) + 1;
      const added = [];
      for (const [index, photo] of processed.entries()) added.push(await tx.galleryPhoto.create({
        data: { ...photo, albumId: id, sortOrder: start + index }, select: photoFields,
      }));
      if (!album.coverPhotoId && added[0]) await tx.galleryAlbum.update({ where: { id }, data: { coverPhotoId: added[0].id } });
      return { photos: added };
    });
  }
  async updatePhoto(id: string, photoId: string, dto: PhotoUpdateDto) {
    if (!await this.db.galleryPhoto.findFirst({ where: { id: photoId, albumId: id } })) throw new NotFoundException('Photo not found.');
    return this.db.$transaction(async tx => {
      if (dto.cover) await tx.galleryAlbum.update({ where: { id }, data: { coverPhotoId: photoId } });
      return tx.galleryPhoto.update({ where: { id: photoId }, data: { ...(dto.caption !== undefined ? { caption: dto.caption } : {}) }, select: photoFields });
    });
  }
  async reorder(id: string, ids: string[]) {
    const album = await this.detail(id, true, true);
    if (ids.length !== album.photos.length || new Set(ids).size !== ids.length || ids.some(p => !album.photos.some(x => x.id === p)))
      throw new BadRequestException('Provide every photo in the album once.');
    await this.db.$transaction(ids.map((photoId, index) => this.db.galleryPhoto.update({ where: { id: photoId }, data: { sortOrder: index } })));
    return { updated: true };
  }
  async deletePhotos(id: string, ids: string[]) {
    const album = await this.detail(id, true, true);
    if (!ids.length || ids.some(p => !album.photos.some(x => x.id === p))) throw new BadRequestException('Choose photos in this album.');
    await this.db.$transaction(async tx => {
      const uploads = await tx.galleryPhoto.findMany({ where: { albumId: id, id: { in: ids } }, select: { videoUploadId: true } });
      await tx.galleryPhoto.deleteMany({ where: { albumId: id, id: { in: ids } } });
      const uploadIds = uploads.flatMap(p => p.videoUploadId ? [p.videoUploadId] : []);
      if (uploadIds.length) await tx.galleryVideoUpload.deleteMany({ where: { id: { in: uploadIds } } });
      if (album.coverPhotoId && ids.includes(album.coverPhotoId)) {
        const next = album.photos.find(p => !ids.includes(p.id));
        await tx.galleryAlbum.update({ where: { id }, data: { coverPhotoId: next?.id ?? null } });
      }
    });
    return { deleted: true };
  }
  async file(id: string, thumb: boolean, admin: boolean) {
    const photo = await this.db.galleryPhoto.findFirst({ where: { id, ...(!admin ? { album: { status: 'PUBLISHED' } } : {}) },
      select: { imageData: true, thumbData: true, legacyUrl: true } });
    const data = thumb ? photo?.thumbData || photo?.imageData : photo?.imageData;
    if (!data) throw new NotFoundException('Photo file not found.');
    return Buffer.from(data);
  }
}
