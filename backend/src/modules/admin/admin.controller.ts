import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Prisma } from '@prisma/client';
import { AuditService } from '../../database/audit.service';
import {
  ApplicationStatusDto,
  ChangePasswordDto,
  ContactStatusDto,
  DonationStatusDto,
  LoginDto,
  PaymentVerifyDto,
  SettingUpsertDto,
} from './admin.dto';
import { AdminGuard, AdminTokenPayload, SuperAdminGuard } from './admin.guard';
import { AdminService } from './admin.service';

@ApiTags('admin')
@Controller('admin')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly auditService: AuditService,
  ) {}

  @Post('auth/login')
  login(@Body() dto: LoginDto) {
    return this.adminService.login(dto.email, dto.password);
  }

  @Post('auth/change-password')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  changePassword(
    @Body() dto: ChangePasswordDto,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.adminService.changePassword(req.admin, dto.currentPassword, dto.newPassword);
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  me(@Req() req: { admin: AdminTokenPayload }) {
    return this.adminService.me(req.admin);
  }

  @Get('dashboard')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  dashboard() {
    return this.adminService.getDashboardStats();
  }

  @Get('payments')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  listPayments(
    @Query('source') source?: string,
    @Query('verificationStatus') verificationStatus?: string,
    @Query('channel') channel?: string,
    @Query('search') search?: string,
  ) {
    return this.adminService.listPayments({ source, verificationStatus, channel, search });
  }

  @Put('payments/:source/:id/verify')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  verifyPayment(
    @Param('source') source: string,
    @Param('id') id: string,
    @Body() dto: PaymentVerifyDto,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.adminService.verifyPayment(source, id, dto, req.admin);
  }

  @Get('audit')
  @ApiBearerAuth()
  @UseGuards(AdminGuard, SuperAdminGuard)
  auditOverview(
    @Query('actorEmail') actorEmail?: string,
    @Query('action') action?: string,
    @Query('search') search?: string,
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('pageSize', new ParseIntPipe({ optional: true })) pageSize = 50,
  ) {
    return this.auditService.getOverview({ actorEmail, action, search, page, pageSize });
  }

  // ---------------------------------------------------------------------------
  // Site settings CMS
  // ---------------------------------------------------------------------------

  @Get('settings')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  listSettings() {
    return this.adminService.listSettings();
  }

  @Get('settings/:key')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  getSetting(@Param('key') key: string) {
    return this.adminService.getSetting(key);
  }

  @Put('settings/:key')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  upsertSetting(
    @Param('key') key: string,
    @Body() dto: SettingUpsertDto,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.adminService.upsertSetting(key, dto.value, req.admin);
  }

  @Delete('settings/:key')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  removeSetting(
    @Param('key') key: string,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.adminService.removeSetting(key, req.admin);
  }

  // ---------------------------------------------------------------------------
  // Submissions management (Donations, Applications, Contact Messages, Subscribers)
  // ---------------------------------------------------------------------------

  @Put('donations/:id/status')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  setDonationStatus(
    @Param('id') id: string,
    @Body() dto: DonationStatusDto,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.adminService.setDonationStatus(id, dto, req.admin);
  }

  @Delete('donations/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  removeDonation(@Param('id') id: string, @Req() req: { admin: AdminTokenPayload }) {
    return this.adminService.removeSubmission('Donation', id, req.admin);
  }

  @Put('applications/:id/status')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  setApplicationStatus(
    @Param('id') id: string,
    @Body() dto: ApplicationStatusDto,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.adminService.setApplicationStatus(id, dto, req.admin);
  }

  @Delete('applications/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  removeApplication(@Param('id') id: string, @Req() req: { admin: AdminTokenPayload }) {
    return this.adminService.removeSubmission('Application', id, req.admin);
  }

  @Put('contact-messages/:id/status')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  setContactStatus(
    @Param('id') id: string,
    @Body() dto: ContactStatusDto,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.adminService.setContactStatus(id, dto, req.admin);
  }

  @Delete('contact-messages/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  removeContact(@Param('id') id: string, @Req() req: { admin: AdminTokenPayload }) {
    return this.adminService.removeSubmission('ContactMessage', id, req.admin);
  }

  @Delete('subscribers/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  removeSubscriber(@Param('id') id: string, @Req() req: { admin: AdminTokenPayload }) {
    return this.adminService.removeSubmission('Subscriber', id, req.admin);
  }

  // ---------------------------------------------------------------------------
  // Generic CMS model CRUD
  // ---------------------------------------------------------------------------

  @Get(':model')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  list(
    @Param('model') model: string,
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('pageSize', new ParseIntPipe({ optional: true })) pageSize = 50,
    @Query('search') search?: string,
  ) {
    return this.adminService.list(model as Prisma.ModelName, page, pageSize, search);
  }

  @Get(':model/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  detail(@Param('model') model: string, @Param('id') id: string) {
    return this.adminService.detail(model as Prisma.ModelName, id);
  }

  @Post(':model')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  create(
    @Param('model') model: string,
    @Body() data: unknown,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.adminService.create(model as Prisma.ModelName, data, req.admin);
  }

  @Put(':model/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  update(
    @Param('model') model: string,
    @Param('id') id: string,
    @Body() data: unknown,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.adminService.update(model as Prisma.ModelName, id, data, req.admin);
  }

  @Delete(':model/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  remove(
    @Param('model') model: string,
    @Param('id') id: string,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.adminService.remove(model as Prisma.ModelName, id, req.admin);
  }
}
