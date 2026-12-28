import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AdminGuard } from '../admin/admin.guard';
import { AnnualReportsController } from './annual-reports.controller';
import { AnnualReportsService } from './annual-reports.service';

@Module({
  imports: [JwtModule.register({})],
  controllers: [AnnualReportsController],
  providers: [AnnualReportsService, AdminGuard],
})
export class AnnualReportsModule {}
