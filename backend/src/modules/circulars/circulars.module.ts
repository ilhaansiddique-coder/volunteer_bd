import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AdminGuard } from '../admin/admin.guard';
import { CircularsController } from './circulars.controller';
import { CircularsService } from './circulars.service';
import { CareerApplicationsController } from './career-applications.controller';
import { CareerApplicationsService } from './career-applications.service';
import { InternshipsController } from './internships.controller';
import { VolunteerCircularsController } from './volunteer-circulars.controller';

@Module({
  imports: [JwtModule.register({})],
  controllers: [CircularsController, CareerApplicationsController, InternshipsController, VolunteerCircularsController],
  providers: [CircularsService, CareerApplicationsService, AdminGuard],
})
export class CircularsModule {}
