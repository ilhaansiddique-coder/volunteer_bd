UPDATE "NavigationPage"
SET
    "bodyEn" = CASE
        WHEN BTRIM("bodyEn") = '' THEN 'Read our latest reports, articles, and activity updates.'
        ELSE "bodyEn"
    END,
    "bodyBn" = CASE
        WHEN BTRIM("bodyBn") = '' THEN 'আমাদের সাম্প্রতিক প্রতিবেদন, প্রবন্ধ ও কার্যক্রমের বিবরণ পড়ুন'
        ELSE "bodyBn"
    END,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "slug" = 'blog-articles';
