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
import { AdminGuard, AdminTokenPayload } from '../admin/admin.guard';
import {
  ForgotPasswordDto,
  ResetPasswordDto,
  SigninDto,
  SignupDto,
  UpdateProfileDto,
  UserUpsertDto,
} from './auth.dto';
import { AuthService } from './auth.service';
import { UserGuard, UserTokenPayload } from './user.guard';

@ApiTags('auth')
@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('auth/signup')
  signup(@Body() dto: SignupDto) {
    return this.authService.signup(dto);
  }

  @Post('auth/signin')
  signin(@Body() dto: SigninDto) {
    return this.authService.signin(dto);
  }

  @Post('auth/forgot-password')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto.identifier);
  }

  @Post('auth/reset-password')
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }

  @Get('auth/me')
  @ApiBearerAuth()
  @UseGuards(UserGuard)
  me(@Req() req: { user: UserTokenPayload }) {
    return this.authService.me(req.user);
  }

  @Put('auth/profile')
  @ApiBearerAuth()
  @UseGuards(UserGuard)
  updateProfile(@Req() req: { user: UserTokenPayload }, @Body() dto: UpdateProfileDto) {
    return this.authService.updateProfile(req.user.sub, dto);
  }

  @Get('admin/users')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  listUsers(
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('pageSize', new ParseIntPipe({ optional: true })) pageSize = 50,
  ) {
    return this.authService.adminListUsers(page, pageSize);
  }

  @Post('admin/users')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  createUser(@Body() dto: UserUpsertDto, @Req() req: { admin: AdminTokenPayload }) {
    return this.authService.adminCreateUser(
      {
        name: dto.name,
        email: dto.email,
        role: dto.role,
        phone: dto.phone,
        password: dto.password ?? '',
      },
      req.admin,
    );
  }

  @Put('admin/users/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  updateUser(
    @Param('id') id: string,
    @Body() dto: UserUpsertDto,
    @Req() req: { admin: AdminTokenPayload },
  ) {
    return this.authService.adminUpdateUser(id, dto, req.admin);
  }

  @Delete('admin/users/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  removeUser(@Param('id') id: string, @Req() req: { admin: AdminTokenPayload }) {
    return this.authService.adminRemoveUser(id, req.admin);
  }
}