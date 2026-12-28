ALTER TABLE "Circular" ADD COLUMN "focusArea" TEXT;
CREATE INDEX "Circular_kind_focusArea_status_idx" ON "Circular"("kind", "focusArea", "status");
