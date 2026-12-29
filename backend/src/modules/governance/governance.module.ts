import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AdminGuard } from '../admin/admin.guard';
import { GovernanceController } from './governance.controller';
import { GovernanceService } from './governance.service';

@Module({
  imports: [JwtModule.register({})],
  controllers: [GovernanceController],
  providers: [GovernanceService, AdminGuard],
})
export class GovernanceModule {}
