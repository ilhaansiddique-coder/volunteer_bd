CREATE TABLE "MediaType" (
  "id" TEXT NOT NULL,
  "nameEn" TEXT NOT NULL,
  "nameBn" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MediaType_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "MediaType_nameEn_key" ON "MediaType"("nameEn");
INSERT INTO "MediaType" ("id", "nameEn", "nameBn", "updatedAt") VALUES
  ('NEWSPAPER', 'Newspaper', 'সংবাদপত্র', CURRENT_TIMESTAMP),
  ('ONLINE_PORTAL', 'Online Portal', 'অনলাইন পোর্টাল', CURRENT_TIMESTAMP),
  ('TV', 'TV', 'টেলিভিশন', CURRENT_TIMESTAMP),
  ('OTHER', 'Other', 'অন্যান্য', CURRENT_TIMESTAMP);
INSERT INTO "MediaType" ("id", "nameEn", "updatedAt")
  SELECT DISTINCT "mediaType", "mediaType", CURRENT_TIMESTAMP FROM "MediaSource"
  WHERE "mediaType" NOT IN (SELECT "id" FROM "MediaType");
ALTER TABLE "MediaSource" ADD CONSTRAINT "MediaSource_mediaType_fkey"
  FOREIGN KEY ("mediaType") REFERENCES "MediaType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "MediaSource_mediaType_idx" ON "MediaSource"("mediaType");
