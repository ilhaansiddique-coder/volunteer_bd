import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import type {
  GeoDistrictDto,
  GeoDivisionDto,
  GeoStationDto,
  UpdateGeoDistrictDto,
  UpdateGeoDivisionDto,
  UpdateGeoStationDto,
} from './geo.dto';

const clean = (v?: string) => {
  const t = v?.trim();
  return t ? t : null;
};

@Injectable()
export class GeoService {
  constructor(private readonly prisma: PrismaService) {}

  async publicTree() {
    const divisions = await this.prisma.geoDivision.findMany({
      orderBy: [{ sortOrder: 'asc' }, { nameEn: 'asc' }],
      include: {
        districts: {
          orderBy: [{ sortOrder: 'asc' }, { nameEn: 'asc' }],
          include: {
            stations: {
              orderBy: [{ sortOrder: 'asc' }, { nameEn: 'asc' }],
              select: { id: true, nameEn: true, nameBn: true },
            },
          },
        },
      },
    });
    return divisions.map((div) => ({
      id: div.id,
      nameEn: div.nameEn,
      nameBn: div.nameBn,
      districts: div.districts.map((d) => ({
        id: d.id,
        nameEn: d.nameEn,
        nameBn: d.nameBn,
        stations: d.stations,
      })),
    }));
  }

  // ---------------- Divisions ----------------

  listDivisions() {
    return this.prisma.geoDivision.findMany({
      orderBy: [{ sortOrder: 'asc' }, { nameEn: 'asc' }],
      include: { _count: { select: { districts: true } } },
    });
  }

  async createDivision(dto: GeoDivisionDto) {
    const nameEn = dto.nameEn.trim();
    const exists = await this.prisma.geoDivision.findUnique({ where: { nameEn } });
    if (exists) throw new ConflictException('A division with this English name already exists');
    return this.prisma.geoDivision.create({
      data: { nameEn, nameBn: clean(dto.nameBn), sortOrder: dto.sortOrder ?? 0 },
    });
  }

  async updateDivision(id: string, dto: UpdateGeoDivisionDto) {
    const existing = await this.prisma.geoDivision.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Division not found');
    const nameEn = dto.nameEn?.trim() ?? existing.nameEn;
    if (nameEn !== existing.nameEn) {
      const taken = await this.prisma.geoDivision.findUnique({ where: { nameEn } });
      if (taken) throw new ConflictException('A division with this English name already exists');
    }
    return this.prisma.geoDivision.update({
      where: { id },
      data: {
        nameEn,
        nameBn: dto.nameBn === undefined ? existing.nameBn : clean(dto.nameBn),
        sortOrder: dto.sortOrder ?? existing.sortOrder,
      },
    });
  }

  async deleteDivision(id: string) {
    const existing = await this.prisma.geoDivision.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Division not found');
    await this.prisma.geoDivision.delete({ where: { id } });
    return { success: true };
  }

  // ---------------- Districts ----------------

  listDistricts(divisionId?: string) {
    return this.prisma.geoDistrict.findMany({
      where: divisionId ? { divisionId } : undefined,
      orderBy: [{ sortOrder: 'asc' }, { nameEn: 'asc' }],
      include: {
        division: { select: { id: true, nameEn: true, nameBn: true } },
        _count: { select: { stations: true } },
      },
    });
  }

  async createDistrict(dto: GeoDistrictDto) {
    const division = await this.prisma.geoDivision.findUnique({ where: { id: dto.divisionId } });
    if (!division) throw new NotFoundException('Division not found');
    const nameEn = dto.nameEn.trim();
    const exists = await this.prisma.geoDistrict.findUnique({
      where: { divisionId_nameEn: { divisionId: dto.divisionId, nameEn } },
    });
    if (exists) throw new ConflictException('A district with this name already exists in that division');
    return this.prisma.geoDistrict.create({
      data: {
        divisionId: dto.divisionId,
        nameEn,
        nameBn: clean(dto.nameBn),
        sortOrder: dto.sortOrder ?? 0,
      },
      include: { division: { select: { id: true, nameEn: true, nameBn: true } } },
    });
  }

