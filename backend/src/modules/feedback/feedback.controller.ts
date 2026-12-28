import { Body, Controller, Delete, Get, Param, Patch, Post, Query, StreamableFile, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../admin/admin.guard';
import { FeedbackCreateDto, FeedbackQueryDto, FeedbackUpdateDto } from './feedback.dto';
import { FeedbackService } from './feedback.service';

@Controller()
export class FeedbackController {
  constructor(private readonly feedback: FeedbackService) {}

  @Post('feedback') submit(@Body() dto: FeedbackCreateDto) { return this.feedback.create(dto); }
  @Get('feedback/public') summaries(@Query() query: FeedbackQueryDto) { return this.feedback.summaries(query); }
  @Get('feedback/status/:reference') status(@Param('reference') reference: string) { return this.feedback.publicStatus(reference); }

  @Get('admin/feedback') @UseGuards(AdminGuard)
  list(@Query() query: FeedbackQueryDto) { return this.feedback.list(query); }
  @Post('admin/feedback') @UseGuards(AdminGuard)
  create(@Body() dto: FeedbackCreateDto) { return this.feedback.create(dto); }
  @Get('admin/feedback/:id/attachment') @UseGuards(AdminGuard)
  async attachment(@Param('id') id: string, @Query('download') download?: string) {
    const file = await this.feedback.attachment(id);
    return new StreamableFile(file.data, { type: file.type, disposition: `${download === '1' ? 'attachment' : 'inline'}; filename="${file.name}"` });
  }
  @Get('admin/feedback/:id') @UseGuards(AdminGuard)
  get(@Param('id') id: string) { return this.feedback.get(id); }
  @Patch('admin/feedback/:id') @UseGuards(AdminGuard)
  update(@Param('id') id: string, @Body() dto: FeedbackUpdateDto) { return this.feedback.update(id, dto); }
  @Delete('admin/feedback/:id') @UseGuards(AdminGuard)
  remove(@Param('id') id: string) { return this.feedback.remove(id); }
}
