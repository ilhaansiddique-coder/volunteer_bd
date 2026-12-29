import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../admin/admin.guard';
import {
  GeoDistrictDto,
  GeoDivisionDto,
  GeoStationDto,
  UpdateGeoDistrictDto,
  UpdateGeoDivisionDto,
  UpdateGeoStationDto,
} from './geo.dto';
import { GeoService } from './geo.service';

@ApiTags('geo')
@Controller()
export class GeoController {
  constructor(private readonly geoService: GeoService) {}

  @Get('public/geo')
  tree() {
    return this.geoService.publicTree();
  }

  @Get('admin/geo/divisions')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  listDivisions() {
    return this.geoService.listDivisions();
  }

  @Post('admin/geo/divisions')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  createDivision(@Body() dto: GeoDivisionDto) {
    return this.geoService.createDivision(dto);
  }

  @Put('admin/geo/divisions/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  updateDivision(@Param('id') id: string, @Body() dto: UpdateGeoDivisionDto) {
    return this.geoService.updateDivision(id, dto);
  }

  @Delete('admin/geo/divisions/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  deleteDivision(@Param('id') id: string) {
    return this.geoService.deleteDivision(id);
  }

  @Get('admin/geo/districts')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  listDistricts(@Query('divisionId') divisionId?: string) {
    return this.geoService.listDistricts(divisionId);
  }

  @Post('admin/geo/districts')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  createDistrict(@Body() dto: GeoDistrictDto) {
    return this.geoService.createDistrict(dto);
  }

  @Put('admin/geo/districts/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  updateDistrict(@Param('id') id: string, @Body() dto: UpdateGeoDistrictDto) {
    return this.geoService.updateDistrict(id, dto);
  }

  @Delete('admin/geo/districts/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  deleteDistrict(@Param('id') id: string) {
    return this.geoService.deleteDistrict(id);
  }

  @Get('admin/geo/police-stations')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  listStations(@Query('districtId') districtId?: string) {
    return this.geoService.listStations(districtId);
  }

  @Post('admin/geo/police-stations')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  createStation(@Body() dto: GeoStationDto) {
    return this.geoService.createStation(dto);
  }

  @Put('admin/geo/police-stations/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  updateStation(@Param('id') id: string, @Body() dto: UpdateGeoStationDto) {
    return this.geoService.updateStation(id, dto);
  }

  @Delete('admin/geo/police-stations/:id')
  @ApiBearerAuth()
  @UseGuards(AdminGuard)
  deleteStation(@Param('id') id: string) {
    return this.geoService.deleteStation(id);
  }
}
