import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AdminGuard, AdminTokenPayload } from '../admin/admin.guard';
import { NavigationMenuUpsertDto } from './navigation.dto';
import {
  PageFormSubmissionDto,
  PageFormSubmissionUpdateDto,
  PageLayoutUpsertDto,
} from './page-layout.dto';
import { NavigationService } from './navigation.service';

@ApiTags('navigation')
@Controller()
export class NavigationController {
  constructor(private readonly navigationService: NavigationService) {}

  @Get('public/navigation')
  publicTree() {
    return this.navigationService.publicTree();
  }

  @Get('public/navigation/pages/:slug')
  publicPage(@Param('slug') slug: string) {
    return this.navigationService.publicPage(slug);
  }

  @Post('public/navigation/pages/:slug/forms/:blockId/submissions')
  @Throttle({ default: { limit: 8, ttl: 60_000 } })
  submitPageForm(
    @Param('slug') slug: string,
    @Param('blockId') blockId: string,
    @Body() dto: PageFormSubmissionDto,
  ) {
    return this.navigationService.submitPageForm(slug, blockId, dto.answers);
  }

  @Get('admin/navigation')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  adminList() {
    return this.navigationService.adminList();
  }

  @Post('admin/navigation')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  create(
    @Body() dto: NavigationMenuUpsertDto,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.navigationService.create(dto, req.admin);
  }

  @Put('admin/navigation/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  update(
    @Param('id') id: string,
    @Body() dto: NavigationMenuUpsertDto,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.navigationService.update(id, dto, req.admin);
  }

  @Delete('admin/navigation/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  remove(@Param('id') id: string, @Req() req: { admin: AdminTokenPayload }) {
    return this.navigationService.remove(id, req.admin);
  }

  @Get('admin/navigation/:id/page')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  adminPage(@Param('id') id: string) {
    return this.navigationService.adminPage(id);
  }

  @Put('admin/navigation/:id/page/layout')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  savePageLayout(
    @Param('id') id: string,
    @Body() dto: PageLayoutUpsertDto,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.navigationService.savePageLayout(id, dto.layout, req.admin);
  }

  @Post('admin/navigation/:id/page/publish')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  publishPageLayout(@Param('id') id: string, @Req() req: { admin: AdminTokenPayload }) {
    return this.navigationService.publishPageLayout(id, req.admin);
  }

  @Get('admin/navigation/form-submissions')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  adminFormSubmissions(@Query('slug') slug?: string) {
    return this.navigationService.adminFormSubmissions(slug);
  }

  @Put('admin/navigation/form-submissions/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  updateFormSubmission(
    @Param('id') id: string,
    @Body() dto: PageFormSubmissionUpdateDto,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.navigationService.updateFormSubmission(id, dto, req.admin);
  }

  @Delete('admin/navigation/form-submissions/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  removeFormSubmission(
    @Param('id') id: string,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.navigationService.removeFormSubmission(id, req.admin);
  }
}
