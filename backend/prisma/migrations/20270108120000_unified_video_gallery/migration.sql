ALTER TABLE "GalleryPhoto" ADD COLUMN "mediaType" TEXT NOT NULL DEFAULT 'PHOTO',
  ADD COLUMN "sourceType" TEXT NOT NULL DEFAULT 'UPLOAD', ADD COLUMN "externalUrl" TEXT,
  ADD COLUMN "posterUrl" TEXT, ADD COLUMN "hasPoster" BOOLEAN NOT NULL DEFAULT false, ADD COLUMN "durationSeconds" INTEGER, ADD COLUMN "videoUploadId" TEXT;
CREATE UNIQUE INDEX "GalleryPhoto_videoUploadId_key" ON "GalleryPhoto"("videoUploadId");
CREATE TABLE "GalleryVideoUpload" (
  "id" TEXT NOT NULL PRIMARY KEY, "albumId" TEXT NOT NULL REFERENCES "GalleryAlbum"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "mime" TEXT NOT NULL, "size" INTEGER NOT NULL, "chunkSize" INTEGER NOT NULL,
  "completed" BOOLEAN NOT NULL DEFAULT false, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "GalleryVideoUpload_albumId_idx" ON "GalleryVideoUpload"("albumId");
ALTER TABLE "GalleryPhoto" ADD CONSTRAINT "GalleryPhoto_videoUploadId_fkey"
  FOREIGN KEY ("videoUploadId") REFERENCES "GalleryVideoUpload"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE TABLE "GalleryVideoChunk" (
  "id" TEXT NOT NULL PRIMARY KEY, "uploadId" TEXT NOT NULL REFERENCES "GalleryVideoUpload"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "index" INTEGER NOT NULL, "data" BYTEA NOT NULL
);
CREATE UNIQUE INDEX "GalleryVideoChunk_uploadId_index_key" ON "GalleryVideoChunk"("uploadId", "index");
