-- A guest-supplied reference is a claim, separate from the verified relation.
ALTER TABLE "Donation" ADD COLUMN "requestedMemberId" TEXT;
ALTER TABLE "Donation" ADD COLUMN "memberDbId" TEXT;
CREATE INDEX "Donation_memberDbId_idx" ON "Donation"("memberDbId");
ALTER TABLE "Donation" ADD CONSTRAINT "Donation_memberDbId_fkey"
  FOREIGN KEY ("memberDbId") REFERENCES "Member"("id") ON DELETE SET NULL ON UPDATE CASCADE;
