import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AdminGuard } from '../admin/admin.guard';
import { GalleryController } from './gallery.controller';
import { GalleryService } from './gallery.service';
import { GalleryVideoService } from './gallery-video.service';

@Module({
  imports: [JwtModule.register({})],
  controllers: [GalleryController],
  providers: [GalleryService, GalleryVideoService, AdminGuard],
})
export class GalleryModule {}
