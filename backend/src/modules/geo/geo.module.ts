import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { GeoController } from './geo.controller';
import { GeoService } from './geo.service';
import { AdminGuard } from '../admin/admin.guard';

@Module({
  imports: [JwtModule.register({})],
  controllers: [GeoController],
  providers: [GeoService, AdminGuard],
})
export class GeoModule {}
