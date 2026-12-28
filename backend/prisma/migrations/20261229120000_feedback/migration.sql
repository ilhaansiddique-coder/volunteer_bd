CREATE TABLE "Feedback" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "contact" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "details" TEXT NOT NULL,
  "attachmentName" TEXT,
  "attachmentType" TEXT,
  "attachmentData" BYTEA,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "response" TEXT,
  "responsePublic" BOOLEAN NOT NULL DEFAULT false,
  "publishSummary" BOOLEAN NOT NULL DEFAULT false,
  "publicSubject" TEXT,
  "internalNotes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Feedback_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Feedback_status_createdAt_idx" ON "Feedback"("status", "createdAt");
CREATE INDEX "Feedback_category_createdAt_idx" ON "Feedback"("category", "createdAt");
