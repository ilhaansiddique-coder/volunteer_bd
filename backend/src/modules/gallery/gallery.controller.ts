import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Put, Query, Req, Res, StreamableFile, UploadedFile, UploadedFiles, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import type { Request, Response } from 'express';
import { AdminGuard } from '../admin/admin.guard';
import { AlbumDto, AlbumUpdateDto, AlbumQueryDto, GalleryCategoryDto, GalleryCategoryUpdateDto, PhotoOrderDto, PhotoUpdateDto, ExternalVideoDto, VideoUploadDto, CompleteVideoDto, VideoListQueryDto } from './gallery.dto';
import { GalleryService, type UploadedPhoto } from './gallery.service';
import { GalleryVideoService } from './gallery-video.service';

@Controller()
export class GalleryController {
  constructor(private readonly gallery: GalleryService, private readonly videos: GalleryVideoService) {}
  @Get('home/gallery') home() { return this.gallery.list({}, false, true); }
  @Get('gallery-categories') categories() { return this.gallery.categories(); }
  @Get('albums') list(@Query() query: AlbumQueryDto) { return this.gallery.list(query); }
  @Get('albums/:slug') detail(@Param('slug') slug: string) { return this.gallery.detail(slug); }
  @Get('admin/videos') @UseGuards(AdminGuard)
  adminVideos(@Query() query: VideoListQueryDto) { return this.videos.list(query); }
  @Get('gallery-photos/:id') async photo(@Param('id') id: string, @Query('size') size?: string) {
    return new StreamableFile(await this.gallery.file(id, size === 'thumb', false), { type: 'image/webp' });
  }
  @Get('gallery-videos/:id')
  async video(@Param('id') id: string, @Req() req: Request, @Res() res: Response) {
    return this.streamVideo(id, req, res, false);
  }
  @Get('admin/gallery-videos/:id') @UseGuards(AdminGuard)
  async adminVideo(@Param('id') id: string, @Req() req: Request, @Res() res: Response) {
    return this.streamVideo(id, req, res, true);
  }
  private async streamVideo(id: string, req: Request, res: Response, admin: boolean) {
    const upload = await this.videos.streamInfo(id, admin);
    let start = 0, end = upload.size - 1;
    const range = req.headers.range;
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match || (!match[1] && !match[2])) { res.status(416).set('Content-Range', 'bytes */' + upload.size).end(); return; }
      if (!match[1]) start = Math.max(0, upload.size - Number(match[2]));
      else { start = Number(match[1]); if (match[2]) end = Math.min(end, Number(match[2])); }
      if (start > end || start >= upload.size) { res.status(416).set('Content-Range', 'bytes */' + upload.size).end(); return; }
      res.status(206).set('Content-Range', 'bytes ' + start + '-' + end + '/' + upload.size);
    }
    res.set({ 'Content-Type': upload.mime, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' });
    const stream = this.videos.stream(upload, start, end);
    stream.on('error', () => res.destroy());
    res.on('close', () => stream.destroy());
    stream.pipe(res);
  }
  @Get('admin/gallery-photos/:id') @UseGuards(AdminGuard)
  async adminPhoto(@Param('id') id: string, @Query('size') size?: string) {
    return new StreamableFile(await this.gallery.file(id, size === 'thumb', true), { type: 'image/webp' });
  }
  @Post('admin/gallery-categories') @UseGuards(AdminGuard)
  createCategory(@Body() dto: GalleryCategoryDto) { return this.gallery.saveCategory(dto); }
  @Patch('admin/gallery-categories/:id') @UseGuards(AdminGuard)
  updateCategory(@Param('id') id: string, @Body() dto: GalleryCategoryUpdateDto) { return this.gallery.saveCategory(dto, id); }
  @Delete('admin/gallery-categories/:id') @UseGuards(AdminGuard)
  deleteCategory(@Param('id') id: string) { return this.gallery.deleteCategory(id); }
  @Get('admin/albums') @UseGuards(AdminGuard)
  adminList(@Query() query: AlbumQueryDto) { return this.gallery.list(query, true); }
  @Get('admin/albums/:id') @UseGuards(AdminGuard)
  adminDetail(@Param('id') id: string) { return this.gallery.detail(id, true, true); }
  @Post('admin/albums') @UseGuards(AdminGuard)
  create(@Body() dto: AlbumDto) { return this.gallery.save(dto); }
  @Patch('admin/albums/:id') @UseGuards(AdminGuard)
  update(@Param('id') id: string, @Body() dto: AlbumUpdateDto) { return this.gallery.save(dto, id); }
  @Delete('admin/albums/:id') @UseGuards(AdminGuard)
  remove(@Param('id') id: string) { return this.gallery.deleteAlbum(id); }
  @Post('admin/albums/:id/videos') @UseGuards(AdminGuard)
  addVideo(@Param('id') id: string, @Body() dto: ExternalVideoDto) { return this.videos.addLink(id, dto); }
  @Post('admin/albums/:id/video-uploads') @UseGuards(AdminGuard)
  initVideo(@Param('id') id: string, @Body() dto: VideoUploadDto) { return this.videos.init(id, dto); }
  @Put('admin/albums/:id/video-uploads/:uploadId/parts/:index') @UseGuards(AdminGuard)
  @UseInterceptors(FileInterceptor('part', { limits: { fileSize: 5 * 1024 * 1024 } }))
  videoPart(@Param('id') id: string, @Param('uploadId') uploadId: string, @Param('index', ParseIntPipe) index: number, @UploadedFile() file?: UploadedPhoto) {
    return this.videos.chunk(id, uploadId, index, file);
  }
  @Post('admin/albums/:id/video-uploads/:uploadId/complete') @UseGuards(AdminGuard)
  completeVideo(@Param('id') id: string, @Param('uploadId') uploadId: string, @Body() dto: CompleteVideoDto) { return this.videos.complete(id, uploadId, dto); }
  @Delete('admin/albums/:id/video-uploads/:uploadId') @UseGuards(AdminGuard)
  cancelVideo(@Param('id') id: string, @Param('uploadId') uploadId: string) { return this.videos.cancel(id, uploadId); }
  @Post('admin/albums/:id/media/:mediaId/poster') @UseGuards(AdminGuard)
  @UseInterceptors(FileInterceptor('poster', { limits: { fileSize: 10 * 1024 * 1024 } }))
  poster(@Param('id') id: string, @Param('mediaId') mediaId: string, @UploadedFile() file?: UploadedPhoto) { return this.videos.poster(id, mediaId, file); }
  @Patch('admin/albums/:id/media/reorder') @UseGuards(AdminGuard)
  reorderMedia(@Param('id') id: string, @Body() dto: PhotoOrderDto) { return this.gallery.reorder(id, dto.ids); }
  @Post('admin/albums/:id/media/delete') @UseGuards(AdminGuard)
  deleteMedia(@Param('id') id: string, @Body() dto: PhotoOrderDto) { return this.gallery.deletePhotos(id, dto.ids); }
  @Patch('admin/albums/:id/media/:mediaId') @UseGuards(AdminGuard)
  async updateMedia(@Param('id') id: string, @Param('mediaId') mediaId: string, @Body() dto: PhotoUpdateDto) {
    if (dto.externalUrl !== undefined) await this.videos.updateLink(id, mediaId, dto.externalUrl);
    return this.gallery.updatePhoto(id, mediaId, dto);
  }
  @Delete('admin/albums/:id/media/:mediaId') @UseGuards(AdminGuard)
  deleteOneMedia(@Param('id') id: string, @Param('mediaId') mediaId: string) { return this.gallery.deletePhotos(id, [mediaId]); }
  @Post('admin/albums/:id/photos') @UseGuards(AdminGuard)
  @UseInterceptors(FilesInterceptor('photos', 20, { limits: { fileSize: 10 * 1024 * 1024, files: 20 } }))
  upload(@Param('id') id: string, @UploadedFiles() files: UploadedPhoto[]) { return this.gallery.upload(id, files); }
  @Patch('admin/albums/:id/photos/reorder') @UseGuards(AdminGuard)
  reorder(@Param('id') id: string, @Body() dto: PhotoOrderDto) { return this.gallery.reorder(id, dto.ids); }
  @Post('admin/albums/:id/photos/delete') @UseGuards(AdminGuard)
  deleteMany(@Param('id') id: string, @Body() dto: PhotoOrderDto) { return this.gallery.deletePhotos(id, dto.ids); }
  @Patch('admin/albums/:id/photos/:photoId') @UseGuards(AdminGuard)
  updatePhoto(@Param('id') id: string, @Param('photoId') photoId: string, @Body() dto: PhotoUpdateDto) { return this.gallery.updatePhoto(id, photoId, dto); }
  @Delete('admin/albums/:id/photos/:photoId') @UseGuards(AdminGuard)
  deletePhoto(@Param('id') id: string, @Param('photoId') photoId: string) { return this.gallery.deletePhotos(id, [photoId]); }
}
