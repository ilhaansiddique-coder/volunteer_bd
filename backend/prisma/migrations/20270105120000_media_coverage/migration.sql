CREATE TABLE "MediaSource" (
  "id" TEXT NOT NULL, "nameEn" TEXT NOT NULL, "nameBn" TEXT, "mediaType" TEXT NOT NULL,
  "logoMime" TEXT, "logoData" BYTEA, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "MediaSource_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "MediaSource_nameEn_key" ON "MediaSource"("nameEn");
CREATE TABLE "MediaCoverage" (
  "id" TEXT NOT NULL, "sourceId" TEXT NOT NULL, "publishedOn" DATE NOT NULL,
  "headlineEn" TEXT NOT NULL, "headlineBn" TEXT, "descriptionEn" TEXT NOT NULL, "descriptionBn" TEXT,
  "newsUrl" TEXT, "logoMime" TEXT, "logoData" BYTEA, "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "featured" BOOLEAN NOT NULL DEFAULT false, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "MediaCoverage_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "MediaCoverage_newsUrl_key" ON "MediaCoverage"("newsUrl");
CREATE INDEX "MediaCoverage_status_publishedOn_idx" ON "MediaCoverage"("status", "publishedOn");
CREATE INDEX "MediaCoverage_sourceId_idx" ON "MediaCoverage"("sourceId");
ALTER TABLE "MediaCoverage" ADD CONSTRAINT "MediaCoverage_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "MediaSource"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
