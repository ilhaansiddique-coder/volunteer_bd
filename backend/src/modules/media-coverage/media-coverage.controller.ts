import { Body, Controller, Delete, Get, Param, Patch, Post, Query, StreamableFile, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AdminGuard } from '../admin/admin.guard';
import { MediaCoverageDto, MediaCoverageQueryDto, MediaCoverageUpdateDto, MediaSourceDto, MediaSourceUpdateDto, MediaTypeDto, MediaTypeUpdateDto } from './media-coverage.dto';
import { MediaCoverageService, type LogoFile } from './media-coverage.service';

const LogoUpload = () => UseInterceptors(FileInterceptor('logo', { limits: { fileSize: 2 * 1024 * 1024 } }));

@Controller()
export class MediaCoverageController {
  constructor(private readonly media: MediaCoverageService) {}

  @Get('media-types') types() { return this.media.types(); }
  @Post('admin/media-types') @UseGuards(AdminGuard)
  createType(@Body() dto: MediaTypeDto) { return this.media.saveType(dto); }
  @Patch('admin/media-types/:id') @UseGuards(AdminGuard)
  updateType(@Param('id') id: string, @Body() dto: MediaTypeUpdateDto) { return this.media.saveType(dto, id); }
  @Delete('admin/media-types/:id') @UseGuards(AdminGuard)
  deleteType(@Param('id') id: string) { return this.media.removeType(id); }

  @Get('media-coverage') list(@Query() query: MediaCoverageQueryDto) { return this.media.list(query); }
  @Get('media-coverage/:id/logo') async logo(@Param('id') id: string) {
    const file = await this.media.logoFile(id, false, false);
    return new StreamableFile(file.data, { type: file.type, disposition: 'inline' });
  }
  @Get('media-coverage/:id') get(@Param('id') id: string) { return this.media.get(id); }

  @Get('admin/media-coverage') @UseGuards(AdminGuard)
  adminList(@Query() query: MediaCoverageQueryDto) { return this.media.list(query, true); }
  @Get('admin/media-coverage/:id/logo') @UseGuards(AdminGuard)
  async adminLogo(@Param('id') id: string) {
    const file = await this.media.logoFile(id, false, true);
    return new StreamableFile(file.data, { type: file.type, disposition: 'inline' });
  }
  @Get('admin/media-coverage/:id') @UseGuards(AdminGuard)
  adminGet(@Param('id') id: string) { return this.media.get(id, true); }
  @Post('media-coverage') @UseGuards(AdminGuard) @LogoUpload()
  create(@Body() dto: MediaCoverageDto, @UploadedFile() file?: LogoFile) { return this.media.save(dto, file); }
  @Patch('media-coverage/:id') @UseGuards(AdminGuard) @LogoUpload()
  update(@Param('id') id: string, @Body() dto: MediaCoverageUpdateDto, @UploadedFile() file?: LogoFile) { return this.media.save(dto, file, id); }
  @Delete('media-coverage/:id') @UseGuards(AdminGuard)
  remove(@Param('id') id: string) { return this.media.remove(id); }

  @Get('admin/media-sources') @UseGuards(AdminGuard)
  sources() { return this.media.sources(); }
  @Get('admin/media-sources/:id/logo') @UseGuards(AdminGuard)
  async sourceLogo(@Param('id') id: string) {
    const file = await this.media.logoFile(id, true, true);
    return new StreamableFile(file.data, { type: file.type, disposition: 'inline' });
  }
  @Post('admin/media-sources') @UseGuards(AdminGuard) @LogoUpload()
  createSource(@Body() dto: MediaSourceDto, @UploadedFile() file?: LogoFile) { return this.media.saveSource(dto, file); }
  @Patch('admin/media-sources/:id') @UseGuards(AdminGuard) @LogoUpload()
  updateSource(@Param('id') id: string, @Body() dto: MediaSourceUpdateDto, @UploadedFile() file?: LogoFile) { return this.media.saveSource(dto, file, id); }
  @Delete('admin/media-sources/:id') @UseGuards(AdminGuard)
  removeSource(@Param('id') id: string) { return this.media.removeSource(id); }
}
