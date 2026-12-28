import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AdminGuard } from '../admin/admin.guard';
import { GrantsExpenditureController } from './grants-expenditure.controller';
import { GrantsExpenditureService } from './grants-expenditure.service';
import { GrantCategoriesService } from './grant-categories.service';

@Module({
  imports: [JwtModule.register({})],
  controllers: [GrantsExpenditureController],
  providers: [GrantsExpenditureService, GrantCategoriesService, AdminGuard],
})
export class GrantsExpenditureModule {}
