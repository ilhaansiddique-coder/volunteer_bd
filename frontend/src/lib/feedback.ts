export const feedbackCategories = ['COMPLAINT', 'SUGGESTION', 'FEEDBACK', 'OTHER'] as const;
export const feedbackStatuses = ['PENDING', 'IN_REVIEW', 'RESOLVED', 'CLOSED'] as const;
export type FeedbackCategory = typeof feedbackCategories[number];
export type FeedbackStatus = typeof feedbackStatuses[number];
export type FeedbackLang = 'en' | 'bn';
const labels: Record<string, [string, string]> = {
  COMPLAINT: ['Complaint', 'অভিযোগ'], SUGGESTION: ['Suggestion', 'পরামর্শ'],
  FEEDBACK: ['Appreciation / Feedback', 'মতামত / প্রশংসা'], OTHER: ['Other', 'অন্যান্য'],
  PENDING: ['Pending', 'অপেক্ষমাণ'], IN_REVIEW: ['In Review', 'পর্যালোচনাধীন'],
  RESOLVED: ['Resolved', 'সমাধান হয়েছে'], CLOSED: ['Closed', 'বন্ধ'],
};
export function feedbackLabel(value: string, lang: FeedbackLang = 'en') {
  return labels[value]?.[lang === 'bn' ? 1 : 0] ?? value;
}
export interface FeedbackEntry {
  id: string; name: string; contact: string; category: FeedbackCategory; subject: string; details: string;
  attachmentName: string | null; attachmentType: string | null; status: FeedbackStatus;
  response: string | null; responsePublic: boolean; publishSummary: boolean; publicSubject: string | null;
  internalNotes: string | null; createdAt: string; updatedAt: string;
}
export interface PublicFeedback {
  reference: string; category: FeedbackCategory; subject: string; status: FeedbackStatus; response: string | null; createdAt: string;
}
export interface FeedbackStatusResult { reference: string; status: FeedbackStatus; response: string | null }
export interface FeedbackList<T> { items: T[]; total: number; page: number; pageSize: number; summary?: Partial<Record<FeedbackStatus, number>> }
export async function readFeedbackFile(file: File) {
  if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type) || file.size > 5 * 1024 * 1024)
    throw new Error('Choose a PDF, JPG or PNG up to 5 MB.');
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = () => reject(new Error('Could not read attachment.'));
    reader.readAsDataURL(file);
  });
  return { attachmentName: file.name, attachmentType: file.type, attachmentData: data };
}
export const feedbackInput = 'mt-1.5 block w-full rounded-xl border border-black/15 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-green-700 focus:ring-2 focus:ring-green-600/20';
