CREATE TABLE "GalleryCategory" (
  "id" TEXT NOT NULL PRIMARY KEY, "nameEn" TEXT NOT NULL, "nameBn" TEXT, "slug" TEXT NOT NULL UNIQUE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE TABLE "GalleryAlbum" (
  "id" TEXT NOT NULL PRIMARY KEY, "titleEn" TEXT NOT NULL, "titleBn" TEXT,
  "descriptionEn" TEXT, "descriptionBn" TEXT, "slug" TEXT NOT NULL UNIQUE,
  "eventDate" DATE, "categoryId" TEXT REFERENCES "GalleryCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "coverPhotoId" TEXT, "featured" BOOLEAN NOT NULL DEFAULT false, "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "sortOrder" INTEGER NOT NULL DEFAULT 0, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "GalleryAlbum_status_eventDate_idx" ON "GalleryAlbum"("status", "eventDate");
CREATE INDEX "GalleryAlbum_categoryId_idx" ON "GalleryAlbum"("categoryId");
CREATE TABLE "GalleryPhoto" (
  "id" TEXT NOT NULL PRIMARY KEY, "albumId" TEXT NOT NULL REFERENCES "GalleryAlbum"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "caption" TEXT, "legacyUrl" TEXT, "imageData" BYTEA, "thumbData" BYTEA, "width" INTEGER, "height" INTEGER,
  "sizeBytes" INTEGER, "sortOrder" INTEGER NOT NULL DEFAULT 0, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "GalleryPhoto_albumId_sortOrder_idx" ON "GalleryPhoto"("albumId", "sortOrder");
INSERT INTO "GalleryCategory" ("id","nameEn","slug","updatedAt")
  SELECT 'legacy-cat-' || md5("category"), "category", 'legacy-' || md5("category"), CURRENT_TIMESTAMP
  FROM (SELECT DISTINCT "category" FROM "GalleryImage") c;
INSERT INTO "GalleryAlbum" ("id","titleEn","slug","categoryId","status","featured","updatedAt")
  SELECT 'legacy-album-' || md5("category" || ':' || "published"::text), "category",
    'legacy-' || md5("category" || ':' || "published"::text), 'legacy-cat-' || md5("category"),
    CASE WHEN "published" THEN 'PUBLISHED' ELSE 'DRAFT' END, false, CURRENT_TIMESTAMP
  FROM (SELECT DISTINCT "category", "published" FROM "GalleryImage") c;
INSERT INTO "GalleryPhoto" ("id","albumId","caption","legacyUrl","sortOrder","createdAt")
  SELECT 'legacy-photo-' || "id", 'legacy-album-' || md5("category" || ':' || "published"::text),
    COALESCE("titleBn","titleEn"), "image", "order", "createdAt" FROM "GalleryImage";
UPDATE "GalleryAlbum" a SET "coverPhotoId" = (
  SELECT p."id" FROM "GalleryPhoto" p WHERE p."albumId" = a."id" ORDER BY p."sortOrder", p."id" LIMIT 1
) WHERE a."id" LIKE 'legacy-album-%';

UPDATE "NavigationMenu" SET "href" = '/pages/photo-gallery' WHERE "href" = '/gallery';
