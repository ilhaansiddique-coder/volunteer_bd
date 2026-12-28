CREATE TABLE "GrantExpenditure" (
  "id" TEXT NOT NULL,
  "titleEn" TEXT NOT NULL,
  "titleBn" TEXT NOT NULL,
  "descriptionEn" TEXT NOT NULL,
  "descriptionBn" TEXT NOT NULL,
  "publishedOn" DATE NOT NULL,
  "fiscalYear" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "pdfName" TEXT NOT NULL,
  "pdfData" BYTEA NOT NULL,
  "coverType" TEXT,
  "coverData" BYTEA,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "GrantExpenditure_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "GrantExpenditure_status_publishedOn_idx" ON "GrantExpenditure"("status", "publishedOn");
CREATE INDEX "GrantExpenditure_fiscalYear_category_idx" ON "GrantExpenditure"("fiscalYear", "category");
