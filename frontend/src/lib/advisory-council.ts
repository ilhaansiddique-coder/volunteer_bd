export type AdvisorStatus = 'ACTIVE' | 'INACTIVE';

export interface Advisor {
  id: string;
  nameEn: string;
  nameBn: string;
  designationEn: string;
  designationBn: string;
  organizationEn: string;
  organizationBn: string;
  email: string | null;
  emailPublic: boolean;
  photoMime: string | null;
  displayOrder: number;
  status: AdvisorStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AdvisorList {
  items: Advisor[];
  total: number;
  page: number;
  pageSize: number;
  summary?: { total: number; active: number; inactive: number; withEmail: number };
}

export const advisorInput =
  'mt-1.5 block w-full rounded-xl border border-black/15 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-green-700 focus:ring-2 focus:ring-green-600/20';

export async function readAdvisorPhoto(file: File): Promise<{ data: string; mime: string }> {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) throw new Error('Choose a JPG, PNG or WebP photo.');
  if (file.size > 2 * 1024 * 1024) throw new Error('Photo must be under 2 MB.');
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ data: String(reader.result).split(',')[1] ?? '', mime: file.type });
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}