  async updateDistrict(id: string, dto: UpdateGeoDistrictDto) {
    const existing = await this.prisma.geoDistrict.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('District not found');
    const divisionId = dto.divisionId ?? existing.divisionId;
    const nameEn = dto.nameEn?.trim() ?? existing.nameEn;
    if (divisionId !== existing.divisionId) {
      const div = await this.prisma.geoDivision.findUnique({ where: { id: divisionId } });
      if (!div) throw new NotFoundException('Division not found');
    }
    if (divisionId !== existing.divisionId || nameEn !== existing.nameEn) {
      const taken = await this.prisma.geoDistrict.findUnique({
        where: { divisionId_nameEn: { divisionId, nameEn } },
      });
      if (taken && taken.id !== id) {
        throw new ConflictException('A district with this name already exists in that division');
      }
    }
    return this.prisma.geoDistrict.update({
      where: { id },
      data: {
        divisionId,
        nameEn,
        nameBn: dto.nameBn === undefined ? existing.nameBn : clean(dto.nameBn),
        sortOrder: dto.sortOrder ?? existing.sortOrder,
      },
      include: { division: { select: { id: true, nameEn: true, nameBn: true } } },
    });
  }

  async deleteDistrict(id: string) {
    const existing = await this.prisma.geoDistrict.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('District not found');
    await this.prisma.geoDistrict.delete({ where: { id } });
    return { success: true };
  }

  // ---------------- Police stations ----------------

  listStations(districtId?: string) {
    return this.prisma.geoPoliceStation.findMany({
      where: districtId ? { districtId } : undefined,
      orderBy: [{ sortOrder: 'asc' }, { nameEn: 'asc' }],
      include: {
        district: {
          select: {
            id: true,
            nameEn: true,
            nameBn: true,
            division: { select: { id: true, nameEn: true, nameBn: true } },
          },
        },
      },
    });
  }

  async createStation(dto: GeoStationDto) {
    const district = await this.prisma.geoDistrict.findUnique({ where: { id: dto.districtId } });
    if (!district) throw new NotFoundException('District not found');
    const nameEn = dto.nameEn.trim();
    const exists = await this.prisma.geoPoliceStation.findUnique({
      where: { districtId_nameEn: { districtId: dto.districtId, nameEn } },
    });
    if (exists) throw new ConflictException('A police station with this name already exists in that district');
    return this.prisma.geoPoliceStation.create({
      data: {
        districtId: dto.districtId,
        nameEn,
        nameBn: clean(dto.nameBn),
        sortOrder: dto.sortOrder ?? 0,
      },
      include: { district: { select: { id: true, nameEn: true } } },
    });
  }

  async updateStation(id: string, dto: UpdateGeoStationDto) {
    const existing = await this.prisma.geoPoliceStation.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Police station not found');
    const districtId = dto.districtId ?? existing.districtId;
    const nameEn = dto.nameEn?.trim() ?? existing.nameEn;
    if (districtId !== existing.districtId) {
      const dist = await this.prisma.geoDistrict.findUnique({ where: { id: districtId } });
      if (!dist) throw new NotFoundException('District not found');
    }
    if (districtId !== existing.districtId || nameEn !== existing.nameEn) {
      const taken = await this.prisma.geoPoliceStation.findUnique({
        where: { districtId_nameEn: { districtId, nameEn } },
      });
      if (taken && taken.id !== id) {
        throw new ConflictException('A police station with this name already exists in that district');
      }
    }
    return this.prisma.geoPoliceStation.update({
      where: { id },
      data: {
        districtId,
        nameEn,
        nameBn: dto.nameBn === undefined ? existing.nameBn : clean(dto.nameBn),
        sortOrder: dto.sortOrder ?? existing.sortOrder,
      },
      include: { district: { select: { id: true, nameEn: true } } },
    });
  }

  async deleteStation(id: string) {
    const existing = await this.prisma.geoPoliceStation.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Police station not found');
    await this.prisma.geoPoliceStation.delete({ where: { id } });
    return { success: true };
  }
}
