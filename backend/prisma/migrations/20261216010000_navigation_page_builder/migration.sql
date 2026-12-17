ALTER TABLE "NavigationPage"
ADD COLUMN "draftLayout" JSONB,
ADD COLUMN "publishedLayout" JSONB,
ADD COLUMN "publishedAt" TIMESTAMP(3);
