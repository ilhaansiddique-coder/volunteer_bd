ALTER TABLE "Donation"
  ADD COLUMN IF NOT EXISTS "paymentCategory" TEXT,
  ADD COLUMN IF NOT EXISTS "paymentChannel" TEXT,
  ADD COLUMN IF NOT EXISTS "accountNumberPaidTo" TEXT,
  ADD COLUMN IF NOT EXISTS "senderAccount" TEXT,
  ADD COLUMN IF NOT EXISTS "paymentTrxId" TEXT,
  ADD COLUMN IF NOT EXISTS "paidAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "receipt" TEXT,
  ADD COLUMN IF NOT EXISTS "verificationStatus" TEXT NOT NULL DEFAULT 'PENDING_VERIFICATION',
  ADD COLUMN IF NOT EXISTS "verificationNote" TEXT,
  ADD COLUMN IF NOT EXISTS "verifiedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "verifiedByEmail" TEXT;

CREATE INDEX IF NOT EXISTS "Donation_paymentTrxId_idx" ON "Donation"("paymentTrxId");
CREATE INDEX IF NOT EXISTS "Donation_verificationStatus_idx" ON "Donation"("verificationStatus");

ALTER TABLE "Member"
  ADD COLUMN IF NOT EXISTS "paymentCategory" TEXT,
  ADD COLUMN IF NOT EXISTS "paymentChannel" TEXT,
  ADD COLUMN IF NOT EXISTS "accountPaidTo" TEXT,
  ADD COLUMN IF NOT EXISTS "senderAccount" TEXT,
  ADD COLUMN IF NOT EXISTS "verificationStatus" TEXT NOT NULL DEFAULT 'NOT_REQUIRED',
  ADD COLUMN IF NOT EXISTS "verificationNote" TEXT,
  ADD COLUMN IF NOT EXISTS "verifiedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "verifiedByEmail" TEXT;

CREATE INDEX IF NOT EXISTS "Member_trxId_idx" ON "Member"("trxId");
CREATE INDEX IF NOT EXISTS "Member_verificationStatus_idx" ON "Member"("verificationStatus");

ALTER TABLE "Registration"
  ADD COLUMN IF NOT EXISTS "paymentCategory" TEXT,
  ADD COLUMN IF NOT EXISTS "paymentChannel" TEXT,
  ADD COLUMN IF NOT EXISTS "accountPaidTo" TEXT,
  ADD COLUMN IF NOT EXISTS "senderAccount" TEXT,
  ADD COLUMN IF NOT EXISTS "verificationStatus" TEXT NOT NULL DEFAULT 'NOT_REQUIRED',
  ADD COLUMN IF NOT EXISTS "verificationNote" TEXT,
  ADD COLUMN IF NOT EXISTS "verifiedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "verifiedByEmail" TEXT;

CREATE INDEX IF NOT EXISTS "Registration_bkashTrxId_idx" ON "Registration"("bkashTrxId");
CREATE INDEX IF NOT EXISTS "Registration_verificationStatus_idx" ON "Registration"("verificationStatus");
