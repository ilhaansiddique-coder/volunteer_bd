CREATE TABLE "NavigationFormSubmission" (
    "id" TEXT NOT NULL,
    "navigationPageId" TEXT NOT NULL,
    "blockId" TEXT NOT NULL,
    "answers" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "adminNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NavigationFormSubmission_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "NavigationFormSubmission_navigationPageId_status_createdAt_idx"
ON "NavigationFormSubmission"("navigationPageId", "status", "createdAt");

ALTER TABLE "NavigationFormSubmission"
ADD CONSTRAINT "NavigationFormSubmission_navigationPageId_fkey"
FOREIGN KEY ("navigationPageId") REFERENCES "NavigationPage"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
