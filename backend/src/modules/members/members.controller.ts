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
import { Throttle } from '@nestjs/throttler';
import { ClubApplicationStatus, MemberStatus } from '@prisma/client';
import { AdminGuard, AdminTokenPayload } from '../admin/admin.guard';
import { UserGuard, UserTokenPayload } from '../auth/user.guard';
import {
  AdminMemberCreateDto,
  AdminMemberPaymentDto,
  ClubApplicationDto,
  ClubApplicationStatusDto,
  MemberCreateDto,
  MemberChatMessageDto,
  MemberPayFeeDto,
  MembershipDonationQuoteDto,
  MembershipDonationPaymentDto,
  MemberStatusDto,
  MemberUpdateDto,
  RegistrationCheckInDto,
  RegistrationCreateDto,
  RegistrationStatusDto,
  RegistrationUpdateDto,
  TrusteeAssignmentDto,
} from './members.dto';
import { MembersService } from './members.service';

@ApiTags('members')
@Controller()
export class MembersController {
  constructor(private readonly membersService: MembersService) {}

  @Get('public/member-categories')
  categories() {
    return this.membersService.getPublicCategories();
  }

  @Get('public/board-of-trustees')
  boardOfTrustees() {
    return this.membersService.getPublicBoardOfTrustees();
  }

  @Get('public/members/directory')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  directory(
    @Query('category') category?: string,
    @Query('search') search?: string,
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('pageSize', new ParseIntPipe({ optional: true })) pageSize = 24,
  ) {
    return this.membersService.getPublicDirectory({ category, search, page, pageSize });
  }

  @Post('public/members')
  create(@Body() dto: MemberCreateDto, @Req() req?: { user?: UserTokenPayload }) {
    return this.membersService.createMember(dto, req?.user?.sub);
  }

  @Post('public/members/pay')
  payFee(@Body() dto: MemberPayFeeDto) {
    return this.membersService.submitMemberPayment(dto);
  }

  @Post('public/members/payment-quote')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  membershipDonationQuote(@Body() dto: MembershipDonationQuoteDto) {
    return this.membersService.quoteMembershipDonation(dto);
  }

  @Post('public/members/donation-payment')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  membershipDonation(@Body() dto: MembershipDonationPaymentDto) {
    return this.membersService.submitMembershipDonation(dto);
  }

  @Post('public/registrations')
  register(@Body() dto: RegistrationCreateDto) {
    return this.membersService.createRegistration(dto);
  }

  @Get('public/members/status/:ref')
  status(@Param('ref') ref: string) {
    return this.membersService.getStatusByRef(ref);
  }

  @Get('public/members/my')
  @ApiBearerAuth()
  @UseGuards(UserGuard)
  my(@Req() req: { user: UserTokenPayload }) {
    return this.membersService.getMyMemberships(req.user.sub);
  }

  @Post('members/:memberId/club-application')
  @ApiBearerAuth()
  @UseGuards(UserGuard)
  submitClubApplication(
    @Param('memberId') memberId: string,
    @Body() dto: ClubApplicationDto,
    @Req() req: { user: UserTokenPayload },
  ) {
    return this.membersService.submitClubApplication(req.user.sub, memberId, dto.details);
  }

  @Get('members/chat/categories')
  @ApiBearerAuth()
  @UseGuards(UserGuard)
  myChatCategories(@Req() req: { user: UserTokenPayload }) {
    return this.membersService.getMyChatCategories(req.user.sub);
  }

  @Get('members/chat/:category/messages')
  @ApiBearerAuth()
  @UseGuards(UserGuard)
  listChatMessages(
    @Param('category') category: string,
    @Req() req: { user: UserTokenPayload },
  ) {
    return this.membersService.listMemberChatMessages(req.user.sub, category);
  }

  @Post('members/chat/:category/messages')
  @ApiBearerAuth()
  @UseGuards(UserGuard)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  createChatMessage(
    @Param('category') category: string,
    @Body() dto: MemberChatMessageDto,
    @Req() req: { user: UserTokenPayload },
  ) {
    return this.membersService.createMemberChatMessage(req.user.sub, category, dto.body);
  }

  @Put('members/chat/messages/:id')
  @ApiBearerAuth()
  @UseGuards(UserGuard)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  updateChatMessage(
    @Param('id') id: string,
    @Body() dto: MemberChatMessageDto,
    @Req() req: { user: UserTokenPayload },
  ) {
    return this.membersService.updateMemberChatMessage(req.user.sub, id, dto.body);
  }

  @Delete('members/chat/messages/:id')
  @ApiBearerAuth()
  @UseGuards(UserGuard)
  removeChatMessage(
    @Param('id') id: string,
    @Req() req: { user: UserTokenPayload },
  ) {
    return this.membersService.removeMemberChatMessage(req.user.sub, id);
  }

