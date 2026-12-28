'use client';

import { useEffect, useState } from 'react';
import { Download, ExternalLink, FileText, Search } from 'lucide-react';
import { TransparencyHeader, TransparencyTable } from '@/components/transparency-layout';
import { StyledSelect } from '@/components/ui/styled-select';
import { BASE_PATH, clientApi } from '@/lib/api';
import { reportInput, reportLabel, reportTypes, type FinancialReport, type ReportList, type ReportType } from '@/lib/financial-reports';
import { categoryLabel, type GrantCategory } from '@/lib/grants-expenditure';

type LibraryList = Omit<ReportList, 'items'> & { items: (Omit<FinancialReport, 'reportType'> & { reportType?: ReportType; categoryInfo?: GrantCategory })[] };

export function ReportLibrary({ lang, kind, embedded = false }: { lang: 'en' | 'bn'; kind: 'financial' | 'annual' | 'grants'; embedded?: boolean }) {
  const t = (en: string, bn: string) => lang === 'bn' ? bn : en;
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [year, setYear] = useState('');
  const [type, setType] = useState('all');
  const [category, setCategory] = useState('all');
  const [categories, setCategories] = useState<GrantCategory[]>([]);
  const [page, setPage] = useState(1);
  const [list, setList] = useState<LibraryList | null>(null);
  const [years, setYears] = useState<string[]>([]);
  const [error, setError] = useState(false);
  const annual = kind === 'annual';
  const grants = kind === 'grants';
  const endpoint = grants ? '/grants-expenditure' : annual ? '/annual-reports' : '/financial-reports';
  useEffect(() => {
    if (!grants) return;
    let current = true;
    clientApi<GrantCategory[]>('/grants-expenditure/categories')
      .then((data) => { if (current) setCategories(data); })
      .catch(() => { if (current) setError(true); });
    return () => { current = false; };
  }, [grants]);
  useEffect(() => {
    let current = true;
    setList(null); setError(false);
    const query = new URLSearchParams({ search, year, page: String(page) });
    if (grants) { query.set('status', 'PUBLISHED'); query.set('category', category); }
    else if (annual) query.set('status', 'PUBLISHED');
    else query.set('reportType', type);
    clientApi<LibraryList>(endpoint + '?' + query)
      .then((data) => { if (current) { setList(data); setYears(data.years); } })
      .catch(() => { if (current) setError(true); });
    return () => { current = false; };
  }, [annual, grants, endpoint, search, year, type, category, page]);
  const title = grants ? t('Grants & Expenditure Statements', 'অনুদান ও ব্যয়ের বিবরণ') : annual ? t('Annual Reports', 'বার্ষিক প্রতিবেদন') : t('Financial Reports', 'আর্থিক প্রতিবেদন');
  const intro = grants
    ? t('Statements of grants received from individuals, institutions, and other sources, as well as expenditures across various projects and humanitarian initiatives, can be published.', 'ব্যক্তি, প্রতিষ্ঠান ও অন্যান্য উৎস থেকে প্রাপ্ত অনুদান এবং বিভিন্ন প্রকল্প ও মানবিক কার্যক্রমে ব্যয়ের বিবরণ প্রকাশ করা যাবে।')
    : annual
    ? t('Detailed annual reports covering overall activities, projects, achievements, photos, and notable initiatives can be published each year.', 'প্রতি বছরের সার্বিক কার্যক্রম, প্রকল্প, অর্জন, ছবি ও উল্লেখযোগ্য কর্মকাণ্ডের বিস্তারিত প্রতিবেদন প্রকাশ করা যাবে।')
    : t("The trust's annual income and expenditure accounts, financial statements, and audit reports can be uploaded in PDF format.", 'ট্রাস্টের বার্ষিক আয়-ব্যয়ের হিসাব, আর্থিক বিবরণী ও নিরীক্ষা প্রতিবেদন PDF আকারে আপলোড করা যাবে।');
  const headings = [t('Report', 'প্রতিবেদন'), t('Publication', 'প্রকাশের তারিখ'), t('Preview', 'প্রিভিউ'), t('Actions', 'পদক্ষেপ')];
  return <>
    {!embedded && <TransparencyHeader title={title} subtitle={intro} eyebrow={t('Transparency & Accountability', 'স্বচ্ছতা ও জবাবদিহিতা')} />}
    <section className="transparency-shell transparency-content">
      {embedded && <header><h2 className="text-2xl font-bold">{title}</h2><p className="transparency-subtitle">{intro}</p></header>}
      <form onSubmit={(e) => { e.preventDefault(); setSearch(input); setPage(1); }} className="transparency-filters">
        <label className="text-sm font-semibold">{t('Search', 'খুঁজুন')}<input value={input} onChange={(e) => setInput(e.target.value)} className={reportInput} placeholder={t('Search reports…', 'প্রতিবেদন খুঁজুন…')} /></label>
        <label className="text-sm font-semibold">{t('Year', 'বছর')}<StyledSelect value={year} onChange={(e) => { setYear(e.target.value); setPage(1); }} className={reportInput}>
          <option value="">{t('All years', 'সব বছর')}</option>{years.map((y) => <option key={y} value={y}>{y}</option>)}</StyledSelect></label>
        {grants ? <label className="text-sm font-semibold">{t('Category', 'ধরন')}<StyledSelect value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className={reportInput}>
          <option value="all">{t('All categories', 'সব ধরন')}</option>{categories.map((v) => <option key={v.id} value={v.id}>{categoryLabel(v, lang)}</option>)}</StyledSelect></label>
        : annual ? <label className="text-sm font-semibold">{t('Status', 'স্ট্যাটাস')}<StyledSelect value="PUBLISHED" onChange={() => {}} className={reportInput}>
          <option value="PUBLISHED">{t('Published', 'প্রকাশিত')}</option></StyledSelect></label> :
          <label className="text-sm font-semibold">{t('Report type', 'প্রতিবেদনের ধরন')}<StyledSelect value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} className={reportInput}>
            <option value="all">{t('All types', 'সব ধরন')}</option>{reportTypes.map((v) => <option key={v} value={v}>{reportLabel(v, lang)}</option>)}</StyledSelect></label>}
        <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 font-semibold text-white"><Search size={16} /> {t('Search', 'খুঁজুন')}</button>
      </form>
      {error ? <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">{t('Could not load reports.', 'প্রতিবেদন লোড করা যায়নি।')}</p>
        : !list ? <p role="status" className="text-sm text-[var(--color-ink-soft)]">{t('Loading reports…', 'প্রতিবেদন লোড হচ্ছে…')}</p>
        : !list.items.length ? <p className="rounded-xl border border-black/10 bg-[var(--color-mist)] p-5">{t('No reports found.', 'কোনো প্রতিবেদন পাওয়া যায়নি।')}</p>
        : <TransparencyTable headings={headings} rows={list.items.map((item) => {
          const file = BASE_PATH + '/api/v1' + endpoint + '/' + item.id + '/file';
          return { id: item.id, cells: [
            <div key="title"><p className="font-bold text-[var(--color-ink)]">{lang === 'bn' ? item.titleBn : item.titleEn}</p>
              <p className="mt-1 text-sm leading-relaxed text-[var(--color-ink-soft)]">{lang === 'bn' ? item.descriptionBn : item.descriptionEn}</p>
              <p className="mt-1 text-xs font-semibold text-green-800">{grants && item.categoryInfo ? categoryLabel(item.categoryInfo, lang) + ' · ' : !annual && item.reportType ? reportLabel(item.reportType, lang) + ' · ' : ''}{item.fiscalYear}</p></div>,
            new Date(item.publishedOn).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { timeZone: 'UTC' }),
            item.coverType ? <a key="cover" href={file + '?kind=cover'} target="_blank" rel="noreferrer"><img src={file + '?kind=cover'} alt={t('View cover', 'প্রচ্ছদ দেখুন')} className="h-14 w-20 rounded-lg border border-black/10 object-contain bg-[var(--color-mist)]" /></a> : <FileText key="file" size={24} className="text-green-700" aria-label="PDF" />,
            <div key="actions" className="transparency-actions">
              <a href={file} target="_blank" rel="noreferrer" className="border border-green-700 text-green-800 hover:bg-green-50"><ExternalLink size={15} /> {t('View', 'দেখুন')}</a>
              <a href={file + '?download=1'} className="bg-green-700 text-white hover:bg-green-800"><Download size={15} /> {t('Download', 'ডাউনলোড')}</a>
              {item.coverType && <a href={file + '?kind=cover&download=1'} className="text-green-800">{t('Cover', 'প্রচ্ছদ')}</a>}
            </div>,
          ] };
        })} />}
      {list && list.total > list.pageSize && <nav aria-label={t('Report pages', 'প্রতিবেদনের পৃষ্ঠা')} className="flex items-center gap-4 text-sm">
        <button disabled={page === 1} onClick={() => setPage(page - 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">{t('Previous', 'আগের পৃষ্ঠা')}</button>
        <span>{page}</span><button disabled={page * list.pageSize >= list.total} onClick={() => setPage(page + 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">{t('Next', 'পরের পৃষ্ঠা')}</button>
      </nav>}
    </section>
  </>;
}
