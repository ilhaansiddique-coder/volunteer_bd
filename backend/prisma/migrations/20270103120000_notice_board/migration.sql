ALTER TABLE "Notice"
  ADD COLUMN "category" TEXT NOT NULL DEFAULT 'ANNOUNCEMENT',
  ADD COLUMN "status" TEXT NOT NULL DEFAULT 'DRAFT',
  ADD COLUMN "expiresAt" TIMESTAMP(3),
  ADD COLUMN "pinned" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "fileName" TEXT,
  ADD COLUMN "fileMime" TEXT,
  ADD COLUMN "fileSize" INTEGER,
  ADD COLUMN "fileData" BYTEA;
UPDATE "Notice" SET "status" = CASE WHEN "published" THEN 'PUBLISHED' ELSE 'DRAFT' END;
ALTER TABLE "Notice" ALTER COLUMN "published" SET DEFAULT false;
CREATE INDEX "Notice_status_publishedAt_idx" ON "Notice"("status", "publishedAt");
CREATE INDEX "Notice_category_idx" ON "Notice"("category");
