import { Body, Controller, Delete, Get, Param, Patch, Post, Query, StreamableFile, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../admin/admin.guard';
import { ApprovalDto, ApprovalQueryDto, ApprovalUpdateDto } from './approvals.dto';
import { ApprovalsService } from './approvals.service';

@Controller()
export class ApprovalsController {
  constructor(private readonly svc: ApprovalsService) {}

  @Get('approvals')
  list(@Query() query: ApprovalQueryDto) { return this.svc.list(query, false); }

  @Get('approvals/:id/file')
  async file(@Param('id') id: string, @Query('download') download?: string) {
    const f = await this.svc.file(id, false, download === '1');
    return new StreamableFile(f.data, { type: f.type, disposition: `${f.download ? 'attachment' : 'inline'}; filename="${f.name}"` });
  }

  @Get('approvals/:id')
  get(@Param('id') id: string) { return this.svc.get(id, false); }

  @Get('admin/approvals')
  @UseGuards(AdminGuard)
  adminList(@Query() query: ApprovalQueryDto) { return this.svc.list(query, true); }

  @Get('admin/approvals/:id/file')
  @UseGuards(AdminGuard)
  async adminFile(@Param('id') id: string, @Query('download') download?: string) {
    const f = await this.svc.file(id, true, download === '1');
    return new StreamableFile(f.data, { type: f.type, disposition: `${f.download ? 'attachment' : 'inline'}; filename="${f.name}"` });
  }

  @Get('admin/approvals/:id')
  @UseGuards(AdminGuard)
  adminGet(@Param('id') id: string) { return this.svc.get(id, true); }

  @Post('approvals')
  @UseGuards(AdminGuard)
  create(@Body() dto: ApprovalDto) { return this.svc.create(dto); }

  @Patch('approvals/:id')
  @UseGuards(AdminGuard)
  update(@Param('id') id: string, @Body() dto: ApprovalUpdateDto) { return this.svc.update(id, dto); }

  @Delete('approvals/:id')
  @UseGuards(AdminGuard)
  remove(@Param('id') id: string) { return this.svc.remove(id); }
}
