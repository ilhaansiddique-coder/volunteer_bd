import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AdminGuard } from '../admin/admin.guard';
import { ApprovalsController } from './approvals.controller';
import { ApprovalsService } from './approvals.service';

@Module({
  imports: [JwtModule.register({})],
  controllers: [ApprovalsController],
  providers: [ApprovalsService, AdminGuard],
})
export class ApprovalsModule {}
