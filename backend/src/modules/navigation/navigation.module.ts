import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AdminGuard } from '../admin/admin.guard';
import { NavigationController } from './navigation.controller';
import { NavigationService } from './navigation.service';

@Module({
  imports: [JwtModule.register({})],
  controllers: [NavigationController],
  providers: [NavigationService, AdminGuard],
})
export class NavigationModule {}
