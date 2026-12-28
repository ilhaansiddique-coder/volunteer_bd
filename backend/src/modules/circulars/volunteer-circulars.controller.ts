import { Body, Controller, Delete, Get, Param, Patch, Post, Query, StreamableFile, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../admin/admin.guard';
import { CircularCreateDto, CircularQueryDto, CircularUpdateDto } from './circulars.dto';
import { CircularsService } from './circulars.service';
import { CareerApplicationsService } from './career-applications.service';
import { CareerApplicationCreateDto, CareerApplicationQueryDto, CareerApplicationStatusDto } from './career-applications.dto';

@Controller()
export class VolunteerCircularsController {
  constructor(private readonly circulars: CircularsService, private readonly applications: CareerApplicationsService) {}

  @Get('volunteer-circulars') list(@Query() query: CircularQueryDto) { return this.circulars.list(query, false, 'VOLUNTEER'); }
  @Get('admin/volunteer-circulars') @UseGuards(AdminGuard)
  adminList(@Query() query: CircularQueryDto) { return this.circulars.list(query, true, 'VOLUNTEER'); }

  @Get('volunteer-circulars/:id/pdf')
  async pdf(@Param('id') id: string, @Query('download') download?: string) {
    return this.pdfFile(id, false, download);
  }

  @Get('admin/volunteer-circulars/:id/pdf') @UseGuards(AdminGuard)
  async adminPdf(@Param('id') id: string, @Query('download') download?: string) {
    return this.pdfFile(id, true, download);
  }

  private async pdfFile(id: string, admin: boolean, download?: string) {
    return new StreamableFile(await this.circulars.pdf(id, admin, 'VOLUNTEER'), {
      type: 'application/pdf', disposition: `${download === '1' ? 'attachment' : 'inline'}; filename="volunteer-circular.pdf"`,
    });
  }

  @Get('volunteer-circulars/:id') get(@Param('id') id: string) { return this.circulars.get(id, false, 'VOLUNTEER'); }
  @Get('admin/volunteer-circulars/:id') @UseGuards(AdminGuard)
  adminGet(@Param('id') id: string) { return this.circulars.get(id, true, 'VOLUNTEER'); }
  @Post('volunteer-circulars') @UseGuards(AdminGuard)
  create(@Body() dto: CircularCreateDto) { return this.circulars.create(dto, 'VOLUNTEER'); }
  @Patch('volunteer-circulars/:id') @UseGuards(AdminGuard)
  update(@Param('id') id: string, @Body() dto: CircularUpdateDto) { return this.circulars.update(id, dto, 'VOLUNTEER'); }
  @Delete('volunteer-circulars/:id') @UseGuards(AdminGuard)
  remove(@Param('id') id: string, @Query('deleteApplications') deleteApplications?: string) {
    return this.circulars.remove(id, 'VOLUNTEER', deleteApplications === '1');
  }

  @Get('volunteer-circulars/:id/application-form')
  form(@Param('id') id: string) { return this.applications.form(id, 'VOLUNTEER'); }
  @Post('volunteer-circulars/:id/applications')
  submit(@Param('id') id: string, @Body() dto: CareerApplicationCreateDto) {
    return this.applications.submit(id, dto, 'VOLUNTEER');
  }

  @Get('admin/volunteer-applications') @UseGuards(AdminGuard)
  applicationList(@Query() query: CareerApplicationQueryDto) { return this.applications.list(query, 'VOLUNTEER'); }
  @Get('admin/volunteer-applications/:id/cv') @UseGuards(AdminGuard)
  async cv(@Param('id') id: string) {
    return new StreamableFile(await this.applications.cv(id, 'VOLUNTEER'), {
      type: 'application/pdf', disposition: 'attachment; filename="volunteer-cv.pdf"',
    });
  }
  @Patch('admin/volunteer-applications/:id') @UseGuards(AdminGuard)
  status(@Param('id') id: string, @Body() dto: CareerApplicationStatusDto) {
    return this.applications.status(id, dto, 'VOLUNTEER');
  }
  @Delete('admin/volunteer-applications/:id') @UseGuards(AdminGuard)
  removeApplication(@Param('id') id: string) { return this.applications.remove(id, 'VOLUNTEER'); }
}
