import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Readable } from 'node:stream';
import { PrismaService } from '../../database/prisma.service';
import { photoFields, type ImagePipeline, type UploadedPhoto } from './gallery.service';
import { type CompleteVideoDto, type ExternalVideoDto, type VideoUploadDto, type VideoListQueryDto } from './gallery.dto';

const CHUNK_SIZE = 5 * 1024 * 1024;
const MAX_VIDEO_SIZE = 256 * 1024 * 1024;
function videoLink(value: string) {
  let url: URL;
  try { url = new URL(value); } catch { throw new BadRequestException('Enter a valid video URL.'); }
  if (url.protocol !== 'https:') throw new BadRequestException('Use an HTTPS video URL.');
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  let sourceType = 'EXTERNAL_URL', posterUrl: string | undefined;
  if (['youtube.com', 'm.youtube.com', 'youtu.be'].includes(host)) {
    const parts = url.pathname.split('/').filter(Boolean);
    const id = host === 'youtu.be' ? parts[0] : url.searchParams.get('v') || (['shorts', 'embed', 'live'].includes(parts[0]) ? parts[1] : '');
    if (!id || !/^[\w-]{11}$/.test(id)) throw new BadRequestException('Enter a valid YouTube video link.');
    sourceType = 'YOUTUBE'; posterUrl = 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg';
  } else if (['vimeo.com', 'player.vimeo.com'].includes(host)) {
    if (!url.pathname.split('/').some(p => /^\d+$/.test(p))) throw new BadRequestException('Enter a valid Vimeo video link.');
    sourceType = 'VIMEO';
  }
  return { externalUrl: url.toString(), sourceType, posterUrl };
}
async function videoMetadata(value: string) {
  const link = videoLink(value);
  if (link.sourceType === 'VIMEO') {
    try {
      const endpoint = new URL('https://vimeo.com/api/oembed.json');
      endpoint.searchParams.set('url', link.externalUrl);
      const response = await fetch(endpoint, { signal: AbortSignal.timeout(4000) });
      if (response.ok) {
        const data = await response.json() as { thumbnail_url?: string };
        if (data.thumbnail_url?.startsWith('https://')) link.posterUrl = data.thumbnail_url;
      }
    } catch {}
  }
  return link;
}

