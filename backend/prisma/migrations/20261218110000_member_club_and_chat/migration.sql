CREATE TYPE "ClubApplicationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

ALTER TABLE "Member"
    ADD COLUMN "clubApplicationStatus" "ClubApplicationStatus",
    ADD COLUMN "clubApplicationDetails" TEXT,
    ADD COLUMN "clubAppliedAt" TIMESTAMP(3),
    ADD COLUMN "clubAdminNote" TEXT;

ALTER TABLE "Member" DROP CONSTRAINT IF EXISTS "Member_userId_fkey";
ALTER TABLE "Member"
    ADD CONSTRAINT "Member_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "MemberChatMessage" (
    "id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "MemberChatMessage_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "MemberChatMessage_category_createdAt_idx"
    ON "MemberChatMessage"("category", "createdAt");
CREATE INDEX "MemberChatMessage_userId_category_idx"
    ON "MemberChatMessage"("userId", "category");

ALTER TABLE "MemberChatMessage"
    ADD CONSTRAINT "MemberChatMessage_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
