import { Body, Controller, Delete, Get, Param, Patch, Post, Query, StreamableFile, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../admin/admin.guard';
import { CareerApplicationCreateDto, CareerApplicationQueryDto, CareerApplicationStatusDto } from './career-applications.dto';
import { CareerApplicationsService } from './career-applications.service';

@Controller()
export class CareerApplicationsController {
  constructor(private readonly applications: CareerApplicationsService) {}

  @Get('circulars/:id/application-form')
  form(@Param('id') id: string) { return this.applications.form(id); }

  @Post('circulars/:id/applications')
  submit(@Param('id') id: string, @Body() dto: CareerApplicationCreateDto) {
    return this.applications.submit(id, dto);
  }

  @Get('admin/career-applications')
  @UseGuards(AdminGuard)
  list(@Query() query: CareerApplicationQueryDto) { return this.applications.list(query); }

  @Get('admin/career-applications/:id/cv')
  @UseGuards(AdminGuard)
  async cv(@Param('id') id: string) {
    return new StreamableFile(await this.applications.cv(id), {
      type: 'application/pdf', disposition: 'attachment; filename="career-cv.pdf"',
    });
  }

  @Patch('admin/career-applications/:id')
  @UseGuards(AdminGuard)
  status(@Param('id') id: string, @Body() dto: CareerApplicationStatusDto) { return this.applications.status(id, dto); }

  @Delete('admin/career-applications/:id')
  @UseGuards(AdminGuard)
  remove(@Param('id') id: string) { return this.applications.remove(id); }
}
