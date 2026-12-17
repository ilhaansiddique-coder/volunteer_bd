CREATE TABLE "NavigationMenu" (
    "id" TEXT NOT NULL,
    "labelEn" TEXT NOT NULL,
    "labelBn" TEXT,
    "descriptionEn" TEXT,
    "descriptionBn" TEXT,
    "href" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "parentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NavigationMenu_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "NavigationPage" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "titleEn" TEXT NOT NULL,
    "titleBn" TEXT,
    "bodyEn" TEXT NOT NULL DEFAULT '',
    "bodyBn" TEXT NOT NULL DEFAULT '',
    "navigationMenuId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NavigationPage_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "NavigationPage_slug_key" ON "NavigationPage"("slug");
CREATE UNIQUE INDEX "NavigationPage_navigationMenuId_key" ON "NavigationPage"("navigationMenuId");
CREATE INDEX "NavigationMenu_parentId_order_idx" ON "NavigationMenu"("parentId", "order");

ALTER TABLE "NavigationMenu"
ADD CONSTRAINT "NavigationMenu_parentId_fkey"
FOREIGN KEY ("parentId") REFERENCES "NavigationMenu"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "NavigationPage"
ADD CONSTRAINT "NavigationPage_navigationMenuId_fkey"
FOREIGN KEY ("navigationMenuId") REFERENCES "NavigationMenu"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
