import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { AdminGuard, SuperAdminGuard } from './admin.guard';

@Module({
  imports: [JwtModule.register({})],
  controllers: [AdminController],
  providers: [AdminService, AdminGuard, SuperAdminGuard],
  exports: [AdminService, AdminGuard, SuperAdminGuard],
})
export class AdminModule {}
