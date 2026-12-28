'use client';

import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, FileText, Image as ImageIcon, Pin, Search } from 'lucide-react';
import { TransparencyHeader } from '@/components/transparency-layout';
import { StyledSelect } from '@/components/ui/styled-select';
import { BASE_PATH, clientApi } from '@/lib/api';
import { noticeCategoryLabel, noticeDate, noticeInput, type NoticeCategory, type NoticeLang, type NoticeList } from '@/lib/notices';

export function NoticesBoard({ lang }: { lang: NoticeLang }) {
  const t = (en: string, bn: string) => lang === 'bn' ? bn : en;
  const [input, setInput] = useState('');
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('all');
  const [categories, setCategories] = useState<NoticeCategory[]>([]);
  const [year, setYear] = useState('');
  const [month, setMonth] = useState('');
  const [page, setPage] = useState(1);
  const [years, setYears] = useState<number[]>([]);
  const [list, setList] = useState<NoticeList | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let current = true;
    clientApi<NoticeCategory[]>('/notices/categories').then((data) => { if (current) setCategories(data); })
      .catch(() => { if (current) setError(true); });
    return () => { current = false; };
  }, []);
  useEffect(() => {
    let current = true;
    setList(null); setError(false);
    const query = new URLSearchParams({ q, category, page: String(page) });
    if (year) query.set('year', year);
    if (month) query.set('month', month);
    clientApi<NoticeList>('/notices?' + query)
      .then((data) => { if (current) { setList(data); setYears(data.years); } })
      .catch(() => { if (current) setError(true); });
    return () => { current = false; };
  }, [q, category, year, month, page]);
  const months = Array.from({ length: 12 }, (_, i) => ({
    value: String(i + 1), label: new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, i, 1))),
  }));
  return <>
    <TransparencyHeader title={t('Notices', 'বিজ্ঞপ্তি ও ঘোষণা')} eyebrow={t('Volunteer Bangladesh Trust', 'ভলান্টিয়ার বাংলাদেশ ট্রাস্ট')}
      subtitle={t('Important announcements, meetings, events, programs, volunteer recruitment, registration and other official notices from the trust are published here.', 'ট্রাস্টের যাবতীয় গুরুত্বপূর্ণ ঘোষণা, সভা, অনুষ্ঠান, কার্যক্রম, স্বেচ্ছাসেবক নিয়োগ, নিবন্ধন এবং অন্যান্য দাপ্তরিক বিজ্ঞপ্তি প্রকাশ করা হবে।')} />
    <section className="transparency-shell transparency-content">
      <form onSubmit={(e) => { e.preventDefault(); setQ(input); setPage(1); }} className="grid items-end gap-3 rounded-2xl border border-green-900/10 bg-[#f8fbf8] p-4 sm:grid-cols-2 lg:grid-cols-[minmax(12rem,1fr)_repeat(3,minmax(8rem,12rem))_auto]">
        <label className="text-sm font-semibold">{t('Search', 'খুঁজুন')}<input value={input} onChange={(e) => setInput(e.target.value)} placeholder={t('Search notices…', 'বিজ্ঞপ্তি খুঁজুন…')} className={noticeInput} /></label>
        <label className="text-sm font-semibold">{t('Category', 'ধরন')}<StyledSelect value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className={noticeInput}>
          <option value="all">{t('All categories', 'সব ধরন')}</option>{categories.map((v) => <option key={v.id} value={v.id}>{noticeCategoryLabel(v, lang)}</option>)}</StyledSelect></label>
        <label className="text-sm font-semibold">{t('Year', 'বছর')}<StyledSelect value={year} onChange={(e) => { setYear(e.target.value); setPage(1); }} className={noticeInput}>
          <option value="">{t('All years', 'সব বছর')}</option>{[...new Set([...years, ...(year ? [Number(year)] : [])])].sort((a, b) => b - a).map((v) => <option key={v} value={String(v)}>{v}</option>)}</StyledSelect></label>
        <label className="text-sm font-semibold">{t('Month', 'মাস')}<StyledSelect value={month} onChange={(e) => { setMonth(e.target.value); if (e.target.value && !year) setYear(String(new Date().getUTCFullYear())); setPage(1); }} className={noticeInput}>
          <option value="">{t('All months', 'সব মাস')}</option>{months.map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}</StyledSelect></label>
        <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-3 font-semibold text-white"><Search size={16} /> {t('Search', 'খুঁজুন')}</button>
      </form>
      {error ? <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">{t('Could not load notices.', 'বিজ্ঞপ্তি লোড করা যায়নি।')}</p>
        : !list ? <p role="status">{t('Loading notices…', 'বিজ্ঞপ্তি লোড হচ্ছে…')}</p>
        : !list.items.length ? <p className="rounded-xl bg-[var(--color-mist)] p-5">{t('No notices found.', 'কোনো বিজ্ঞপ্তি পাওয়া যায়নি।')}</p>
        : <div className="grid gap-3 md:grid-cols-2">{list.items.map((item) => {
          const title = lang === 'bn' ? item.titleBn || item.titleEn : item.titleEn;
          const href = item.fileMime ? BASE_PATH + '/api/v1/notices/' + item.id + '/file' : BASE_PATH + '/notice/' + item.id;
          const date = new Date(item.publishedAt);
          const pdf = item.fileMime === 'application/pdf';
          return <article key={item.id} className="relative flex min-w-0 items-stretch gap-3 rounded-2xl border border-black/10 bg-white p-3 shadow-sm transition hover:border-green-700/40 hover:shadow-md">
            <div className="flex w-20 shrink-0 flex-col items-center justify-center rounded-xl bg-[var(--color-primary-darker)] px-2 py-3 text-white">
              <span className="text-2xl font-bold leading-none">{new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', timeZone: 'UTC' }).format(date)}</span>
              <span className="mt-1 text-xs font-semibold">{new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', { month: 'short', timeZone: 'UTC' }).format(date)}</span>
              <span className="text-xs opacity-80">{date.getUTCFullYear()}</span>
            </div>
            <div className="flex min-w-0 flex-1 flex-col justify-center py-1">
              <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-800">{noticeCategoryLabel(item.categoryInfo, lang)}</span>
                {item.pinned && <Pin size={14} className="text-green-700" aria-label={t('Pinned', 'পিন করা')} />}</div>
              <a href={href} target="_blank" rel="noopener noreferrer" title={title} className="mt-1 line-clamp-2 font-bold leading-snug text-[var(--color-ink)] after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-2 focus-visible:outline-green-700">{title}</a>
              <span className="mt-1 text-xs text-[var(--color-ink-soft)]">{item.fileMime ? (pdf ? 'PDF' : t('Image', 'ছবি')) : t('Details', 'বিস্তারিত')}</span>
            </div>
            <div className="relative z-10 flex shrink-0 flex-col items-center justify-center gap-2">
              <a href={href} target="_blank" rel="noopener noreferrer" aria-label={t('Open ', 'খুলুন ') + title} className="rounded-xl border border-green-700/20 bg-green-50 p-2.5 text-green-800">
                {item.fileMime && !pdf ? <ImageIcon size={20} /> : <FileText size={20} />}</a>
              {pdf && <a href={href + '?download=1'} aria-label={t('Download PDF', 'PDF ডাউনলোড')} className="rounded-lg p-1 text-green-800"><Download size={16} /></a>}
            </div>
          </article>;
        })}</div>}
      {list && list.total > list.limit && <nav className="flex items-center justify-center gap-4 text-sm" aria-label={t('Notice pages', 'বিজ্ঞপ্তির পৃষ্ঠা')}>
        <button disabled={page === 1} onClick={() => setPage(page - 1)} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 disabled:opacity-40"><ChevronLeft size={16} /> {t('Previous', 'আগে')}</button>
        <span>{page} / {Math.ceil(list.total / list.limit)}</span><button disabled={page * list.limit >= list.total} onClick={() => setPage(page + 1)} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 disabled:opacity-40">{t('Next', 'পরবর্তী')} <ChevronRight size={16} /></button>
      </nav>}
    </section>
  </>;
}
