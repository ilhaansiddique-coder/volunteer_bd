export type ReportStatus = 'DRAFT' | 'PUBLISHED';
export type ReportLang = 'en' | 'bn';
export interface GrantCategory { id: string; nameEn: string; nameBn: string; active: boolean; _count?: { statements: number } }
export function categoryLabel(category: GrantCategory, lang: ReportLang = 'en') {
  return lang === 'bn' ? category.nameBn : category.nameEn;
}
const labels: Record<string, [string, string]> = {
  DRAFT: ['Draft', 'খসড়া'], PUBLISHED: ['Published', 'প্রকাশিত'],
};
export function reportLabel(value: string, lang: ReportLang = 'en') { return labels[value]?.[lang === 'bn' ? 1 : 0] ?? value; }
export interface GrantExpenditure {
  id: string; titleEn: string; titleBn: string; descriptionEn: string; descriptionBn: string;
  publishedOn: string; fiscalYear: string; category: string; categoryInfo: GrantCategory; status: ReportStatus; pdfName: string; coverType: string | null;
}
export interface ReportList {
  items: GrantExpenditure[]; total: number; page: number; pageSize: number; years: string[];
  summary?: { total: number; published: number; covers: number; latestYear: string | null };
}
export const reportInput = 'mt-1.5 block w-full rounded-xl border border-black/15 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-green-700 focus:ring-2 focus:ring-green-600/20';
export async function readReportFile(file: File, cover = false) {
  const types = cover ? ['image/jpeg', 'image/png'] : ['application/pdf'];
  if (!types.includes(file.type) || file.size > (cover ? 1 : 4) * 1024 * 1024)
    throw new Error(cover ? 'Choose a JPG or PNG up to 1 MB.' : 'Choose a PDF up to 4 MB.');
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}
