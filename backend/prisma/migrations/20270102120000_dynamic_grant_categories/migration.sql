CREATE TABLE "GrantCategory" (
  "id" TEXT NOT NULL,
  "nameEn" TEXT NOT NULL,
  "nameBn" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "GrantCategory_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "GrantCategory_nameEn_key" ON "GrantCategory"("nameEn");
INSERT INTO "GrantCategory" ("id", "nameEn", "nameBn", "active", "updatedAt") VALUES
  ('GRANTS_RECEIVED', 'Grants Received', 'প্রাপ্ত অনুদান', true, CURRENT_TIMESTAMP),
  ('PROJECT_EXPENDITURE', 'Project Expenditure', 'প্রকল্প ব্যয়', true, CURRENT_TIMESTAMP),
  ('HUMANITARIAN_RELIEF', 'Humanitarian Relief', 'মানবিক সহায়তা', true, CURRENT_TIMESTAMP),
  ('OTHER', 'Other', 'অন্যান্য', true, CURRENT_TIMESTAMP);
ALTER TABLE "GrantExpenditure" ADD CONSTRAINT "GrantExpenditure_category_fkey"
  FOREIGN KEY ("category") REFERENCES "GrantCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
