import { Body, Controller, Delete, Get, Param, Patch, Post, Query, StreamableFile, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../admin/admin.guard';
import { FinancialReportDto, FinancialReportQueryDto, FinancialReportUpdateDto } from './financial-reports.dto';
import { FinancialReportsService } from './financial-reports.service';

@Controller()
export class FinancialReportsController {
  constructor(private readonly reports: FinancialReportsService) {}

  @Get('financial-reports') list(@Query() query: FinancialReportQueryDto) { return this.reports.list(query, false); }
  @Get('financial-reports/:id/file')
  file(@Param('id') id: string, @Query('kind') kind?: string, @Query('download') download?: string) {
    return this.stream(id, false, kind, download);
  }
  @Get('financial-reports/:id') get(@Param('id') id: string) { return this.reports.get(id, false); }
  @Get('admin/financial-reports') @UseGuards(AdminGuard)
  adminList(@Query() query: FinancialReportQueryDto) { return this.reports.list(query, true); }
  @Get('admin/financial-reports/:id/file') @UseGuards(AdminGuard)
  adminFile(@Param('id') id: string, @Query('kind') kind?: string, @Query('download') download?: string) {
    return this.stream(id, true, kind, download);
  }
  private async stream(id: string, admin: boolean, kind?: string, download?: string) {
    const file = await this.reports.file(id, admin, kind === 'cover');
    return new StreamableFile(file.data, { type: file.type, disposition: `${download === '1' ? 'attachment' : 'inline'}; filename="${file.name}"` });
  }
  @Get('admin/financial-reports/:id') @UseGuards(AdminGuard)
  adminGet(@Param('id') id: string) { return this.reports.get(id, true); }
  @Post('financial-reports') @UseGuards(AdminGuard)
  create(@Body() dto: FinancialReportDto) { return this.reports.create(dto); }
  @Patch('financial-reports/:id') @UseGuards(AdminGuard)
  update(@Param('id') id: string, @Body() dto: FinancialReportUpdateDto) { return this.reports.update(id, dto); }
  @Delete('financial-reports/:id') @UseGuards(AdminGuard)
  remove(@Param('id') id: string) { return this.reports.remove(id); }
}
