UPDATE "NavigationMenu" AS menu
SET
    "descriptionEn" = COALESCE(NULLIF(BTRIM(menu."descriptionEn"), ''), descriptions."descriptionEn"),
    "descriptionBn" = COALESCE(NULLIF(BTRIM(menu."descriptionBn"), ''), descriptions."descriptionBn"),
    "updatedAt" = CURRENT_TIMESTAMP
FROM (
    VALUES
        ('home', 'Find the latest updates, programmes, and ways to support our work.', 'সর্বশেষ খবর, কার্যক্রম এবং আমাদের কাজে সহায়তার উপায় জানুন।'),
        ('organization', 'Learn about our organization, mission, leadership, and registration.', 'আমাদের সংগঠন, লক্ষ্য, নেতৃত্ব ও নিবন্ধন সম্পর্কে জানুন।'),
        ('about us', 'Learn about our history, mission, and the communities we serve.', 'আমাদের ইতিহাস, লক্ষ্য এবং যেসব কমিউনিটির জন্য কাজ করি সে সম্পর্কে জানুন।'),
        ('vision, mission & objectives', 'Discover our vision, mission, and objectives for community welfare.', 'জনকল্যাণে আমাদের স্বপ্ন, লক্ষ্য ও উদ্দেশ্য সম্পর্কে জানুন।'),
        ('approval & registration', 'Review our official registration and organizational approvals.', 'আমাদের সরকারি নিবন্ধন ও প্রাতিষ্ঠানিক অনুমোদন সম্পর্কে জানুন।'),
        ('board of trustees', 'Meet the trustees who provide governance and oversight.', 'পরিচালনা ও তদারকির দায়িত্বে থাকা ট্রাস্টিদের পরিচিতি জানুন।'),
        ('advisory council', 'Meet the advisors who guide our programmes and strategy.', 'আমাদের কার্যক্রম ও পরিকল্পনায় দিকনির্দেশনা দেওয়া উপদেষ্টাদের পরিচিতি জানুন।'),
        ('central committee', 'Meet the central committee coordinating our organization’s work.', 'আমাদের সংগঠনের কার্যক্রম সমন্বয়কারী কেন্দ্রীয় কমিটির সদস্যদের পরিচিতি জানুন।'),
        ('district & upazila committees', 'Find local committees coordinating activities across districts and upazilas.', 'জেলা ও উপজেলায় কার্যক্রম সমন্বয়কারী স্থানীয় কমিটিগুলোর পরিচিতি জানুন।'),
        ('previous committee', 'Review the members who served on our previous committees.', 'পূর্ববর্তী কমিটিগুলোতে দায়িত্ব পালনকারী সদস্যদের পরিচিতি দেখুন।'),
        ('our activities', 'Explore our projects, programmes, events, and achievements.', 'আমাদের প্রকল্প, কার্যক্রম, ইভেন্ট ও সাফল্য সম্পর্কে জানুন।'),
        ('campaigns', 'Special drives & active landing pages', 'বিশেষ ক্যাম্পেইন ও ড্রাইভসমূহ'),
        ('ongoing projects', 'See the community projects currently underway.', 'বর্তমানে চলমান জনকল্যাণমূলক প্রকল্পগুলো সম্পর্কে জানুন।'),
        ('upcoming projects', 'Discover projects planned for the near future.', 'অদূর ভবিষ্যতে পরিকল্পিত প্রকল্পগুলো সম্পর্কে জানুন।'),
        ('achievements & success stories', 'Read about the impact of our work and community success stories.', 'আমাদের কাজের প্রভাব ও কমিউনিটির সাফল্যের গল্প পড়ুন।'),
        ('all events & programs', 'Browse our events and community programmes.', 'আমাদের ইভেন্ট ও কমিউনিটি কার্যক্রমের তালিকা দেখুন।'),
        ('participate', 'Find ways to join as a member, volunteer, or community partner.', 'সদস্য, স্বেচ্ছাসেবক বা সহযোগী হিসেবে যুক্ত হওয়ার উপায় জানুন।'),
        ('become a member', 'Learn how to join as a general, donor, or lifetime member.', 'সাধারণ, দাতা বা আজীবন সদস্য হিসেবে যুক্ত হওয়ার নিয়ম জানুন।'),
        ('connect with us', 'Explore ways to volunteer and connect with our team.', 'স্বেচ্ছাসেবায় যুক্ত হওয়ার এবং আমাদের দলের সঙ্গে যোগাযোগের উপায় জানুন।'),
        ('members directory', 'Browse the directory of our organization’s members.', 'আমাদের সংগঠনের সদস্যদের তালিকা দেখুন।'),
        ('become a partner', 'Learn how organizations and individuals can partner with us.', 'প্রতিষ্ঠান ও ব্যক্তিরা কীভাবে আমাদের সঙ্গে অংশীদার হতে পারেন তা জানুন।'),
        ('media & publications', 'Browse news, publications, reports, photos, and videos.', 'সংবাদ, প্রকাশনা, প্রতিবেদন, ছবি ও ভিডিও দেখুন।'),
        ('notices', 'All kinds of notices', 'সকল প্রকার নোটিশসমূহ'),
        ('media coverage', 'Read news and coverage of our work in the media.', 'গণমাধ্যমে আমাদের কাজ সম্পর্কে প্রকাশিত সংবাদ ও প্রতিবেদন পড়ুন।'),
        ('photo gallery', 'View photos from our programmes and community activities.', 'আমাদের কার্যক্রম ও কমিউনিটি উদ্যোগের ছবি দেখুন।'),
        ('video gallery', 'Watch videos featuring our programmes and activities.', 'আমাদের কার্যক্রম ও উদ্যোগের ভিডিও দেখুন।'),
        ('blog & articles', 'Read articles, stories, and updates from our team.', 'আমাদের দলের নিবন্ধ, গল্প ও সাম্প্রতিক খবর পড়ুন।'),
        ('annual reports', 'Read our annual reports and organizational updates.', 'আমাদের বার্ষিক প্রতিবেদন ও প্রাতিষ্ঠানিক অগ্রগতির তথ্য পড়ুন।'),
        ('publications & brochures', 'Browse informational publications and brochures.', 'তথ্যবহুল প্রকাশনা ও ব্রোশিওর দেখুন।'),
        ('transparency & accountability', 'Access our financial reports, policies, and accountability information.', 'আর্থিক প্রতিবেদন, নীতিমালা ও জবাবদিহিতার তথ্য দেখুন।'),
        ('financial reports', 'Review financial reports and records of organizational spending.', 'আর্থিক প্রতিবেদন ও সংগঠনের ব্যয়ের হিসাব দেখুন।'),
        ('annual activity reports', 'Review reports on our activities and outcomes each year.', 'প্রতি বছরের কার্যক্রম ও ফলাফলের প্রতিবেদন দেখুন।'),
        ('donations & expenditure', 'Learn about donations received and how funds are spent.', 'প্রাপ্ত অনুদান এবং তহবিলের ব্যবহার সম্পর্কে জানুন।'),
        ('policies & guidelines', 'Read the policies and guidelines that guide our work.', 'আমাদের কাজ পরিচালনার নীতিমালা ও নির্দেশিকা পড়ুন।'),
        ('complaints & suggestions', 'Share feedback, complaints, or suggestions with our team.', 'আমাদের দলের সঙ্গে মতামত, অভিযোগ বা পরামর্শ শেয়ার করুন।'),
        ('career', 'Explore career, internship, and volunteer opportunities.', 'চাকরি, ইন্টার্নশিপ ও স্বেচ্ছাসেবার সুযোগ দেখুন।'),
        ('career opportunities', 'Explore current employment opportunities with our organization.', 'আমাদের সংগঠনে বর্তমানে থাকা চাকরির সুযোগগুলো দেখুন।'),
        ('internship opportunities', 'Find internships to gain experience supporting our programmes.', 'আমাদের কার্যক্রমে সহায়তার মাধ্যমে অভিজ্ঞতা অর্জনের ইন্টার্নশিপের সুযোগ জানুন।'),
        ('volunteer recruitment', 'Learn how to apply and serve as a volunteer.', 'স্বেচ্ছাসেবক হিসেবে আবেদন ও কাজ করার নিয়ম জানুন।'),
        ('contact', 'Find our contact details and get in touch with our team.', 'যোগাযোগের তথ্য দেখুন এবং আমাদের দলের সঙ্গে যোগাযোগ করুন।')
) AS descriptions("labelEnKey", "descriptionEn", "descriptionBn")
WHERE menu."labelEnKey" = descriptions."labelEnKey"
  AND (
      NULLIF(BTRIM(menu."descriptionEn"), '') IS NULL
      OR NULLIF(BTRIM(menu."descriptionBn"), '') IS NULL
  );
