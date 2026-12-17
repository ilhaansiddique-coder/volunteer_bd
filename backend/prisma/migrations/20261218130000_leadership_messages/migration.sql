CREATE TYPE "LeadershipRole" AS ENUM ('CHAIRMAN', 'SECRETARY');

CREATE TABLE "LeadershipMessage" (
    "id" TEXT NOT NULL,
    "role" "LeadershipRole" NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameBn" TEXT,
    "messageEn" TEXT NOT NULL,
    "messageBn" TEXT,
    "image" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,
    "style" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "LeadershipMessage_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "LeadershipMessage_role_key" ON "LeadershipMessage"("role");
CREATE INDEX "LeadershipMessage_enabled_order_idx"
    ON "LeadershipMessage"("enabled", "order");
