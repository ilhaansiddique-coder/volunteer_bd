import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AdminGuard } from '../admin/admin.guard';
import { FinancialReportsController } from './financial-reports.controller';
import { FinancialReportsService } from './financial-reports.service';

@Module({
  imports: [JwtModule.register({})],
  controllers: [FinancialReportsController],
  providers: [FinancialReportsService, AdminGuard],
})
export class FinancialReportsModule {}
