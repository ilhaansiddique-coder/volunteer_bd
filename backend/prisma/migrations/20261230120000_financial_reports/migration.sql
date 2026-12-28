CREATE TABLE "FinancialReport" (
  "id" TEXT NOT NULL,
  "titleEn" TEXT NOT NULL,
  "titleBn" TEXT NOT NULL,
  "descriptionEn" TEXT NOT NULL,
  "descriptionBn" TEXT NOT NULL,
  "publishedOn" DATE NOT NULL,
  "fiscalYear" TEXT NOT NULL,
  "reportType" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "pdfName" TEXT NOT NULL,
  "pdfData" BYTEA NOT NULL,
  "coverType" TEXT,
  "coverData" BYTEA,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "FinancialReport_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "FinancialReport_status_publishedOn_idx" ON "FinancialReport"("status", "publishedOn");
CREATE INDEX "FinancialReport_fiscalYear_reportType_idx" ON "FinancialReport"("fiscalYear", "reportType");
