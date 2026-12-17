BEGIN;

CREATE TEMP TABLE "_NavigationTarget" (
    "labelEnKey" TEXT PRIMARY KEY,
    "labelEn" TEXT NOT NULL,
    "labelBn" TEXT,
    "descriptionEn" TEXT NOT NULL,
    "descriptionBn" TEXT NOT NULL,
    "slug" TEXT NOT NULL UNIQUE,
    "href" TEXT,
    "sortOrder" INTEGER NOT NULL,
    "parentKey" TEXT
);

INSERT INTO "_NavigationTarget"
    ("labelEnKey", "labelEn", "labelBn", "descriptionEn", "descriptionBn", "slug", "href", "sortOrder", "parentKey")
VALUES
    ('home', 'Home', 'হোম', 'Find the latest updates, programmes, and ways to support our work.', 'সর্বশেষ খবর, কার্যক্রম এবং আমাদের কাজে সহায়তার উপায় জানুন।', 'home', '/', 0, NULL),
    ('organization', 'Organization', 'সংগঠন', 'Learn about our organization, mission, leadership, and registration.', 'আমাদের সংগঠন, লক্ষ্য, নেতৃত্ব ও নিবন্ধন সম্পর্কে জানুন।', 'organization', NULL, 1, NULL),
    ('about us', 'About Us', 'আমাদের সম্পর্কে', 'Learn about our history, mission, and the communities we serve.', 'আমাদের ইতিহাস, লক্ষ্য এবং যেসব কমিউনিটির জন্য কাজ করি সে সম্পর্কে জানুন।', 'about-us', NULL, 0, 'organization'),
    ('vision, mission & objectives', 'Vision, Mission & Objectives', 'লক্ষ্য ও উদ্দেশ্য', 'Discover our vision, mission, and objectives for community welfare.', 'জনকল্যাণে আমাদের স্বপ্ন, লক্ষ্য ও উদ্দেশ্য সম্পর্কে জানুন।', 'vision-mission-objectives', NULL, 1, 'organization'),
    ('approval & registration', 'Approval & Registration', 'অনুমোদন ও নিবন্ধন', 'Review our official registration and organizational approvals.', 'আমাদের সরকারি নিবন্ধন ও প্রাতিষ্ঠানিক অনুমোদন সম্পর্কে জানুন।', 'approval-registration', NULL, 2, 'organization'),
    ('board of trustees', 'Board of Trustees', 'ট্রাষ্টি বোর্ড', 'Meet the trustees who provide governance and oversight.', 'পরিচালনা ও তদারকির দায়িত্বে থাকা ট্রাস্টিদের পরিচিতি জানুন।', 'board-of-trustees', NULL, 3, 'organization'),
    ('advisory council', 'Advisory Council', 'উপদেষ্টা পরিষদ', 'Meet the advisors who guide our programmes and strategy.', 'আমাদের কার্যক্রম ও পরিকল্পনায় দিকনির্দেশনা দেওয়া উপদেষ্টাদের পরিচিতি জানুন।', 'advisory-council', NULL, 4, 'organization'),
    ('central committee', 'Central Committee', 'কেন্দ্রীয় কমিটি', 'Meet the central committee coordinating our organization’s work.', 'আমাদের সংগঠনের কার্যক্রম সমন্বয়কারী কেন্দ্রীয় কমিটির সদস্যদের পরিচিতি জানুন।', 'central-committee', NULL, 5, 'organization'),
    ('district & upazila committees', 'District & Upazila Committees', 'জেলা ও উপজেলা কমিটি', 'Find local committees coordinating activities across districts and upazilas.', 'জেলা ও উপজেলায় কার্যক্রম সমন্বয়কারী স্থানীয় কমিটিগুলোর পরিচিতি জানুন।', 'district-upazila-committees', NULL, 6, 'organization'),
    ('previous committee', 'Previous Committee', 'পূর্ববর্তী কমিটি', 'Review the members who served on our previous committees.', 'পূর্ববর্তী কমিটিগুলোতে দায়িত্ব পালনকারী সদস্যদের পরিচিতি দেখুন।', 'previous-committee', NULL, 7, 'organization'),
    ('our activities', 'Our Activities', 'আমাদের কার্যক্রম', 'Explore our projects, programmes, events, and achievements.', 'আমাদের প্রকল্প, কার্যক্রম, ইভেন্ট ও সাফল্য সম্পর্কে জানুন।', 'our-work', NULL, 2, NULL),
    ('campaigns', 'Campaigns', 'ক্যাম্পেইনসমূহ', 'Special drives & active landing pages', 'বিশেষ ক্যাম্পেইন ও ড্রাইভসমূহ', 'campaigns', '/l', 0, 'our activities'),
    ('ongoing projects', 'Ongoing Projects', 'চলমান প্রকল্পসমূহ', 'See the community projects currently underway.', 'বর্তমানে চলমান জনকল্যাণমূলক প্রকল্পগুলো সম্পর্কে জানুন।', 'ongoing-projects', NULL, 1, 'our activities'),
    ('upcoming projects', 'Upcoming Projects', 'আসন্ন প্রকল্পসমূহ', 'Discover projects planned for the near future.', 'অদূর ভবিষ্যতে পরিকল্পিত প্রকল্পগুলো সম্পর্কে জানুন।', 'upcoming-projects', NULL, 2, 'our activities'),
    ('all events & programs', 'All Events & Programs', 'সকল ইভেন্ট ও প্রোগ্রামসমূহ', 'Browse our events and community programmes.', 'আমাদের ইভেন্ট ও কমিউনিটি কার্যক্রমের তালিকা দেখুন।', 'all-events-programs', NULL, 3, 'our activities'),
    ('achievements & success stories', 'Achievements & Success Stories', 'অর্জন ও সাফল্য', 'Read about the impact of our work and community success stories.', 'আমাদের কাজের প্রভাব ও কমিউনিটির সাফল্যের গল্প পড়ুন।', 'achievements-success-stories', NULL, 4, 'our activities'),
    ('participate', 'Participate', 'অংশগ্রহণ করুন', 'Find ways to join as a member, volunteer, or community partner.', 'সদস্য, স্বেচ্ছাসেবক বা সহযোগী হিসেবে যুক্ত হওয়ার উপায় জানুন।', 'join-us', NULL, 3, NULL),
    ('become a member', 'Become a Member', 'সদস্য হিসেবে যুক্ত হোন', 'Become a General, Donor, Lifetime Member or Volunteer', 'দাতা, আজীবন বা সাধারণ সদস্য হোন', 'become-a-member', '/membership', 0, 'participate'),
    ('connect with us', 'Connect With Us', 'আমাদের সাথে যুক্ত হোন', 'Volunteer chapters & career opportunities', 'স্বেচ্ছাসেবক ও ক্যারিয়ার আবেদন', 'connect-with-us', '/get-involved', 1, 'participate'),
    ('members directory', 'Members Directory', 'সদস্যদের তালিকা', 'Browse the directory of our organization’s members.', 'আমাদের সংগঠনের সদস্যদের তালিকা দেখুন।', 'members-directory', NULL, 2, 'participate'),
    ('become a partner', 'Become a Partner', 'সহযোগী ও পার্টনার হোন', 'Learn how organizations and individuals can partner with us.', 'প্রতিষ্ঠান ও ব্যক্তিরা কীভাবে আমাদের সঙ্গে অংশীদার হতে পারেন তা জানুন।', 'become-a-partner', NULL, 3, 'participate'),
    ('media & publications', 'Media & Publications', 'মিডিয়া ও প্রকাশনা', 'Browse news, publications, reports, photos, and videos.', 'সংবাদ, প্রকাশনা, প্রতিবেদন, ছবি ও ভিডিও দেখুন।', 'media', '/media', 4, NULL),
    ('notices', 'Notices', 'নোটিস সমূহ', 'All kinds of notices', 'সকল প্রকার নোটিশসমূহ', 'notices', NULL, 0, 'media & publications'),
    ('media coverage', 'Media Coverage', 'সংবাদমাধ্যমে আমরা', 'Read news and coverage of our work in the media.', 'গণমাধ্যমে আমাদের কাজ সম্পর্কে প্রকাশিত সংবাদ ও প্রতিবেদন পড়ুন।', 'media-coverage', NULL, 1, 'media & publications'),
    ('photo gallery', 'Photo Gallery', 'ফটো গ্যালারি', 'View photos from our programmes and community activities.', 'আমাদের কার্যক্রম ও কমিউনিটি উদ্যোগের ছবি দেখুন।', 'photo-gallery', NULL, 2, 'media & publications'),
    ('video gallery', 'Video Gallery', 'ভিডিও গ্যালারি', 'Watch videos featuring our programmes and activities.', 'আমাদের কার্যক্রম ও উদ্যোগের ভিডিও দেখুন।', 'video-gallery', NULL, 3, 'media & publications'),
    ('blog & articles', 'Blog & Articles', 'ব্লগ ও আর্টিকেলসমূহ', 'Read articles, stories, and updates from our team.', 'আমাদের দলের নিবন্ধ, গল্প ও সাম্প্রতিক খবর পড়ুন।', 'blog-articles', NULL, 4, 'media & publications'),
    ('annual reports', 'Annual Reports', 'বার্ষিক প্রতিবেদনসমূহ', 'Read our annual reports and organizational updates.', 'আমাদের বার্ষিক প্রতিবেদন ও প্রাতিষ্ঠানিক অগ্রগতির তথ্য পড়ুন।', 'annual-reports', NULL, 5, 'media & publications'),
    ('publications & brochures', 'Publications & Brochures', 'প্রকাশনা ও ব্রোশিওর', 'Browse informational publications and brochures.', 'তথ্যবহুল প্রকাশনা ও ব্রোশিওর দেখুন।', 'publications-brochures', NULL, 6, 'media & publications'),
    ('transparency & accountability', 'Transparency & Accountability', 'স্বচ্ছতা ও জবাবদিহিতা', 'Access our financial reports, policies, and accountability information.', 'আর্থিক প্রতিবেদন, নীতিমালা ও জবাবদিহিতার তথ্য দেখুন।', 'transparency-accountability', NULL, 5, NULL),
    ('financial reports', 'Financial Reports', 'আর্থিক প্রতিবেদন', 'Review financial reports and records of organizational spending.', 'আর্থিক প্রতিবেদন ও সংগঠনের ব্যয়ের হিসাব দেখুন।', 'financial-reports', NULL, 0, 'transparency & accountability'),
    ('annual activity reports', 'Annual Activity Reports', 'বার্ষিক কার্যক্রমের প্রতিবেদন', 'Review reports on our activities and outcomes each year.', 'প্রতি বছরের কার্যক্রম ও ফলাফলের প্রতিবেদন দেখুন।', 'annual-activity-reports', NULL, 1, 'transparency & accountability'),
    ('donations & expenditure', 'Donations & Expenditure', 'অনুদান ও ব্যয়ের বিবরণ', 'Learn about donations received and how funds are spent.', 'প্রাপ্ত অনুদান এবং তহবিলের ব্যবহার সম্পর্কে জানুন।', 'donations-expenditure', NULL, 2, 'transparency & accountability'),
    ('policies & guidelines', 'Policies & Guidelines', 'নীতিমালা ও দিকনির্দেশনা', 'Read the policies and guidelines that guide our work.', 'আমাদের কাজ পরিচালনার নীতিমালা ও নির্দেশিকা পড়ুন।', 'policies-guidelines', NULL, 3, 'transparency & accountability'),
    ('complaints & suggestions', 'Complaints & Suggestions', 'অভিযোগ ও পরামর্শ', 'Share feedback, complaints, or suggestions with our team.', 'আমাদের দলের সঙ্গে মতামত, অভিযোগ বা পরামর্শ শেয়ার করুন।', 'complaints-suggestions', NULL, 4, 'transparency & accountability'),
    ('career', 'Career', 'ক্যারিয়ার', 'Explore career, internship, and volunteer opportunities.', 'চাকরি, ইন্টার্নশিপ ও স্বেচ্ছাসেবার সুযোগ দেখুন।', 'career', NULL, 6, NULL),
    ('career opportunities', 'Career Opportunities', 'চাকরির সুযোগ', 'Explore current employment opportunities with our organization.', 'আমাদের সংগঠনে বর্তমানে থাকা চাকরির সুযোগগুলো দেখুন।', 'career-opportunities', NULL, 0, 'career'),
    ('internship opportunities', 'Internship Opportunities', 'ইন্টার্নশীপের সুযোগ', 'Find internships to gain experience supporting our programmes.', 'আমাদের কার্যক্রমে সহায়তার মাধ্যমে অভিজ্ঞতা অর্জনের ইন্টার্নশিপের সুযোগ জানুন।', 'internship-opportunities', NULL, 1, 'career'),
    ('volunteer recruitment', 'Volunteer Recruitment', 'স্বেচ্ছাসেবক নিয়োগ', 'Learn how to apply and serve as a volunteer.', 'স্বেচ্ছাসেবক হিসেবে আবেদন ও কাজ করার নিয়ম জানুন।', 'volunteer-recruitment', NULL, 2, 'career'),
    ('contact', 'Contact', 'যোগাযোগ', 'Find our contact details and get in touch with our team.', 'যোগাযোগের তথ্য দেখুন এবং আমাদের দলের সঙ্গে যোগাযোগ করুন।', 'contact', '/contact', 7, NULL);

