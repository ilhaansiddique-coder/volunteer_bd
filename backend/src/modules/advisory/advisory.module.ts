import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AdvisoryController } from './advisory.controller';
import { AdvisoryService } from './advisory.service';
import { AdminGuard } from '../admin/admin.guard';

@Module({
  imports: [JwtModule.register({})],
  controllers: [AdvisoryController],
  providers: [AdvisoryService, AdminGuard],
})
export class AdvisoryModule {}
