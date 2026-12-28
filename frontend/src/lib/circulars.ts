export type CircularStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED';
export type CircularState = 'draft' | 'scheduled' | 'open' | 'closed';
export type CircularKind = 'career' | 'internship' | 'volunteer';
export const volunteerFocusAreas = [
  { value: 'SOCIAL', en: 'Social', bn: 'সামাজিক' },
  { value: 'HUMANITARIAN', en: 'Humanitarian', bn: 'মানবিক' },
  { value: 'ENVIRONMENT', en: 'Environment', bn: 'পরিবেশ সংরক্ষণ' },
  { value: 'BLOOD_DONATION', en: 'Blood Donation', bn: 'রক্তদান' },
  { value: 'DISASTER_RELIEF', en: 'Disaster Relief', bn: 'দুর্যোগকালীন সহায়তা' },
  { value: 'OTHER', en: 'Other', bn: 'অন্যান্য' },
] as const;
export type VolunteerFocus = typeof volunteerFocusAreas[number]['value'];

export interface Circular {
  id: string;
  titleEn: string;
  titleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  publicationDate: string;
  deadline: string;
  status: CircularStatus;
  state: CircularState;
  applicationUrl: string | null;
  externalApplicationUrl: string | null;
  onlineEnabled: boolean;
  pdfName: string | null;
  departmentEn: string | null;
  departmentBn: string | null;
  focusArea: VolunteerFocus | null;
}

export type ApplicationStatus = 'SUBMITTED' | 'SHORTLISTED' | 'REJECTED' | 'SELECTED';
export interface CareerApplication {
  id: string;
  circularId: string;
  fullName: string;
  email: string;
  phone: string;
  education: string;
  experience: string | null;
  coverLetter: string | null;
  cvName: string;
  status: ApplicationStatus;
  createdAt: string;
  circular: { titleEn: string; titleBn: string };
}

export function opportunitySlug(kind: CircularKind) {
  return kind === 'volunteer' ? 'volunteer-recruitment' : kind === 'internship' ? 'internship-opportunities' : 'career-opportunities';
}

export function circularApi(kind: CircularKind) {
  return kind === 'volunteer' ? '/volunteer-circulars' : kind === 'internship' ? '/internships' : '/circulars';
}

export function applicationAdminApi(kind: CircularKind) {
  return kind === 'volunteer' ? '/admin/volunteer-applications' : kind === 'internship' ? '/admin/internship-applications' : '/admin/career-applications';
}

export function careerApplyPath(id: string, kind: CircularKind = 'career') {
  return '/pages/' + opportunitySlug(kind) + '/apply/' + encodeURIComponent(id);
}

export interface CircularList {
  items: Circular[];
  total: number;
  page: number;
  pageSize: number;
  summary?: { total: number; active: number; expired: number; online: number };
}

export function circularQuery(search: string, status: string, page: number) {
  return new URLSearchParams({ search, status, page: String(page), pageSize: '10' }).toString();
}

export function circularDate(value: string, lang: 'en' | 'bn') {
  return new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(value));
}

export function circularStateLabel(state: CircularState, lang: 'en' | 'bn') {
  const labels = {
    open: ['Open', 'আবেদন চলছে'], closed: ['Closed', 'বন্ধ'],
    draft: ['Draft', 'খসড়া'], scheduled: ['Scheduled', 'নির্ধারিত'],
  };
  return labels[state][lang === 'bn' ? 1 : 0];
}

export const circularBadge: Record<CircularState, string> = {
  open: 'bg-emerald-100 text-emerald-800',
  closed: 'bg-slate-100 text-slate-700',
  draft: 'bg-amber-100 text-amber-800',
  scheduled: 'bg-blue-100 text-blue-800',
};
