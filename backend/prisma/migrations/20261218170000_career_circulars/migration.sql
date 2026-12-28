CREATE TABLE "Circular" (
    "id" TEXT NOT NULL,
    "titleEn" TEXT NOT NULL,
    "titleBn" TEXT NOT NULL,
    "descriptionEn" TEXT NOT NULL,
    "descriptionBn" TEXT NOT NULL,
    "publicationDate" DATE NOT NULL,
    "deadline" DATE NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "applicationUrl" TEXT,
    "pdfName" TEXT,
    "pdfData" BYTEA,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Circular_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Circular_status_publicationDate_idx" ON "Circular"("status", "publicationDate");
