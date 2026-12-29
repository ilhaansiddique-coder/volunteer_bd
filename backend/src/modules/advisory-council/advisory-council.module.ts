import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AdminGuard } from '../admin/admin.guard';
import { AdvisoryCouncilController } from './advisory-council.controller';
import { AdvisoryCouncilService } from './advisory-council.service';

@Module({
  imports: [JwtModule.register({})],
  controllers: [AdvisoryCouncilController],
  providers: [AdvisoryCouncilService, AdminGuard],
})
export class AdvisoryCouncilModule {}
