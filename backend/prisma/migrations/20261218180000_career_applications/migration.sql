ALTER TABLE "Circular" ADD COLUMN "onlineEnabled" BOOLEAN NOT NULL DEFAULT false;
UPDATE "Circular" SET "onlineEnabled" = true WHERE "applicationUrl" IS NOT NULL AND "applicationUrl" <> '';

CREATE TABLE "CareerApplication" (
    "id" TEXT NOT NULL,
    "circularId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "education" TEXT NOT NULL,
    "experience" TEXT,
    "coverLetter" TEXT,
    "cvName" TEXT NOT NULL,
    "cvData" BYTEA NOT NULL,
    "consentAt" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'SUBMITTED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CareerApplication_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "CareerApplication_circularId_fkey" FOREIGN KEY ("circularId") REFERENCES "Circular"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "CareerApplication_circularId_email_key" ON "CareerApplication"("circularId", "email");
CREATE INDEX "CareerApplication_status_createdAt_idx" ON "CareerApplication"("status", "createdAt");
