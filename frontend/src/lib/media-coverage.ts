export const mediaStatuses = ['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const;
export type MediaType = string;
export interface MediaTypeRecord { id: string; nameEn: string; nameBn: string | null }
export type MediaStatus = typeof mediaStatuses[number];
export type MediaLang = 'en' | 'bn';
const labels: Record<string, [string, string]> = {
  NEWSPAPER: ['Newspaper', 'সংবাদপত্র'], ONLINE_PORTAL: ['Online Portal', 'অনলাইন পোর্টাল'],
  TV: ['TV', 'টেলিভিশন'], OTHER: ['Other', 'অন্যান্য'], DRAFT: ['Draft', 'খসড়া'],
  PUBLISHED: ['Published', 'প্রকাশিত'], ARCHIVED: ['Archived', 'আর্কাইভ'],
};
export const mediaLabel = (value: string, lang: MediaLang = 'en') => labels[value]?.[lang === 'bn' ? 1 : 0] ?? value;
export function mediaTypeLabel(id: string, types: MediaTypeRecord[], lang: MediaLang = 'en') {
  const type = types.find(t => t.id === id);
  return type ? (lang === 'bn' ? type.nameBn || type.nameEn : type.nameEn) : mediaLabel(id, lang);
}
export interface MediaSource {
  id: string; nameEn: string; nameBn: string | null; mediaType: MediaType; logoMime: string | null;
  _count?: { coverage: number };
}
export interface MediaCoverage {
  id: string; sourceId: string; source: MediaSource; publishedOn: string;
  headlineEn: string; headlineBn: string | null; descriptionEn: string; descriptionBn: string | null;
  newsUrl: string | null; status: MediaStatus; featured: boolean; logoMime: string | null;
}
export interface MediaList {
  items: MediaCoverage[]; total: number; page: number; limit: number; years: number[];
  summary?: { total: number; published: number; drafts: number; archived: number; mediaTypes: number };
}
export const mediaInput = 'mt-1.5 block w-full rounded-xl border border-black/15 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-green-700 focus:ring-2 focus:ring-green-600/20';
