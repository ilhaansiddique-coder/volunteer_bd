import Link from 'next/link';
import { Images, Play } from 'lucide-react';
import { galleryDate, galleryText, mediaPoster, type GalleryAlbum } from '@/lib/album-gallery';

export function AlbumCard({ album, lang }: { album: GalleryAlbum; lang: 'en' | 'bn' }) {
  const title = galleryText(album.titleEn, album.titleBn, lang);
  return <Link href={'/pages/photo-gallery/' + encodeURIComponent(album.slug)} className="group overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-green-700">
    <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-green-50 to-slate-100">
      {album.cover && mediaPoster(album.cover) ? <img src={mediaPoster(album.cover)} alt="" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
        : <div className="flex h-full items-center justify-center text-green-700/50"><Images size={38} /></div>}
      {album.videoCount > 0 && <span className="absolute left-3 top-3 rounded-full bg-black/65 p-2 text-white"><Play size={16} fill="currentColor" /></span>}
      <span className="absolute bottom-3 right-3 rounded-full bg-black/65 px-3 py-1 text-xs font-semibold text-white">{album.photoCount} {lang === 'bn' ? 'ছবি' : 'photos'} · {album.videoCount} {lang === 'bn' ? 'ভিডিও' : 'videos'}</span>
    </div>
    <div className="space-y-2 p-4">
      {album.category && <span className="inline-block rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-800">{galleryText(album.category.nameEn, album.category.nameBn, lang)}</span>}
      <h3 className="text-lg font-bold leading-snug text-[var(--color-ink)]">{title}</h3>
      {album.eventDate && <p className="text-sm text-[var(--color-ink-soft)]">{galleryDate(album.eventDate, lang)}</p>}
    </div>
  </Link>;
}
