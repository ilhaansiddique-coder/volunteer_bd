export const noticeStatuses = ['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const;
export interface NoticeCategory { id: string; nameEn: string; nameBn: string; active: boolean; _count?: { notices: number } }
export function noticeCategoryLabel(category: NoticeCategory, lang: NoticeLang = 'en') {
  return lang === 'bn' ? category.nameBn : category.nameEn;
}
export type NoticeStatus = typeof noticeStatuses[number];
export type NoticeLang = 'en' | 'bn';
const labels: Record<string, [string, string]> = {
  DRAFT: ['Draft', 'খসড়া'], PUBLISHED: ['Published', 'প্রকাশিত'], ARCHIVED: ['Archived', 'আর্কাইভকৃত'],
};
export function noticeLabel(value: string, lang: NoticeLang = 'en') { return labels[value]?.[lang === 'bn' ? 1 : 0] ?? value; }
export interface NoticeItem {
  id: string; titleEn: string; titleBn: string | null; contentEn: string | null; contentBn: string | null;
  publishedAt: string; category: string; categoryInfo: NoticeCategory; status: NoticeStatus; pinned: boolean; expiresAt: string | null;
  fileName: string | null; fileMime: string | null; fileSize: number | null;
}
export interface NoticeList {
  items: NoticeItem[]; total: number; page: number; limit: number; years: number[];
  summary?: { total: number; published: number; drafts: number; pdfs: number; images: number };
}
export const noticeInput = 'mt-1.5 block w-full rounded-xl border border-black/15 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-green-700 focus:ring-2 focus:ring-green-600/20';
export function noticeDate(value: string, lang: NoticeLang) {
  return new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(value));
}
