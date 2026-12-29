import { PrismaClient } from '@prisma/client';
import seedData from './geo-seed.json';

const prisma = new PrismaClient();

async function main() {
  console.log('==> Geo seed running...');
  for (const div of seedData.divisions) {
    const division = await prisma.geoDivision.upsert({
      where: { nameEn: div.nameEn },
      update: { nameBn: div.nameBn, sortOrder: div.sortOrder },
      create: { nameEn: div.nameEn, nameBn: div.nameBn, sortOrder: div.sortOrder },
    });
    for (const dist of div.districts) {
      const district = await prisma.geoDistrict.upsert({
        where: { divisionId_nameEn: { divisionId: division.id, nameEn: dist.nameEn } },
        update: { nameBn: dist.nameBn, sortOrder: dist.sortOrder },
        create: {
          divisionId: division.id,
          nameEn: dist.nameEn,
          nameBn: dist.nameBn,
          sortOrder: dist.sortOrder,
        },
      });
      for (const station of dist.stations) {
        await prisma.geoPoliceStation.upsert({
          where: { districtId_nameEn: { districtId: district.id, nameEn: station.nameEn } },
          update: { nameBn: station.nameBn, sortOrder: station.sortOrder },
          create: {
            districtId: district.id,
            nameEn: station.nameEn,
            nameBn: station.nameBn,
            sortOrder: station.sortOrder,
          },
        });
      }
    }
  }
  console.log('==> Geo seed complete');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
