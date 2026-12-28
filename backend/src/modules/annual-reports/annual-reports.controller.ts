import { Body, Controller, Delete, Get, Param, Patch, Post, Query, StreamableFile, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../admin/admin.guard';
import { AnnualReportDto, AnnualReportQueryDto, AnnualReportUpdateDto } from './annual-reports.dto';
import { AnnualReportsService } from './annual-reports.service';

@Controller()
export class AnnualReportsController {
  constructor(private readonly reports: AnnualReportsService) {}

  @Get('annual-reports') list(@Query() query: AnnualReportQueryDto) { return this.reports.list(query, false); }
  @Get('annual-reports/:id/file')
  file(@Param('id') id: string, @Query('kind') kind?: string, @Query('download') download?: string) {
    return this.stream(id, false, kind, download);
  }
  @Get('annual-reports/:id') get(@Param('id') id: string) { return this.reports.get(id, false); }
  @Get('admin/annual-reports') @UseGuards(AdminGuard)
  adminList(@Query() query: AnnualReportQueryDto) { return this.reports.list(query, true); }
  @Get('admin/annual-reports/:id/file') @UseGuards(AdminGuard)
  adminFile(@Param('id') id: string, @Query('kind') kind?: string, @Query('download') download?: string) {
    return this.stream(id, true, kind, download);
  }
  private async stream(id: string, admin: boolean, kind?: string, download?: string) {
    const file = await this.reports.file(id, admin, kind === 'cover');
    return new StreamableFile(file.data, { type: file.type, disposition: `${download === '1' ? 'attachment' : 'inline'}; filename="${file.name}"` });
  }
  @Get('admin/annual-reports/:id') @UseGuards(AdminGuard)
  adminGet(@Param('id') id: string) { return this.reports.get(id, true); }
  @Post('annual-reports') @UseGuards(AdminGuard)
  create(@Body() dto: AnnualReportDto) { return this.reports.create(dto); }
  @Patch('annual-reports/:id') @UseGuards(AdminGuard)
  update(@Param('id') id: string, @Body() dto: AnnualReportUpdateDto) { return this.reports.update(id, dto); }
  @Delete('annual-reports/:id') @UseGuards(AdminGuard)
  remove(@Param('id') id: string) { return this.reports.remove(id); }
}
