import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../admin/admin.guard';
import { AdvisoryMemberDto, UpdateAdvisoryMemberDto } from './advisory.dto';
import { AdvisoryService } from './advisory.service';

@ApiTags('advisory')
@Controller()
export class AdvisoryController {
  constructor(private readonly advisoryService: AdvisoryService) {}

  @Get('admin/advisory-council')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  list(@Query('status') status?: string) {
    return this.advisoryService.list(status);
  }

  @Post('admin/advisory-council')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  create(@Body() dto: AdvisoryMemberDto) {
    return this.advisoryService.create(dto);
  }

  @Put('admin/advisory-council/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  update(@Param('id') id: string, @Body() dto: UpdateAdvisoryMemberDto) {
    return this.advisoryService.update(id, dto);
  }

  @Delete('admin/advisory-council/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  remove(@Param('id') id: string) {
    return this.advisoryService.remove(id);
  }
}
