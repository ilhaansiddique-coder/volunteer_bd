import { Body, Controller, Delete, Get, Param, Patch, Post, Query, StreamableFile, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../admin/admin.guard';
import { CircularCreateDto, CircularQueryDto, CircularUpdateDto } from './circulars.dto';
import { CircularsService } from './circulars.service';

@Controller()
export class CircularsController {
  constructor(private readonly circulars: CircularsService) {}

  @Get('circulars')
  list(@Query() query: CircularQueryDto) { return this.circulars.list(query, false); }

  @Get('admin/circulars')
  @UseGuards(AdminGuard)
  adminList(@Query() query: CircularQueryDto) { return this.circulars.list(query, true); }

  @Get('admin/circulars/:id/pdf')
  @UseGuards(AdminGuard)
  async adminPdf(@Param('id') id: string, @Query('download') download?: string) {
    return this.pdfResponse(id, true, download);
  }

  @Get('circulars/:id/pdf')
  async pdf(@Param('id') id: string, @Query('download') download?: string) {
    return this.pdfResponse(id, false, download);
  }

  private async pdfResponse(id: string, admin: boolean, download?: string) {
    const data = await this.circulars.pdf(id, admin);
    return new StreamableFile(data, {
      type: 'application/pdf',
      disposition: `${download === '1' ? 'attachment' : 'inline'}; filename="circular.pdf"`,
    });
  }

  @Get('circulars/:id')
  get(@Param('id') id: string) { return this.circulars.get(id, false); }

  @Get('admin/circulars/:id')
  @UseGuards(AdminGuard)
  adminGet(@Param('id') id: string) { return this.circulars.get(id, true); }

  @Post('circulars')
  @UseGuards(AdminGuard)
  create(@Body() dto: CircularCreateDto) { return this.circulars.create(dto); }

  @Patch('circulars/:id')
  @UseGuards(AdminGuard)
  update(@Param('id') id: string, @Body() dto: CircularUpdateDto) { return this.circulars.update(id, dto); }

  @Delete('circulars/:id')
  @UseGuards(AdminGuard)
  remove(@Param('id') id: string) { return this.circulars.remove(id); }
}
