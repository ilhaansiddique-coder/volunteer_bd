UPDATE "AboutSection"
SET
  "items" = '[
    {
      "icon": "book-open",
      "titleEn": "Education & Human Welfare",
      "titleBn": "শিক্ষা ও মানবকল্যাণ",
      "descEn": "Family and social values development.",
      "descBn": "পরিবার ও সামাজিক মূল্যবোধ উন্নয়ন"
    },
    {
      "icon": "hand-heart",
      "titleEn": "Elderly Welfare & Skills Development",
      "titleBn": "প্রবীণ কল্যাণ ও দক্ষতা উন্নয়ন",
      "descEn": "Environmental conservation and climate awareness.",
      "descBn": "পরিবেশ সংরক্ষণ ও জলবায়ু সচেতনতা"
    },
    {
      "icon": "briefcase",
      "titleEn": "Youth Empowerment & Entrepreneurship Development",
      "titleBn": "যুব ক্ষমতায়ন ও উদ্যোক্তা উন্নয়ন",
      "descEn": "Humanitarian assistance and social justice.",
      "descBn": "মানবিক সহায়তা ও সামাজিক ন্যায়বিচার"
    }
  ]'::jsonb,
  "updatedAt" = CURRENT_TIMESTAMP
WHERE "id" = 'about-default'
  AND "items"->0->>'titleEn' = 'Education & Youth Skills'
  AND "items"->0->>'titleBn' = 'শিক্ষা ও দক্ষতা উন্নয়ন'
  AND "items"->1->>'titleEn' = 'Humanitarian Relief'
  AND "items"->2->>'titleEn' = 'Civic Drives & Health Camps';
