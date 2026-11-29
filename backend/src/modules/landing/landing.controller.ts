import { Body, Controller, Delete, Get, Param, Post, Put, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminGuard, AdminTokenPayload } from '../admin/admin.guard';
import { LandingPageUpsertDto } from './landing.dto';
import { LandingService } from './landing.service';

@ApiTags('landing')
@Controller()
export class LandingController {
  constructor(private readonly landingService: LandingService) {}

  @Get('public/landing-pages')
  published() {
    return this.landingService.getPublished();
  }

  @Get('public/landing-pages/:slug')
  bySlug(@Param('slug') slug: string) {
    return this.landingService.getBySlug(slug);
  }

  @Get('admin/landing-pages')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  list() {
    return this.landingService.adminList();
  }

  @Get('admin/landing-pages/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  detail(@Param('id') id: string) {
    return this.landingService.adminGet(id);
  }

  @Post('admin/landing-pages')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  create(@Body() dto: LandingPageUpsertDto, @Req() req: { admin: AdminTokenPayload }) {
    return this.landingService.adminCreate(dto, req.admin);
  }

  @Post('admin/landing-pages/:id/duplicate')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  duplicate(@Param('id') id: string, @Req() req: { admin: AdminTokenPayload }) {
    return this.landingService.adminDuplicate(id, req.admin);
  }

  @Put('admin/landing-pages/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  update(
    @Param('id') id: string,
    @Body() dto: LandingPageUpsertDto,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.landingService.adminUpdate(id, dto, req.admin);
  }

  @Delete('admin/landing-pages/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  remove(@Param('id') id: string, @Req() req: { admin: AdminTokenPayload }) {
    return this.landingService.adminRemove(id, req.admin);
  }
}
