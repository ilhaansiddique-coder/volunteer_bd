-- CreateTable
CREATE TABLE "GeoDivision" (
    "id" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameBn" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GeoDivision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GeoDistrict" (
    "id" TEXT NOT NULL,
    "divisionId" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameBn" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GeoDistrict_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GeoPoliceStation" (
    "id" TEXT NOT NULL,
    "districtId" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameBn" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GeoPoliceStation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GeoDivision_nameEn_key" ON "GeoDivision"("nameEn");

-- CreateIndex
CREATE INDEX "GeoDistrict_divisionId_idx" ON "GeoDistrict"("divisionId");

-- CreateIndex
CREATE UNIQUE INDEX "GeoDistrict_divisionId_nameEn_key" ON "GeoDistrict"("divisionId", "nameEn");

-- CreateIndex
CREATE INDEX "GeoPoliceStation_districtId_idx" ON "GeoPoliceStation"("districtId");

-- CreateIndex
CREATE UNIQUE INDEX "GeoPoliceStation_districtId_nameEn_key" ON "GeoPoliceStation"("districtId", "nameEn");

-- AddForeignKey
ALTER TABLE "GeoDistrict" ADD CONSTRAINT "GeoDistrict_divisionId_fkey" FOREIGN KEY ("divisionId") REFERENCES "GeoDivision"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeoPoliceStation" ADD CONSTRAINT "GeoPoliceStation_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "GeoDistrict"("id") ON DELETE CASCADE ON UPDATE CASCADE;
