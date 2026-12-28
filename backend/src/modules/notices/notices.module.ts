import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AdminGuard } from '../admin/admin.guard';
import { NoticesController } from './notices.controller';
import { NoticesService } from './notices.service';
import { NoticeCategoriesService } from './notice-categories.service';

@Module({
  imports: [JwtModule.register({})],
  controllers: [NoticesController],
  providers: [NoticesService, NoticeCategoriesService, AdminGuard],
})
export class NoticesModule {}
