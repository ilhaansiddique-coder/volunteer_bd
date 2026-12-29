-- CreateTable
CREATE TABLE "AdvisoryMember" (
    "id" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameBn" TEXT NOT NULL,
    "designationEn" TEXT NOT NULL,
    "designationBn" TEXT NOT NULL,
    "organizationEn" TEXT NOT NULL,
    "organizationBn" TEXT NOT NULL,
    "email" TEXT,
    "emailPublic" BOOLEAN NOT NULL DEFAULT false,
    "photoData" BYTEA,
    "photoMime" TEXT,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdvisoryMember_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AdvisoryMember_status_displayOrder_idx" ON "AdvisoryMember"("status", "displayOrder");
