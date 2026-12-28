import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AdminGuard } from '../admin/admin.guard';
import { FeedbackController } from './feedback.controller';
import { FeedbackService } from './feedback.service';

@Module({
  imports: [JwtModule.register({})],
  controllers: [FeedbackController],
  providers: [FeedbackService, AdminGuard],
})
export class FeedbackModule {}
