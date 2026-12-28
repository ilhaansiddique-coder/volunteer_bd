CREATE TABLE "AnnualReport" (
  "id" TEXT NOT NULL,
  "titleEn" TEXT NOT NULL,
  "titleBn" TEXT NOT NULL,
  "descriptionEn" TEXT NOT NULL,
  "descriptionBn" TEXT NOT NULL,
  "publishedOn" DATE NOT NULL,
  "fiscalYear" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "pdfName" TEXT NOT NULL,
  "pdfData" BYTEA NOT NULL,
  "coverType" TEXT,
  "coverData" BYTEA,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AnnualReport_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AnnualReport_status_publishedOn_idx" ON "AnnualReport"("status", "publishedOn");
CREATE INDEX "AnnualReport_fiscalYear_idx" ON "AnnualReport"("fiscalYear");
