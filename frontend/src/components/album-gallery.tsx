'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Search, Download, X, Play, ZoomIn } from 'lucide-react';
import { AlbumCard } from '@/components/album-card';
import { StyledSelect } from '@/components/ui/styled-select';
import { TransparencyHeader } from '@/components/transparency-layout';
import { clientApi } from '@/lib/api';
import { galleryDate, galleryInput, galleryText, photoUrl, mediaPoster, videoEmbed, videoDuration, type GalleryAlbum, type GalleryCategory, type GalleryList } from '@/lib/album-gallery';

export function AlbumGallery({ lang, initialType = 'all' }: { lang: 'en' | 'bn'; initialType?: 'all' | 'photo' | 'video' }) {
  const t = (en: string, bn: string) => lang === 'bn' ? bn : en;
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('date_desc');
  const [type, setType] = useState<string>(initialType);
  const [page, setPage] = useState(1);
  const [list, setList] = useState<GalleryList | null>(null);
  const [categories, setCategories] = useState<GalleryCategory[]>([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    let current = true;
    setList(null); setError(false);
    const query = new URLSearchParams({ category, search, sort, type, page: String(page) });
    clientApi<GalleryList>('/albums?' + query).then(data => { if (current) { setList(data); setCategories(data.categories); } })
      .catch(() => { if (current) setError(true); });
    return () => { current = false; };
  }, [category, search, sort, type, page]);
  return <>
    <TransparencyHeader title={initialType === 'video' ? t('Video Gallery', 'ভিডিও গ্যালারি') : t('Photo & Media Gallery', 'ফটো ও মিডিয়া গ্যালারি')} eyebrow={t('Volunteer Bangladesh Trust', 'ভলান্টিয়ার বাংলাদেশ ট্রাস্ট')}
      subtitle={t('Explore photos and videos from our programmes, events and community initiatives.', 'আমাদের কর্মসূচি, অনুষ্ঠান ও সামাজিক কার্যক্রমের ছবি ও ভিডিও দেখুন।')} />
    <section className="transparency-shell transparency-content space-y-5">
      <form className="grid items-end gap-3 rounded-2xl border bg-[#f8fbf8] p-4 sm:grid-cols-2 lg:grid-cols-[1fr_12rem_10rem_10rem_auto]" onSubmit={e => { e.preventDefault(); setSearch(input); setPage(1); }}>
        <label className="text-sm font-semibold">{t('Search albums', 'অ্যালবাম খুঁজুন')}<input className={galleryInput} value={input} onChange={e => setInput(e.target.value)} /></label>
        <label className="text-sm font-semibold">{t('Category', 'বিভাগ')}<StyledSelect className={galleryInput} value={category} onChange={e => { setCategory(e.target.value); setPage(1); }}>
          <option value="all">{t('All categories', 'সব বিভাগ')}</option>{categories.map(c => <option key={c.id} value={c.id}>{galleryText(c.nameEn, c.nameBn, lang)}</option>)}</StyledSelect></label>
        <label className="text-sm font-semibold">{t('Sort', 'সাজান')}<StyledSelect className={galleryInput} value={sort} onChange={e => { setSort(e.target.value); setPage(1); }}>
          <option value="date_desc">{t('Newest first', 'নতুন আগে')}</option><option value="date_asc">{t('Oldest first', 'পুরোনো আগে')}</option><option value="order">{t('Featured order', 'বিশেষ ক্রম')}</option></StyledSelect></label>
        <label className="text-sm font-semibold">{t('Media type', 'মিডিয়ার ধরন')}<StyledSelect className={galleryInput} value={type} onChange={e => { setType(e.target.value); setPage(1); }}>
          <option value="all">{t('All', 'সব')}</option><option value="photo">{t('Photos', 'ছবি')}</option><option value="video">{t('Videos', 'ভিডিও')}</option></StyledSelect></label>
        <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-3 font-semibold text-white"><Search size={16} />{t('Search', 'খুঁজুন')}</button>
      </form>
      {error ? <p role="alert">{t('Could not load albums.', 'অ্যালবাম লোড করা যায়নি।')}</p>
        : !list ? <div role="status" className="grid gap-4 sm:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <div key={i} className="aspect-[4/3] animate-pulse rounded-2xl bg-slate-100" />)}</div>
        : !list.items.length ? <p className="rounded-xl bg-slate-50 p-5">{t('No albums found.', 'কোনো অ্যালবাম পাওয়া যায়নি।')}</p>
        : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{list.items.map(a => <AlbumCard key={a.id} album={a} lang={lang} />)}</div>}
      {list && list.total > list.limit && <nav className="flex items-center justify-center gap-3">
        <button disabled={page === 1} onClick={() => setPage(page - 1)} className="rounded-lg border p-2 disabled:opacity-40" aria-label={t('Previous', 'আগে')}><ChevronLeft /></button>
        <span>{page} / {Math.ceil(list.total / list.limit)}</span><button disabled={page * list.limit >= list.total} onClick={() => setPage(page + 1)} className="rounded-lg border p-2 disabled:opacity-40" aria-label={t('Next', 'পরবর্তী')}><ChevronRight /></button>
      </nav>}
    </section>
  </>;
}

