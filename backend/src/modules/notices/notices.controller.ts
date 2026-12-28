import { Body, Controller, Delete, Get, Param, Patch, Post, Query, StreamableFile, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AdminGuard } from '../admin/admin.guard';
import { NoticeCategoryDto, NoticeCategoryUpdateDto, NoticeDto, NoticeQueryDto, NoticeStatusDto, NoticeUpdateDto } from './notices.dto';
import { NoticesService, type NoticeFile } from './notices.service';
import { NoticeCategoriesService } from './notice-categories.service';

@Controller()
export class NoticesController {
  constructor(private readonly notices: NoticesService, private readonly categories: NoticeCategoriesService) {}

  @Get('notices/categories') publicCategories() { return this.categories.list(false); }
  @Get('admin/notices/categories') @UseGuards(AdminGuard)
  adminCategories() { return this.categories.list(true); }
  @Post('admin/notices/categories') @UseGuards(AdminGuard)
  createCategory(@Body() dto: NoticeCategoryDto) { return this.categories.create(dto); }
  @Patch('admin/notices/categories/:id') @UseGuards(AdminGuard)
  updateCategory(@Param('id') id: string, @Body() dto: NoticeCategoryUpdateDto) { return this.categories.update(id, dto); }
  @Delete('admin/notices/categories/:id') @UseGuards(AdminGuard)
  deleteCategory(@Param('id') id: string) { return this.categories.remove(id); }
  @Patch('admin/notices/:id/status') @UseGuards(AdminGuard)
  setStatus(@Param('id') id: string, @Body() dto: NoticeStatusDto) { return this.notices.update(id, { status: dto.status }); }
  @Get('notices') list(@Query() query: NoticeQueryDto) { return this.notices.list(query); }
  @Get('notices/:id/file') async file(@Param('id') id: string, @Query('download') download?: string) {
    return this.stream(id, false, download);
  }
  @Get('notices/:id') get(@Param('id') id: string) { return this.notices.get(id); }
  @Get('admin/notices') @UseGuards(AdminGuard)
  adminList(@Query() query: NoticeQueryDto) { return this.notices.list(query, true); }
  @Get('admin/notices/:id/file') @UseGuards(AdminGuard)
  adminFile(@Param('id') id: string, @Query('download') download?: string) { return this.stream(id, true, download); }
  @Get('admin/notices/:id') @UseGuards(AdminGuard)
  adminGet(@Param('id') id: string) { return this.notices.get(id, true); }

  private async stream(id: string, admin: boolean, download?: string) {
    const file = await this.notices.file(id, admin);
    return new StreamableFile(file.data, { type: file.type, disposition: `${download === '1' ? 'attachment' : 'inline'}; filename="${file.name}"` });
  }

  @Post('notices') @UseGuards(AdminGuard) @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  create(@Body() dto: NoticeDto, @UploadedFile() file?: NoticeFile) { return this.notices.create(dto, file); }
  @Patch('notices/:id') @UseGuards(AdminGuard) @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  update(@Param('id') id: string, @Body() dto: NoticeUpdateDto, @UploadedFile() file?: NoticeFile) {
    return this.notices.update(id, dto, file);
  }
  @Delete('notices/:id') @UseGuards(AdminGuard)
  remove(@Param('id') id: string) { return this.notices.remove(id); }
}
