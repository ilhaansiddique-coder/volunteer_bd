ALTER TABLE "NavigationMenu"
ADD COLUMN "labelEnKey" TEXT,
ADD COLUMN "labelBnKey" TEXT;

UPDATE "NavigationMenu"
SET
    "labelEnKey" = LOWER(BTRIM("labelEn")),
    "labelBnKey" = NULLIF(LOWER(BTRIM("labelBn")), '');

ALTER TABLE "NavigationMenu"
ALTER COLUMN "labelEnKey" SET NOT NULL;

CREATE UNIQUE INDEX "NavigationMenu_labelEnKey_key" ON "NavigationMenu"("labelEnKey");
CREATE UNIQUE INDEX "NavigationMenu_labelBnKey_key" ON "NavigationMenu"("labelBnKey");
