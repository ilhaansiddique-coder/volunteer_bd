import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, StreamableFile, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../admin/admin.guard';
import { AdvisorDto, AdvisorQueryDto, AdvisorUpdateDto } from './advisory-council.dto';
import { AdvisoryCouncilService } from './advisory-council.service';

@Controller()
export class AdvisoryCouncilController {
  constructor(private readonly svc: AdvisoryCouncilService) {}

  @Get('advisory-council')
  list(@Query() query: AdvisorQueryDto) { return this.svc.list(query, false); }

  @Get('advisory-council/:id/photo')
  async photo(@Param('id') id: string) {
    const f = await this.svc.photo(id, false);
    return new StreamableFile(f.data, { type: f.type, disposition: 'inline' });
  }

  @Get('advisory-council/:id')
  get(@Param('id') id: string) { return this.svc.get(id, false); }

  @Get('admin/advisory-council')
  @UseGuards(AdminGuard)
  adminList(@Query() query: AdvisorQueryDto) { return this.svc.list(query, true); }

  @Get('admin/advisory-council/:id/photo')
  @UseGuards(AdminGuard)
  async adminPhoto(@Param('id') id: string) {
    const f = await this.svc.photo(id, true);
    return new StreamableFile(f.data, { type: f.type, disposition: 'inline' });
  }

  @Get('admin/advisory-council/:id')
  @UseGuards(AdminGuard)
  adminGet(@Param('id') id: string) { return this.svc.get(id, true); }

  @Post('advisory-council')
  @UseGuards(AdminGuard)
  create(@Body() dto: AdvisorDto) { return this.svc.create(dto); }

  @Post('admin/advisory-council')
  @UseGuards(AdminGuard)
  adminCreate(@Body() dto: AdvisorDto) { return this.svc.create(dto); }

  @Patch('advisory-council/:id')
  @UseGuards(AdminGuard)
  update(@Param('id') id: string, @Body() dto: AdvisorUpdateDto) { return this.svc.update(id, dto); }

  @Patch('admin/advisory-council/:id')
  @UseGuards(AdminGuard)
  adminPatch(@Param('id') id: string, @Body() dto: AdvisorUpdateDto) { return this.svc.update(id, dto); }

  @Put('admin/advisory-council/:id')
  @UseGuards(AdminGuard)
  adminUpdate(@Param('id') id: string, @Body() dto: AdvisorUpdateDto) { return this.svc.update(id, dto); }

  @Delete('advisory-council/:id')
  @UseGuards(AdminGuard)
  remove(@Param('id') id: string) { return this.svc.remove(id); }

  @Delete('admin/advisory-council/:id')
  @UseGuards(AdminGuard)
  adminRemove(@Param('id') id: string) { return this.svc.remove(id); }
}
