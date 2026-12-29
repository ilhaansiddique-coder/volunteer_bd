import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminGuard, AdminTokenPayload } from '../admin/admin.guard';
import {
  CollectionItemRecord,
  CommitteeMemberRecord,
  GovernanceService,
} from './governance.service';

@ApiTags('governance')
@Controller()
export class GovernanceController {
  constructor(private readonly governanceService: GovernanceService) {}

  @Get('public/committees/:type')
  publicCommittee(@Param('type') type: string) {
    return this.governanceService.listCommittee(type);
  }

  @Get('admin/committees/:type')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  adminCommittee(@Param('type') type: string) {
    return this.governanceService.listCommittee(type);
  }

  @Post('admin/committees/:type')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  createCommittee(
    @Param('type') type: string,
    @Body() body: Partial<CommitteeMemberRecord>,
    @Req() req: { user: AdminTokenPayload },
  ) {
    return this.governanceService.createCommitteeMember(type, body, req.user);
  }

  @Put('admin/committees/:type/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  updateCommittee(
    @Param('type') type: string,
    @Param('id') id: string,
    @Body() body: Partial<CommitteeMemberRecord> & { removePhoto?: boolean },
    @Req() req: { user: AdminTokenPayload },
  ) {
    return this.governanceService.updateCommitteeMember(type, id, body, req.user);
  }

  @Delete('admin/committees/:type/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  deleteCommittee(
    @Param('type') type: string,
    @Param('id') id: string,
    @Req() req: { user: AdminTokenPayload },
  ) {
    return this.governanceService.deleteCommitteeMember(type, id, req.user);
  }

  @Post('admin/committees/:type/:id/move')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  moveCommittee(
    @Param('type') type: string,
    @Param('id') id: string,
    @Body() body: { targetType?: string; tenure?: string },
    @Req() req: { user: AdminTokenPayload },
  ) {
    return this.governanceService.moveCommitteeMember(
      type,
      id,
      String(body.targetType || ''),
      body.tenure,
      req.user,
    );
  }

  @Get('public/collections/:type')
  publicCollection(@Param('type') type: string) {
    return this.governanceService.listCollection(type);
  }

  @Get('admin/collections/:type')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  adminCollection(@Param('type') type: string) {
    return this.governanceService.listCollection(type);
  }

  @Post('admin/collections/:type')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  createCollection(
    @Param('type') type: string,
    @Body() body: Partial<CollectionItemRecord>,
    @Req() req: { user: AdminTokenPayload },
  ) {
    return this.governanceService.createCollectionItem(type, body, req.user);
  }

  @Put('admin/collections/:type/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  updateCollection(
    @Param('type') type: string,
    @Param('id') id: string,
    @Body() body: Partial<CollectionItemRecord> & { removeFile?: boolean },
    @Req() req: { user: AdminTokenPayload },
  ) {
    return this.governanceService.updateCollectionItem(type, id, body, req.user);
  }

  @Delete('admin/collections/:type/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  deleteCollection(
    @Param('type') type: string,
    @Param('id') id: string,
    @Req() req: { user: AdminTokenPayload },
  ) {
    return this.governanceService.deleteCollectionItem(type, id, req.user);
  }
}
