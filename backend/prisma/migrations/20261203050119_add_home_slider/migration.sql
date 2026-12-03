-- AlterTable
ALTER TABLE "Member" ADD COLUMN     "billingCycle" TEXT NOT NULL DEFAULT 'ANNUAL',
ADD COLUMN     "lastPaidAt" TIMESTAMP(3),
ADD COLUMN     "validUntil" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "HomeSlider" (
    "id" TEXT NOT NULL,
    "titleEn" TEXT,
    "titleBn" TEXT,
    "image" TEXT NOT NULL,
    "link" TEXT,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HomeSlider_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MemberPayment" (
    "id" TEXT NOT NULL,
    "memberDbId" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'INITIAL',
    "periodLabel" TEXT,
    "amount" DECIMAL(14,2) NOT NULL,
    "paymentCategory" TEXT,
    "paymentChannel" TEXT,
    "accountPaidTo" TEXT,
    "senderAccount" TEXT,
    "trxId" TEXT,
    "receipt" TEXT,
    "verificationStatus" TEXT NOT NULL DEFAULT 'PENDING_VERIFICATION',
    "verificationNote" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "verifiedByEmail" TEXT,
    "periodStart" TIMESTAMP(3),
    "periodEnd" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MemberPayment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MemberPayment_memberDbId_idx" ON "MemberPayment"("memberDbId");

-- CreateIndex
CREATE INDEX "MemberPayment_memberId_idx" ON "MemberPayment"("memberId");

-- CreateIndex
CREATE INDEX "MemberPayment_verificationStatus_idx" ON "MemberPayment"("verificationStatus");

-- CreateIndex
CREATE INDEX "MemberPayment_trxId_idx" ON "MemberPayment"("trxId");

-- CreateIndex
CREATE INDEX "Member_validUntil_idx" ON "Member"("validUntil");

-- AddForeignKey
ALTER TABLE "MemberPayment" ADD CONSTRAINT "MemberPayment_memberDbId_fkey" FOREIGN KEY ("memberDbId") REFERENCES "Member"("id") ON DELETE CASCADE ON UPDATE CASCADE;