  @Put('admin/members/:id/club-application')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  setClubApplicationStatus(
    @Param('id') id: string,
    @Body() dto: ClubApplicationStatusDto,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.membersService.adminSetClubApplication(
      id,
      dto.status as ClubApplicationStatus,
      dto.note,
      req.admin,
    );
  }

  @Get('admin/member-chat/categories')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  adminChatCategories() {
    return this.membersService.getAdminChatCategories();
  }

  @Get('admin/member-chat/messages')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  adminChatMessages(@Query('category') category?: string) {
    return this.membersService.adminListMemberChatMessages(category);
  }

  @Delete('admin/member-chat/messages/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  adminRemoveChatMessage(
    @Param('id') id: string,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.membersService.adminRemoveMemberChatMessage(id, req.admin);
  }

  @Get('admin/members/stats')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  stats() {
    return this.membersService.adminStats();
  }

  @Get('admin/members')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  list(
    @Query('status') status?: string,
    @Query('category') category?: string,
    @Query('validity') validity?: string,
    @Query('search') search?: string,
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('pageSize', new ParseIntPipe({ optional: true })) pageSize = 50,
  ) {
    return this.membersService.adminList({ status, category, validity, search, page, pageSize });
  }

  @Get('admin/members/picker')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  picker(@Query('search') search?: string) {
    return this.membersService.adminMemberPicker(search);
  }

  @Post('admin/members')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  adminCreate(@Body() dto: AdminMemberCreateDto, @Req() req: { admin: AdminTokenPayload }) {
    return this.membersService.adminCreateMember(dto, req.admin);
  }

  @Get('admin/members/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  detail(@Param('id') id: string) {
    return this.membersService.adminGet(id);
  }

  @Put('admin/members/:id/status')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  setStatus(
    @Param('id') id: string,
    @Body() dto: MemberStatusDto,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.membersService.adminSetStatus(
      id,
      dto.status as MemberStatus,
      dto.note,
      req.admin,
    );
  }

  @Put('admin/members/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  update(
    @Param('id') id: string,
    @Body() dto: MemberUpdateDto,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.membersService.adminUpdate(id, dto, req.admin);
  }

  @Post('admin/members/:id/payments')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  recordPayment(
    @Param('id') id: string,
    @Body() dto: AdminMemberPaymentDto,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.membersService.adminRecordPayment(id, dto, req.admin);
  }

  @Delete('admin/members/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  remove(@Param('id') id: string, @Req() req: { admin: AdminTokenPayload }) {
    return this.membersService.adminRemove(id, req.admin);
  }

  @Get('admin/board-of-trustees')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  adminBoardOfTrustees() {
    return this.membersService.adminGetBoardOfTrustees();
  }

  @Put('admin/members/:id/trustee')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  setMemberTrustee(
    @Param('id') id: string,
    @Body() dto: TrusteeAssignmentDto,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.membersService.adminSetMemberTrustee(id, dto, req.admin);
  }

  @Delete('admin/members/:id/trustee')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  removeMemberTrustee(
    @Param('id') id: string,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.membersService.adminRemoveMemberTrustee(id, req.admin);
  }

  @Get('admin/registrations/stats')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  registrationStats() {
    return this.membersService.adminRegistrationStats();
  }

  @Get('admin/registrations')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  listRegistrations(
    @Query('tag') tag?: string,
    @Query('search') search?: string,
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('pageSize', new ParseIntPipe({ optional: true })) pageSize = 50,
  ) {
    return this.membersService.adminListRegistrations({ tag, search, page, pageSize });
  }

  @Get('admin/registrations/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  getRegistration(@Param('id') id: string) {
    return this.membersService.adminGetRegistration(id);
  }

  @Put('admin/registrations/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  updateRegistration(
    @Param('id') id: string,
    @Body() dto: RegistrationUpdateDto,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.membersService.adminUpdateRegistration(id, dto, req.admin);
  }

  @Put('admin/registrations/:id/status')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  setRegistrationStatus(
    @Param('id') id: string,
    @Body() dto: RegistrationStatusDto,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.membersService.adminSetRegistrationStatus(id, dto.status, dto.note, req.admin);
  }

  @Put('admin/registrations/:id/check-in')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  checkInRegistration(
    @Param('id') id: string,
    @Body() dto: RegistrationCheckInDto,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.membersService.adminCheckInRegistration(id, dto.checkedIn ?? true, req.admin);
  }

  @Post('admin/registrations/check-in-code')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  checkInByCode(
    @Body() dto: RegistrationCheckInDto,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.membersService.adminCheckInByCode(dto.code || '', req.admin);
  }

  @Delete('admin/registrations/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  removeRegistration(@Param('id') id: string, @Req() req: { admin: AdminTokenPayload }) {
    return this.membersService.adminRemoveRegistration(id, req.admin);
  }

  @Post('admin/members/backfill-users')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  backfillMemberUsers(@Req() req: { admin: AdminTokenPayload }) {
    return this.membersService.adminBackfillMemberUsers(req.admin);
  }
}
