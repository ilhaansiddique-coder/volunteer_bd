WITH partner_options(ord, option_value, label_en, label_bn) AS (
    VALUES
        (1, 'financial', 'Financial Support', 'আর্থিক সহযোগিতা'),
        (2, 'corporate', 'Corporate Support', 'প্রাতিষ্ঠানিক সহযোগিতা'),
        (3, 'medical', 'Medical Support', 'চিকিৎসা সহযোগিতা'),
        (4, 'logistics', 'Logistics Support', 'পরিবহন ও লজিস্টিকস'),
        (5, 'food', 'Food Support', 'খাদ্য সহযোগিতা'),
        (6, 'media', 'Media Support', 'প্রচার ও মিডিয়া সহযোগিতা'),
        (7, 'technology', 'Technology Support', 'প্রযুক্তিগত সহযোগিতা'),
        (8, 'equipment', 'Equipment Support', 'সরঞ্জাম সহযোগিতা'),
        (9, 'education', 'Education Support', 'শিক্ষা ও প্রশিক্ষণ সহযোগিতা'),
        (10, 'hospitality', 'Hospitality Support', 'আবাসন সহযোগিতা'),
        (11, 'environmental', 'Environmental Support', 'পরিবেশ বিষয়ক সহযোগিতা'),
        (12, 'legal', 'Legal Support', 'আইনগত সহযোগিতা'),
        (13, 'volunteer', 'Volunteer Support', 'স্বেচ্ছাসেবক ও জনবল সহযোগিতা')
),
partner_layout AS (
    SELECT jsonb_build_object(
        'version', 1,
        'hero', jsonb_build_object(
            'variant', 'light',
            'subtitleEn', 'Apply to partner with Volunteer Bangladesh Trust.',
            'subtitleBn', 'ভলান্টিয়ার বাংলাদেশ ট্রাস্টের সঙ্গে পার্টনার হতে আবেদন করুন।'
        ),
        'rows', jsonb_build_array(
            jsonb_build_object(
                'id', 'partner-application-row',
                'gap', 'wide',
                'columns', jsonb_build_array(
                    jsonb_build_object(
                        'id', 'partner-application-column',
                        'span', 12,
                        'blocks', jsonb_build_array(
                            jsonb_build_object(
                                'id', 'partner-application-form',
                                'type', 'form',
                                'headingEn', 'Become a Partner',
                                'headingBn', 'পার্টনার হিসেবে যুক্ত হোন',
                                'bodyEn', 'Tell us about your organization and the support you would like to provide.',
                                'bodyBn', 'আপনার প্রতিষ্ঠান এবং কীভাবে সহযোগিতা করতে চান সে সম্পর্কে জানান।',
                                'submitLabelEn', 'Submit application',
                                'submitLabelBn', 'আবেদন জমা দিন',
                                'actionId', 'submission.store',
                                'fields', jsonb_build_array(
                                    jsonb_build_object('key', 'organization_name', 'labelEn', 'Organization name', 'labelBn', 'প্রতিষ্ঠানের নাম', 'type', 'text', 'required', true, 'maxLength', 200),
                                    jsonb_build_object('key', 'applicant_name', 'labelEn', 'Applicant name', 'labelBn', 'আবেদনকারীর নাম', 'type', 'text', 'required', true, 'maxLength', 200),
                                    jsonb_build_object('key', 'applicant_designation', 'labelEn', 'Applicant designation', 'labelBn', 'আবেদনকারীর পদবী', 'type', 'text', 'required', true, 'maxLength', 200),
                                    jsonb_build_object('key', 'mobile', 'labelEn', 'Mobile number', 'labelBn', 'মোবাইল নম্বর', 'type', 'tel', 'required', true, 'maxLength', 30),
                                    jsonb_build_object('key', 'email', 'labelEn', 'Email', 'labelBn', 'ইমেইল', 'type', 'email', 'required', true, 'maxLength', 254),
                                    jsonb_build_object(
                                        'key', 'partner_type',
                                        'labelEn', 'Partner type',
                                        'labelBn', 'পার্টনারের ধরন',
                                        'type', 'select',
                                        'required', true,
                                        'maxLength', 80,
                                        'options', (SELECT jsonb_agg(jsonb_build_object('value', option_value, 'labelEn', label_en, 'labelBn', label_bn) ORDER BY ord) FROM partner_options)
                                    ),
                                    jsonb_build_object('key', 'organization_description', 'labelEn', 'Organization details', 'labelBn', 'প্রতিষ্ঠানের বিস্তারিত বর্ণনা', 'type', 'textarea', 'required', true, 'maxLength', 5000)
                                )
                            )
                        )
                    )
                )
            )
        )
    ) AS layout
)
UPDATE "NavigationPage" AS page
SET
    "draftLayout" = partner_layout.layout,
    "publishedLayout" = partner_layout.layout,
    "publishedAt" = NOW(),
    "updatedAt" = NOW()
FROM partner_layout
WHERE page."slug" = 'become-a-partner'
  AND page."bodyEn" = ''
  AND page."bodyBn" = ''
  AND (page."draftLayout" IS NULL OR page."draftLayout"->'rows' = '[]'::jsonb)
  AND (page."publishedLayout" IS NULL OR page."publishedLayout"->'rows' = '[]'::jsonb);