@Injectable()
export class GalleryVideoService {
  constructor(private readonly db: PrismaService) {}
  async list(query: VideoListQueryDto) {
    const page = query.page ?? 1, limit = 12, search = query.search?.trim();
    const where: import('@prisma/client').Prisma.GalleryPhotoWhereInput = {
      mediaType: 'VIDEO', ...(query.albumId ? { albumId: query.albumId } : {}),
      ...(search ? { OR: [
        { caption: { contains: search, mode: 'insensitive' } },
        { album: { titleEn: { contains: search, mode: 'insensitive' } } },
        { album: { titleBn: { contains: search, mode: 'insensitive' } } },
      ] } : {}),
    };
    const [items, total] = await Promise.all([
      this.db.galleryPhoto.findMany({ where, select: { ...photoFields, album: { select: { id: true, titleEn: true, titleBn: true, status: true, coverPhotoId: true } } },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * limit, take: limit }),
      this.db.galleryPhoto.count({ where }),
    ]);
    return { items, total, page, limit };
  }
  private async lockAlbum(tx: import('@prisma/client').Prisma.TransactionClient, id: string) {
    await tx.$queryRaw`SELECT "id" FROM "GalleryAlbum" WHERE "id" = ${id} FOR UPDATE`;
    const album = await tx.galleryAlbum.findUnique({ where: { id }, select: { coverPhotoId: true } });
    if (!album) throw new NotFoundException('Album not found.');
    const last = await tx.galleryPhoto.aggregate({ where: { albumId: id }, _max: { sortOrder: true } });
    return { album, next: (last._max.sortOrder ?? -1) + 1 };
  }
  async addLink(id: string, dto: ExternalVideoDto) {
    const link = await videoMetadata(dto.url);
    return this.db.$transaction(async tx => {
      const { album, next } = await this.lockAlbum(tx, id);
      const media = await tx.galleryPhoto.create({ data: { albumId: id, mediaType: 'VIDEO', ...link, caption: dto.caption, sortOrder: next }, select: photoFields });
      if (!album.coverPhotoId) await tx.galleryAlbum.update({ where: { id }, data: { coverPhotoId: media.id } });
      return media;
    });
  }
  async updateLink(albumId: string, mediaId: string, url: string) {
    const media = await this.db.galleryPhoto.findFirst({ where: { id: mediaId, albumId, mediaType: 'VIDEO' }, select: { videoUploadId: true } });
    if (!media || media.videoUploadId) throw new BadRequestException('Choose an external video.');
    const link = await videoMetadata(url);
    return this.db.galleryPhoto.update({ where: { id: mediaId }, data: { ...link, posterUrl: link.posterUrl ?? null }, select: photoFields });
  }
  async init(id: string, dto: VideoUploadDto) {
    if (!['video/mp4', 'video/webm'].includes(dto.mime) || dto.size > MAX_VIDEO_SIZE)
      throw new BadRequestException('Choose an MP4 or WebM video up to 256 MB.');
    if (!await this.db.galleryAlbum.findUnique({ where: { id }, select: { id: true } })) throw new NotFoundException('Album not found.');
    await this.db.galleryVideoUpload.deleteMany({ where: { completed: false, createdAt: { lt: new Date(Date.now() - 86400000) } } });
    return this.db.galleryVideoUpload.create({ data: { albumId: id, mime: dto.mime, size: dto.size, chunkSize: CHUNK_SIZE } });
  }
  async chunk(albumId: string, uploadId: string, index: number, file?: UploadedPhoto) {
    const upload = await this.db.galleryVideoUpload.findFirst({ where: { id: uploadId, albumId, completed: false } });
    if (!upload) throw new NotFoundException('Upload not found.');
    const count = Math.ceil(upload.size / upload.chunkSize);
    const expected = index === count - 1 ? upload.size - index * upload.chunkSize : upload.chunkSize;
    if (!Number.isInteger(index) || index < 0 || index >= count || !file || file.size !== expected)
      throw new BadRequestException('Invalid video part.');
    await this.db.galleryVideoChunk.upsert({ where: { uploadId_index: { uploadId, index } },
      create: { uploadId, index, data: Uint8Array.from(file.buffer) }, update: { data: Uint8Array.from(file.buffer) } });
    return { received: true };
  }
  async complete(albumId: string, uploadId: string, dto: CompleteVideoDto) {
    return this.db.$transaction(async tx => {
      const { album, next } = await this.lockAlbum(tx, albumId);
      const upload = await tx.galleryVideoUpload.findFirst({ where: { id: uploadId, albumId, completed: false } });
      if (!upload) throw new NotFoundException('Upload not found.');
      const count = await tx.galleryVideoChunk.count({ where: { uploadId } });
      if (count !== Math.ceil(upload.size / upload.chunkSize)) throw new BadRequestException('Some video parts are missing.');
      const media = await tx.galleryPhoto.create({ data: { albumId, mediaType: 'VIDEO', sourceType: 'UPLOAD', videoUploadId: uploadId,
        caption: dto.caption, durationSeconds: dto.durationSeconds, sizeBytes: upload.size, sortOrder: next }, select: photoFields });
      await tx.galleryVideoUpload.update({ where: { id: uploadId }, data: { completed: true } });
      if (!album.coverPhotoId) await tx.galleryAlbum.update({ where: { id: albumId }, data: { coverPhotoId: media.id } });
      return media;
    });
  }
  async cancel(albumId: string, uploadId: string) {
    await this.db.galleryVideoUpload.deleteMany({ where: { id: uploadId, albumId, completed: false } });
    return { deleted: true };
  }
  async poster(albumId: string, mediaId: string, file?: UploadedPhoto) {
    if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype) || file.size > 10 * 1024 * 1024)
      throw new BadRequestException('Choose a JPG, PNG or WebP poster up to 10 MB.');
    const media = await this.db.galleryPhoto.findFirst({ where: { id: mediaId, albumId, mediaType: 'VIDEO' } });
    if (!media) throw new NotFoundException('Video not found.');
    const sharp = require('sharp') as (input: Buffer) => ImagePipeline;
    try {
      const image = sharp(file.buffer).rotate();
      const main = await image.clone().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
      const thumb = await image.clone().resize(400, 400, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 75 }).toBuffer();
      return await this.db.galleryPhoto.update({ where: { id: mediaId }, data: { imageData: Uint8Array.from(main.data), thumbData: Uint8Array.from(thumb),
        hasPoster: true, width: main.info.width, height: main.info.height }, select: photoFields });
    } catch { throw new BadRequestException('Could not process the poster.'); }
  }
  async streamInfo(id: string, admin = false) {
    const media = await this.db.galleryPhoto.findFirst({ where: { id, mediaType: 'VIDEO', ...(!admin ? { album: { status: 'PUBLISHED' } } : {}) },
      select: { videoUpload: { select: { id: true, mime: true, size: true, chunkSize: true, completed: true } } } });
    if (!media?.videoUpload?.completed) throw new NotFoundException('Video not found.');
    return media.videoUpload;
  }
  stream(upload: { id: string; chunkSize: number }, start: number, end: number) {
    const db = this.db;
    return Readable.from((async function* () {
      for (let i = Math.floor(start / upload.chunkSize); i <= Math.floor(end / upload.chunkSize); i++) {
        const part = await db.galleryVideoChunk.findUnique({ where: { uploadId_index: { uploadId: upload.id, index: i } }, select: { data: true } });
        if (!part) throw new Error('Video part missing.');
        const offset = i * upload.chunkSize;
        yield Buffer.from(part.data).subarray(Math.max(0, start - offset), Math.min(part.data.length, end - offset + 1));
      }
    })());
  }
}
