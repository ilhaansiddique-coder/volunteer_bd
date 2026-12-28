import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AdminGuard } from '../admin/admin.guard';
import { MediaCoverageController } from './media-coverage.controller';
import { MediaCoverageService } from './media-coverage.service';

@Module({
  imports: [JwtModule.register({})],
  controllers: [MediaCoverageController],
  providers: [MediaCoverageService, AdminGuard],
})
export class MediaCoverageModule {}
