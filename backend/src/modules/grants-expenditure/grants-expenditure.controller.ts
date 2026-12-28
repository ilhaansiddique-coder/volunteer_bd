import { Body, Controller, Delete, Get, Param, Patch, Post, Query, StreamableFile, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../admin/admin.guard';
import { GrantCategoryDto, GrantCategoryUpdateDto, GrantExpenditureDto, GrantExpenditureQueryDto, GrantExpenditureUpdateDto } from './grants-expenditure.dto';
import { GrantsExpenditureService } from './grants-expenditure.service';
import { GrantCategoriesService } from './grant-categories.service';

@Controller()
export class GrantsExpenditureController {
  constructor(private readonly reports: GrantsExpenditureService, private readonly categories: GrantCategoriesService) {}

  @Get('grants-expenditure/categories') publicCategories() { return this.categories.list(false); }
  @Get('admin/grants-expenditure/categories') @UseGuards(AdminGuard)
  adminCategories() { return this.categories.list(true); }
  @Post('admin/grants-expenditure/categories') @UseGuards(AdminGuard)
  createCategory(@Body() dto: GrantCategoryDto) { return this.categories.create(dto); }
  @Patch('admin/grants-expenditure/categories/:id') @UseGuards(AdminGuard)
  updateCategory(@Param('id') id: string, @Body() dto: GrantCategoryUpdateDto) { return this.categories.update(id, dto); }
  @Delete('admin/grants-expenditure/categories/:id') @UseGuards(AdminGuard)
  deleteCategory(@Param('id') id: string) { return this.categories.remove(id); }

  @Get('grants-expenditure') list(@Query() query: GrantExpenditureQueryDto) { return this.reports.list(query, false); }
  @Get('grants-expenditure/:id/file')
  file(@Param('id') id: string, @Query('kind') kind?: string, @Query('download') download?: string) {
    return this.stream(id, false, kind, download);
  }
  @Get('grants-expenditure/:id') get(@Param('id') id: string) { return this.reports.get(id, false); }
  @Get('admin/grants-expenditure') @UseGuards(AdminGuard)
  adminList(@Query() query: GrantExpenditureQueryDto) { return this.reports.list(query, true); }
  @Get('admin/grants-expenditure/:id/file') @UseGuards(AdminGuard)
  adminFile(@Param('id') id: string, @Query('kind') kind?: string, @Query('download') download?: string) {
    return this.stream(id, true, kind, download);
  }
  private async stream(id: string, admin: boolean, kind?: string, download?: string) {
    const file = await this.reports.file(id, admin, kind === 'cover');
    return new StreamableFile(file.data, { type: file.type, disposition: `${download === '1' ? 'attachment' : 'inline'}; filename="${file.name}"` });
  }
  @Get('admin/grants-expenditure/:id') @UseGuards(AdminGuard)
  adminGet(@Param('id') id: string) { return this.reports.get(id, true); }
  @Post('grants-expenditure') @UseGuards(AdminGuard)
  create(@Body() dto: GrantExpenditureDto) { return this.reports.create(dto); }
  @Patch('grants-expenditure/:id') @UseGuards(AdminGuard)
  update(@Param('id') id: string, @Body() dto: GrantExpenditureUpdateDto) { return this.reports.update(id, dto); }
  @Delete('grants-expenditure/:id') @UseGuards(AdminGuard)
  remove(@Param('id') id: string) { return this.reports.remove(id); }
}
