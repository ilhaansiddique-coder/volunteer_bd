CREATE TABLE "NoticeCategory" (
  "id" TEXT NOT NULL,
  "nameEn" TEXT NOT NULL,
  "nameBn" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "NoticeCategory_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "NoticeCategory_nameEn_key" ON "NoticeCategory"("nameEn");
INSERT INTO "NoticeCategory" ("id", "nameEn", "nameBn", "updatedAt") VALUES
  ('ANNOUNCEMENT', 'Announcement', 'ঘোষণা', CURRENT_TIMESTAMP),
  ('MEETING', 'Meeting', 'সভা', CURRENT_TIMESTAMP),
  ('EVENT', 'Event', 'অনুষ্ঠান', CURRENT_TIMESTAMP),
  ('PROGRAM', 'Program', 'কর্মসূচি', CURRENT_TIMESTAMP),
  ('VOLUNTEER', 'Volunteer', 'স্বেচ্ছাসেবক', CURRENT_TIMESTAMP),
  ('REGISTRATION', 'Registration', 'নিবন্ধন', CURRENT_TIMESTAMP),
  ('OFFICIAL', 'Official', 'দাপ্তরিক', CURRENT_TIMESTAMP);
ALTER TABLE "Notice" ADD CONSTRAINT "Notice_category_fkey"
  FOREIGN KEY ("category") REFERENCES "NoticeCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