export function AlbumDetail({ album, lang }: { album: GalleryAlbum; lang: 'en' | 'bn' }) {
  const t = (en: string, bn: string) => lang === 'bn' ? bn : en;
  const photos = album.photos || [];
  const [index, setIndex] = useState<number | null>(null);
  const [zoom, setZoom] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const isOpen = index !== null;
  const title = galleryText(album.titleEn, album.titleBn, lang);
  const move = (delta: number) => setIndex(i => i === null ? null : (i + delta + photos.length) % photos.length);
  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.current?.querySelector<HTMLElement>('button')?.focus();
    const trap = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !dialog.current) return;
      const controls = Array.from(dialog.current.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], video, iframe'));
      const first = controls[0], last = controls[controls.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', trap);
    return () => { document.removeEventListener('keydown', trap); document.body.style.overflow = overflow; previous?.focus(); };
  }, [isOpen]);
  useEffect(() => {
    if (index === null) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIndex(null);
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        if (index !== null && photos[index]?.mediaType === 'VIDEO') return;
        e.preventDefault(); const delta = e.key === 'ArrowRight' ? 1 : -1;
        setIndex(i => i === null ? null : (i + delta + photos.length) % photos.length);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [index, photos]);
  useEffect(() => {
    if (index === null || photos.length < 2) return;
    for (const delta of [-1, 1]) {
      const next = photos[(index + delta + photos.length) % photos.length];
      const src = mediaPoster(next, false);
      if (src) { const image = new Image(); image.src = src; }
    }
  }, [index, photos]);
  useEffect(() => { setZoom(false); }, [index]);
  return <section className="transparency-shell transparency-content space-y-5">
    <Link href="/pages/photo-gallery" className="font-semibold text-green-800">← {t('All albums', 'সব অ্যালবাম')}</Link>
    <header className="space-y-2">
      {album.category && <span className="rounded-full bg-green-50 px-3 py-1 text-sm font-semibold text-green-800">{galleryText(album.category.nameEn, album.category.nameBn, lang)}</span>}
      <h1 className="text-3xl font-bold">{title}</h1><p className="text-sm text-slate-600">{galleryDate(album.eventDate, lang)}</p>
      <p className="whitespace-pre-line text-[var(--color-ink-soft)]">{galleryText(album.descriptionEn, album.descriptionBn, lang)}</p>
    </header>
    {!photos.length ? <p className="rounded-xl bg-slate-50 p-5">{t('No media yet.', 'এখনও কোনো ছবি বা ভিডিও নেই।')}</p>
      : <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">{photos.map((p, i) => <button key={p.id} onClick={() => setIndex(i)} className="overflow-hidden rounded-xl bg-slate-100 text-left focus-visible:outline-2 focus-visible:outline-green-700">
        <div className="relative aspect-[4/3] w-full bg-green-50">
          {mediaPoster(p) ? <img src={mediaPoster(p)} alt={p.caption || title} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-green-700"><Play /></div>}
          {p.mediaType === 'VIDEO' && <span className="absolute inset-0 flex items-center justify-center"><span className="rounded-full bg-black/65 p-3 text-white"><Play fill="currentColor" /></span></span>}
          {p.mediaType === 'VIDEO' && p.durationSeconds && <span className="absolute bottom-2 right-2 rounded bg-black/70 px-2 py-1 text-xs text-white">{videoDuration(p.durationSeconds)}</span>}
        </div>
        {p.caption && <span className="block px-3 py-2 text-sm">{p.caption}</span>}</button>)}</div>}
    {index !== null && photos[index] && <div ref={dialog} role="dialog" aria-modal="true" aria-label={t('Photo viewer', 'ছবি দেখুন')} className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-3 bg-black/90 p-4 text-white" onClick={() => setIndex(null)}>
      <button onClick={() => setIndex(null)} aria-label={t('Close', 'বন্ধ')} className="absolute right-4 top-4 rounded-full bg-white/15 p-3"><X /></button>
      <div className="flex min-h-0 w-full max-w-6xl flex-1 items-center justify-center gap-2" onClick={e => e.stopPropagation()}>
        <button onClick={() => move(-1)} aria-label={t('Previous photo', 'আগের ছবি')} className="rounded-full bg-white/15 p-2"><ChevronLeft /></button>
        {photos[index].mediaType === 'VIDEO' ? (
          photos[index].sourceType === 'UPLOAD' ? <video key={photos[index].id} controls autoPlay playsInline
            src={photoUrl(photos[index]).replace('/gallery-photos/', '/gallery-videos/')} className="max-h-full min-w-0 flex-1" />
            : videoEmbed(photos[index]) ? <iframe key={photos[index].id} src={videoEmbed(photos[index])} title={photos[index].caption || title}
              allow="autoplay; fullscreen; picture-in-picture" allowFullScreen className="aspect-video min-w-0 flex-1" />
              : <a href={photos[index].externalUrl || undefined} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-white/15 p-4 underline">{t('Open video', 'ভিডিও খুলুন')}</a>
        ) : <div className="flex max-h-full min-w-0 flex-1 flex-col items-center overflow-auto">
          <img src={photoUrl(photos[index])} alt={photos[index].caption || title} className={zoom ? 'w-[160%] max-w-none object-contain' : 'max-h-full max-w-full object-contain'} />
        </div>}
        <button onClick={() => move(1)} aria-label={t('Next photo', 'পরের ছবি')} className="rounded-full bg-white/15 p-2"><ChevronRight /></button>
      </div>
      <div className="pb-3 text-center" onClick={e => e.stopPropagation()}><p>{index + 1} / {photos.length} {photos[index].caption && '· ' + photos[index].caption}</p>
        {photos[index].mediaType === 'PHOTO' && <div className="mt-2 flex justify-center gap-4">
          <button onClick={() => setZoom(v => !v)} className="inline-flex items-center gap-2 text-sm"><ZoomIn size={15} />{zoom ? t('Zoom out', 'ছোট করুন') : t('Zoom in', 'বড় করুন')}</button>
          <a href={photoUrl(photos[index])} download target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm underline"><Download size={15} />{t('Download', 'ডাউনলোড')}</a></div>}</div>
    </div>}
  </section>;
}
