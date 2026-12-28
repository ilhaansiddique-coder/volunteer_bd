export const approvalTypes = ['CERTIFICATE', 'CREST'] as const;
export type ApprovalType = typeof approvalTypes[number];
export type ApprovalStatus = 'DRAFT' | 'PUBLISHED';

const typeLabels: Record<string, [string, string]> = {
  CERTIFICATE: ['Certificate', 'সার্টিফিকেট'],
  CREST: ['Crest / Award', 'ক্রেস্ট / পুরস্কার'],
  DRAFT: ['Draft', 'খসড়া'],
  PUBLISHED: ['Published', 'প্রকাশিত'],
};
export function approvalLabel(value: string, lang: 'en' | 'bn' = 'en') {
  return typeLabels[value]?.[lang === 'bn' ? 1 : 0] ?? value;
}

export interface ApprovalRecord {
  id: string;
  titleEn: string;
  titleBn: string;
  type: ApprovalType;
  issuingAuthorityEn: string | null;
  issuingAuthorityBn: string | null;
  issueDate: string | null;
  fileType: string;
  fileName: string;
  status: ApprovalStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ApprovalList {
  items: ApprovalRecord[];
  total: number;
  page: number;
  pageSize: number;
  summary?: { total: number; published: number; certificates: number; crests: number };
}

export const approvalInput =
  'mt-1.5 block w-full rounded-xl border border-black/15 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-green-700 focus:ring-2 focus:ring-green-600/20';

export async function readApprovalFile(file: File): Promise<string> {
  const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) throw new Error('Choose a PDF, JPG, PNG or WebP file.');
  if (file.size > 8 * 1024 * 1024) throw new Error('File must be under 8 MB.');
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}
