import { assetUrl, BASE_PATH } from '@/lib/api';

export interface GalleryCategory { id: string; nameEn: string; nameBn: string | null; slug: string }
export interface GalleryPhoto { id: string; albumId: string; caption: string | null; legacyUrl: string | null; width: number | null; height: number | null; sortOrder: number;
  mediaType: 'PHOTO' | 'VIDEO'; sourceType: 'UPLOAD' | 'YOUTUBE' | 'VIMEO' | 'EXTERNAL_URL'; externalUrl: string | null; posterUrl: string | null; hasPoster: boolean; durationSeconds: number | null }
export interface GalleryAlbum {
  id: string; slug: string; titleEn: string; titleBn: string | null; descriptionEn: string | null; descriptionBn: string | null;
  eventDate: string | null; categoryId: string | null; category: GalleryCategory | null; coverPhotoId: string | null;
  featured: boolean; status: 'DRAFT' | 'PUBLISHED'; sortOrder: number; _count: { photos: number };
  photoCount: number; videoCount: number;
  cover?: GalleryPhoto | null; photos?: GalleryPhoto[];
}
export interface GalleryList { items: GalleryAlbum[]; total: number; page: number; limit: number; categories: GalleryCategory[] }
export const galleryInput = 'mt-1.5 block w-full rounded-xl border border-black/15 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-green-700 focus:ring-2 focus:ring-green-600/20';
export function photoUrl(photo: GalleryPhoto, thumb = false) {
  return photo.legacyUrl ? assetUrl(photo.legacyUrl) : BASE_PATH + '/api/v1/gallery-photos/' + photo.id + (thumb ? '?size=thumb' : '');
}
export function mediaPoster(photo: GalleryPhoto, thumb = true) {
  if (photo.mediaType !== 'VIDEO') return photoUrl(photo, thumb);
  return photo.hasPoster ? photoUrl(photo, thumb) : photo.posterUrl || '';
}
export function videoEmbed(photo: GalleryPhoto) {
  if (!photo.externalUrl) return '';
  try {
    const url = new URL(photo.externalUrl);
    if (photo.sourceType === 'YOUTUBE') {
      const parts = url.pathname.split('/').filter(Boolean);
      const id = url.hostname.replace(/^www\./, '') === 'youtu.be' ? parts[0] : url.searchParams.get('v') || parts[1];
      return id && /^[\w-]{11}$/.test(id) ? 'https://www.youtube-nocookie.com/embed/' + id : '';
    }
    if (photo.sourceType === 'VIMEO') {
      const id = url.pathname.split('/').find(p => /^\d+$/.test(p));
      const parts = url.pathname.split('/').filter(Boolean);
      const hash = id && parts[parts.indexOf(id) + 1];
      return id ? 'https://player.vimeo.com/video/' + id + (hash ? '?h=' + encodeURIComponent(hash) : '') : '';
    }
  } catch {}
  return '';
}
export function videoDuration(seconds: number | null) {
  if (!seconds) return '';
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}
export function galleryText(en: string | null | undefined, bn: string | null | undefined, lang: 'en' | 'bn') {
  return (lang === 'bn' ? bn || en : en) || '';
}
export function galleryDate(value: string | null, lang: 'en' | 'bn') {
  return value ? new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(value)) : '';
}
