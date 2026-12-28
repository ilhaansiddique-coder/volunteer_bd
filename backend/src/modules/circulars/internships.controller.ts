import { Body, Controller, Delete, Get, Param, Patch, Post, Query, StreamableFile, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../admin/admin.guard';
import { CircularCreateDto, CircularQueryDto, CircularUpdateDto } from './circulars.dto';
import { CircularsService } from './circulars.service';
import { CareerApplicationsService } from './career-applications.service';
import { CareerApplicationCreateDto, CareerApplicationQueryDto, CareerApplicationStatusDto } from './career-applications.dto';

@Controller()
export class InternshipsController {
  constructor(private readonly circulars: CircularsService, private readonly applications: CareerApplicationsService) {}

  @Get('internships') list(@Query() query: CircularQueryDto) { return this.circulars.list(query, false, 'INTERNSHIP'); }
  @Get('internships/departments') departments() { return this.circulars.departments('INTERNSHIP'); }
  @Get('admin/internships') @UseGuards(AdminGuard)
  adminList(@Query() query: CircularQueryDto) { return this.circulars.list(query, true, 'INTERNSHIP'); }

  @Get('internships/:id/pdf')
  async pdf(@Param('id') id: string, @Query('download') download?: string) {
    return this.pdfFile(id, false, download);
  }

  @Get('admin/internships/:id/pdf') @UseGuards(AdminGuard)
  async adminPdf(@Param('id') id: string, @Query('download') download?: string) {
    return this.pdfFile(id, true, download);
  }

  private async pdfFile(id: string, admin: boolean, download?: string) {
    return new StreamableFile(await this.circulars.pdf(id, admin, 'INTERNSHIP'), {
      type: 'application/pdf', disposition: `${download === '1' ? 'attachment' : 'inline'}; filename="internship.pdf"`,
    });
  }

  @Get('internships/:id') get(@Param('id') id: string) { return this.circulars.get(id, false, 'INTERNSHIP'); }
  @Get('admin/internships/:id') @UseGuards(AdminGuard)
  adminGet(@Param('id') id: string) { return this.circulars.get(id, true, 'INTERNSHIP'); }
  @Post('internships') @UseGuards(AdminGuard)
  create(@Body() dto: CircularCreateDto) { return this.circulars.create(dto, 'INTERNSHIP'); }
  @Patch('internships/:id') @UseGuards(AdminGuard)
  update(@Param('id') id: string, @Body() dto: CircularUpdateDto) { return this.circulars.update(id, dto, 'INTERNSHIP'); }
  @Delete('internships/:id') @UseGuards(AdminGuard)
  remove(@Param('id') id: string) { return this.circulars.remove(id, 'INTERNSHIP'); }

  @Get('internships/:id/application-form')
  form(@Param('id') id: string) { return this.applications.form(id, 'INTERNSHIP'); }
  @Post('internships/:id/applications')
  submit(@Param('id') id: string, @Body() dto: CareerApplicationCreateDto) {
    return this.applications.submit(id, dto, 'INTERNSHIP');
  }

  @Get('admin/internship-applications') @UseGuards(AdminGuard)
  applicationList(@Query() query: CareerApplicationQueryDto) { return this.applications.list(query, 'INTERNSHIP'); }
  @Get('admin/internship-applications/:id/cv') @UseGuards(AdminGuard)
  async cv(@Param('id') id: string) {
    return new StreamableFile(await this.applications.cv(id, 'INTERNSHIP'), {
      type: 'application/pdf', disposition: 'attachment; filename="internship-cv.pdf"',
    });
  }
  @Patch('admin/internship-applications/:id') @UseGuards(AdminGuard)
  status(@Param('id') id: string, @Body() dto: CareerApplicationStatusDto) {
    return this.applications.status(id, dto, 'INTERNSHIP');
  }
  @Delete('admin/internship-applications/:id') @UseGuards(AdminGuard)
  removeApplication(@Param('id') id: string) { return this.applications.remove(id, 'INTERNSHIP'); }
}
