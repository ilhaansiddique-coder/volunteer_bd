-- DropIndex
DROP INDEX "Registration_email_key";

-- DropIndex
DROP INDEX "Registration_mobile_key";

-- CreateIndex
CREATE UNIQUE INDEX "Registration_slug_mobile_key" ON "Registration"("slug", "mobile");

-- CreateIndex
CREATE UNIQUE INDEX "Registration_slug_email_key" ON "Registration"("slug", "email");