CREATE TEMP TABLE "_NavigationSource" (
    "sourceKey" TEXT PRIMARY KEY,
    "targetKey" TEXT NOT NULL UNIQUE
);

INSERT INTO "_NavigationSource" ("sourceKey", "targetKey")
VALUES
    ('home', 'home'),
    ('about us', 'organization'),
    ('our work', 'our activities'),
    ('event', 'transparency & accountability'),
    ('join us', 'participate'),
    ('blogs', 'media & publications'),
    ('notice', 'career'),
    ('contact', 'contact'),
    ('campaigns', 'campaigns'),
    ('gallery', 'about us'),
    ('membership', 'become a member'),
    ('connect with us', 'notices');

CREATE TEMP TABLE "_NavigationExisting" AS
SELECT "id", "labelEnKey" AS "sourceKey"
FROM "NavigationMenu";

DO $$
DECLARE
    current_count INTEGER;
    target_count INTEGER;
    legacy_count INTEGER;
    page_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO current_count FROM "NavigationMenu";
    SELECT COUNT(*) INTO target_count
    FROM "NavigationMenu" AS menu
    JOIN "_NavigationTarget" AS target ON target."labelEnKey" = menu."labelEnKey";

    IF current_count = 40 AND target_count = 40 THEN
        UPDATE "NavigationMenu" AS menu
        SET
            "descriptionEn" = COALESCE(NULLIF(BTRIM(menu."descriptionEn"), ''), target."descriptionEn"),
            "descriptionBn" = COALESCE(NULLIF(BTRIM(menu."descriptionBn"), ''), target."descriptionBn")
        FROM "_NavigationTarget" AS target
        WHERE target."labelEnKey" = menu."labelEnKey";
    ELSE
        SELECT COUNT(*) INTO legacy_count
        FROM "NavigationMenu" AS menu
        JOIN "_NavigationSource" AS source ON source."sourceKey" = menu."labelEnKey";
        SELECT COUNT(*) INTO page_count FROM "NavigationPage";

        IF current_count != 12 OR legacy_count != 12 OR page_count != 12 THEN
            RAISE EXCEPTION 'Cannot sync navigation: expected the 12-item default menu tree or the 40-item target tree; found % menus, % default items, and % pages.', current_count, legacy_count, page_count;
        END IF;

        UPDATE "NavigationMenu" AS menu
        SET
            "labelEnKey" = '__navigation_sync__' || menu."id",
            "labelBnKey" = NULL,
            "parentId" = NULL
        WHERE menu."id" IN (SELECT "id" FROM "_NavigationExisting");

        UPDATE "NavigationPage" AS page
        SET "slug" = '__navigation_sync__' || page."id"
        WHERE page."navigationMenuId" IN (SELECT "id" FROM "_NavigationExisting");

        UPDATE "NavigationMenu" AS menu
        SET
            "labelEn" = target."labelEn",
            "labelEnKey" = target."labelEnKey",
            "labelBn" = target."labelBn",
            "labelBnKey" = NULLIF(LOWER(BTRIM(target."labelBn")), ''),
            "descriptionEn" = target."descriptionEn",
            "descriptionBn" = target."descriptionBn",
            "href" = target."href",
            "order" = target."sortOrder",
            "enabled" = TRUE,
            "updatedAt" = CURRENT_TIMESTAMP
        FROM "_NavigationExisting" AS existing
        JOIN "_NavigationSource" AS source ON source."sourceKey" = existing."sourceKey"
        JOIN "_NavigationTarget" AS target ON target."labelEnKey" = source."targetKey"
        WHERE menu."id" = existing."id";

        INSERT INTO "NavigationMenu"
            ("id", "labelEn", "labelEnKey", "labelBn", "labelBnKey", "descriptionEn", "descriptionBn", "href", "order", "enabled", "parentId", "createdAt", "updatedAt")
        SELECT
            'nav-' || target."slug",
            target."labelEn",
            target."labelEnKey",
            target."labelBn",
            NULLIF(LOWER(BTRIM(target."labelBn")), ''),
            target."descriptionEn",
            target."descriptionBn",
            target."href",
            target."sortOrder",
            TRUE,
            NULL,
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP
        FROM "_NavigationTarget" AS target
        WHERE NOT EXISTS (
            SELECT 1
            FROM "NavigationMenu" AS menu
            WHERE menu."labelEnKey" = target."labelEnKey"
        );

        UPDATE "NavigationPage" AS page
        SET
            "slug" = target."slug",
            "titleEn" = target."labelEn",
            "titleBn" = target."labelBn",
            "updatedAt" = CURRENT_TIMESTAMP
        FROM "NavigationMenu" AS menu
        JOIN "_NavigationTarget" AS target ON target."labelEnKey" = menu."labelEnKey"
        WHERE page."navigationMenuId" = menu."id";

        INSERT INTO "NavigationPage"
            ("id", "slug", "titleEn", "titleBn", "bodyEn", "bodyBn", "navigationMenuId", "createdAt", "updatedAt")
        SELECT
            'nav-page-' || target."slug",
            target."slug",
            target."labelEn",
            target."labelBn",
            '',
            '',
            menu."id",
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP
        FROM "_NavigationTarget" AS target
        JOIN "NavigationMenu" AS menu ON menu."labelEnKey" = target."labelEnKey"
        WHERE NOT EXISTS (
            SELECT 1
            FROM "NavigationPage" AS page
            WHERE page."navigationMenuId" = menu."id"
        );

        UPDATE "NavigationMenu" AS menu
        SET
            "parentId" = parent."id",
            "order" = target."sortOrder"
        FROM "_NavigationTarget" AS target
        LEFT JOIN "NavigationMenu" AS parent ON parent."labelEnKey" = target."parentKey"
        WHERE menu."labelEnKey" = target."labelEnKey";

        SELECT COUNT(*) INTO current_count FROM "NavigationMenu";
        SELECT COUNT(*) INTO target_count
        FROM "NavigationMenu" AS menu
        JOIN "_NavigationTarget" AS target ON target."labelEnKey" = menu."labelEnKey";
        IF current_count != 40 OR target_count != 40 THEN
            RAISE EXCEPTION 'Navigation sync did not produce the expected 40 menu items.';
        END IF;
    END IF;
END $$;

COMMIT;
