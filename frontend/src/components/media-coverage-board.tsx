'use client';

import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, FileText, Pin, Search } from 'lucide-react';
import { TransparencyHeader } from '@/components/transparency-layout';
import { StyledSelect } from '@/components/ui/styled-select';
import { BASE_PATH, clientApi } from '@/lib/api';
import { mediaInput, mediaTypeLabel, type MediaTypeRecord, type MediaCoverage, type MediaLang, type MediaList } from '@/lib/media-coverage';

export function MediaCoverageBoard({ lang }: { lang: MediaLang }) {
  const t = (en: string, bn: string) => lang === 'bn' ? bn : en;
  const [input, setInput] = useState('');
  const [q, setQ] = useState('');
  const [type, setType] = useState('all');
  const [year, setYear] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [list, setList] = useState<MediaList | null>(null);
  const [years, setYears] = useState<number[]>([]);
  const [mediaTypes, setMediaTypes] = useState<MediaTypeRecord[]>([]);
  const [error, setError] = useState(false);
  const [detail, setDetail] = useState<MediaCoverage | null>(null);
  useEffect(() => {
    let current = true;
    clientApi<MediaTypeRecord[]>('/media-types').then(data => { if (current) setMediaTypes(data); })
      .catch(() => { if (current) setError(true); });
    return () => { current = false; };
  }, []);
  useEffect(() => {
    let current = true;
    setList(null); setError(false);
    const query = new URLSearchParams({ q, mediaType: type, sort, page: String(page) });
    if (year) query.set('year', year);
    clientApi<MediaList>('/media-coverage?' + query).then(data => {
      if (current) { setList(data); setYears(data.years); }
    }).catch(() => { if (current) setError(true); });
    return () => { current = false; };
  }, [q, type, year, sort, page]);
  useEffect(() => {
    if (!detail) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setDetail(null); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [detail]);
  const title = (v: MediaCoverage) => lang === 'bn' ? v.headlineBn || v.headlineEn : v.headlineEn;
  const description = (v: MediaCoverage) => lang === 'bn' ? v.descriptionBn || v.descriptionEn : v.descriptionEn;
  return <>
    <TransparencyHeader title={t('Media & Press Coverage', 'সংবাদমাধ্যমে ভলান্টিয়ার বাংলাদেশ ট্রাস্ট')}
      eyebrow={t('Volunteer Bangladesh Trust', 'ভলান্টিয়ার বাংলাদেশ ট্রাস্ট')}
      subtitle={t('Coverage of the trust’s activities and achievements in newspapers, online portals, television and other media.', 'জাতীয় ও স্থানীয় সংবাদপত্র, অনলাইন নিউজ পোর্টাল, টেলিভিশন এবং অন্যান্য গণমাধ্যমে Volunteer Bangladesh Trust-এর কার্যক্রম, অর্জন ও সংবাদ প্রকাশের তথ্য সংরক্ষণ করা হবে।')} />
    <section className="transparency-shell transparency-content space-y-5">
      <form onSubmit={e => { e.preventDefault(); setQ(input); setPage(1); }}
        className="grid items-end gap-3 rounded-2xl border border-green-900/10 bg-[#f8fbf8] p-4 sm:grid-cols-2 lg:grid-cols-[minmax(12rem,1fr)_repeat(3,minmax(8rem,12rem))_auto]">
        <label className="text-sm font-semibold">{t('Search', 'খুঁজুন')}<input className={mediaInput} value={input} onChange={e => setInput(e.target.value)} placeholder={t('Headline or media name', 'শিরোনাম বা গণমাধ্যমের নাম')} /></label>
        <label className="text-sm font-semibold">{t('Media type', 'গণমাধ্যমের ধরন')}<StyledSelect className={mediaInput} value={type} onChange={e => { setType(e.target.value); setPage(1); }}>
          <option value="all">{t('All types', 'সব ধরন')}</option>{mediaTypes.map(v => <option key={v.id} value={v.id}>{mediaTypeLabel(v.id, mediaTypes, lang)}</option>)}</StyledSelect></label>
        <label className="text-sm font-semibold">{t('Year', 'বছর')}<StyledSelect className={mediaInput} value={year} onChange={e => { setYear(e.target.value); setPage(1); }}>
          <option value="">{t('All years', 'সব বছর')}</option>{years.map(v => <option key={v} value={v}>{v}</option>)}</StyledSelect></label>
        <label className="text-sm font-semibold">{t('Sort', 'সাজান')}<StyledSelect className={mediaInput} value={sort} onChange={e => { setSort(e.target.value); setPage(1); }}>
          <option value="newest">{t('Newest first', 'নতুন আগে')}</option><option value="oldest">{t('Oldest first', 'পুরোনো আগে')}</option></StyledSelect></label>
        <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-3 font-semibold text-white"><Search size={16} />{t('Search', 'খুঁজুন')}</button>
      </form>
      {error ? <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">{t('Could not load coverage.', 'সংবাদ লোড করা যায়নি।')}</p>
        : !list ? <p role="status">{t('Loading coverage…', 'সংবাদ লোড হচ্ছে…')}</p>
        : !list.items.length ? <p className="rounded-xl bg-[var(--color-mist)] p-5">{t('No coverage found.', 'কোনো সংবাদ পাওয়া যায়নি।')}</p>
        : <div className="space-y-3">{list.items.map(item => {
          const date = new Date(item.publishedOn);
          const locale = lang === 'bn' ? 'bn-BD' : 'en-GB';
          const hasLogo = item.logoMime || item.source.logoMime;
          return <article key={item.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-black/10 bg-white p-4 shadow-sm sm:flex-nowrap">
            <div className="flex w-20 shrink-0 flex-col items-center justify-center rounded-xl bg-[var(--color-primary-darker)] px-2 py-3 text-white">
              <span className="text-2xl font-bold leading-none">{new Intl.DateTimeFormat(locale, { day: 'numeric', timeZone: 'UTC' }).format(date)}</span>
              <span className="text-xs font-semibold">{new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }).format(date)}</span>
              <span className="text-xs opacity-80">{new Intl.DateTimeFormat(locale, { year: 'numeric', timeZone: 'UTC' }).format(date)}</span>
            </div>
            <div className="flex h-16 w-28 shrink-0 items-center justify-center rounded-xl border border-black/10 bg-slate-50 p-2">
              {hasLogo ? <img src={BASE_PATH + '/api/v1/media-coverage/' + item.id + '/logo'} alt="" className="h-full w-full object-contain" /> : <FileText className="text-green-700" />}
            </div>
            <div className="min-w-0 flex-1 basis-64">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-green-800">
                <span>{lang === 'bn' ? item.source.nameBn || item.source.nameEn : item.source.nameEn}</span>
                <span className="rounded-full bg-green-50 px-2 py-1">{mediaTypeLabel(item.source.mediaType, mediaTypes, lang)}</span>
                {item.featured && <Pin size={14} aria-label={t('Featured', 'বিশেষ')} />}
              </div>
              <h2 className="mt-1 text-lg font-bold leading-snug">{title(item)}</h2>
              <p className="mt-1 line-clamp-2 text-sm text-[var(--color-ink-soft)]">{description(item)}</p>
            </div>
            {item.newsUrl ? <a href={item.newsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-green-700/30 px-4 py-2 text-sm font-semibold text-green-800">{t('Read more', 'আরও পড়ুন')} <ExternalLink size={15} /></a>
              : <button onClick={() => setDetail(item)} className="rounded-xl border border-green-700/30 px-4 py-2 text-sm font-semibold text-green-800">{t('Details', 'বিস্তারিত')}</button>}
          </article>;
        })}</div>}
      {list && list.total > list.limit && <nav className="flex items-center justify-center gap-4" aria-label={t('Coverage pages', 'সংবাদের পৃষ্ঠা')}>
        <button disabled={page === 1} onClick={() => setPage(page - 1)} className="rounded-lg border p-2 disabled:opacity-40"><ChevronLeft size={18} /></button>
        <span>{page} / {Math.ceil(list.total / list.limit)}</span>
        <button disabled={page * list.limit >= list.total} onClick={() => setPage(page + 1)} className="rounded-lg border p-2 disabled:opacity-40"><ChevronRight size={18} /></button>
      </nav>}
    </section>
    {detail && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setDetail(null)}>
      <section role="dialog" aria-modal="true" aria-label={title(detail)} onClick={e => e.stopPropagation()} className="max-h-[85vh] w-full max-w-xl overflow-auto rounded-2xl bg-white p-6">
        <h2 className="text-xl font-bold">{title(detail)}</h2><p className="mt-3 whitespace-pre-line">{description(detail)}</p>
        <button autoFocus onClick={() => setDetail(null)} className="mt-5 rounded-xl bg-green-700 px-4 py-2 text-white">{t('Close', 'বন্ধ করুন')}</button>
      </section>
    </div>}
  </>;
}
