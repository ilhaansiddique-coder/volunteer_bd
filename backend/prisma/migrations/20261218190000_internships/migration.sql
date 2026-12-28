ALTER TABLE "Circular"
  ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'CAREER',
  ADD COLUMN "departmentEn" TEXT,
  ADD COLUMN "departmentBn" TEXT;
CREATE INDEX "Circular_kind_status_publicationDate_idx" ON "Circular"("kind", "status", "publicationDate");
