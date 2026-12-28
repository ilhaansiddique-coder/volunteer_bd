'use client';
import { StyledSelect } from '@/components/ui/styled-select';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Download, FileText, Search, Send } from 'lucide-react';
import { PageHero } from '@/components/page-hero';
import { clientApi, BASE_PATH } from '@/lib/api';
import { careerApplyPath, circularApi, circularBadge, circularDate, circularQuery, circularStateLabel, volunteerFocusAreas, type Circular, type CircularKind, type CircularList } from '@/lib/circulars';

export function CareerCirculars({ lang, kind = 'career' }: { lang: 'en' | 'bn'; kind?: CircularKind }) {
  const bn = lang === 'bn';
  const internship = kind === 'internship';
  const volunteer = kind === 'volunteer';
  const api = circularApi(kind);
  const t = (en: string, bangla: string) => bn ? bangla : en;
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [department, setDepartment] = useState('');
  const [focus, setFocus] = useState('');
  const [departments, setDepartments] = useState<{ departmentEn: string | null; departmentBn: string | null }[]>([]);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<CircularList | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setError('');
    const query = new URLSearchParams(circularQuery(search, status, page));
    if (department) query.set('department', department);
    if (focus) query.set('focusArea', focus);
    clientApi<CircularList>(api + '?' + query.toString())
      .then((data) => { if (current) setResult(data); })
      .catch(() => { if (current) setError(t('Could not load circulars. Please try again.', 'বিজ্ঞপ্তি লোড করা যায়নি। আবার চেষ্টা করুন।')); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [search, status, page, lang, api, department, focus]);

  function focusLabel(item: Circular) {
    const area = volunteerFocusAreas.find((option) => option.value === item.focusArea);
    return area ? (bn ? area.bn : area.en) : '';
  }

  useEffect(() => {
    if (!internship) return;
    let current = true;
    clientApi<{ departmentEn: string | null; departmentBn: string | null }[]>('/internships/departments')
      .then((data) => { if (current) setDepartments(data); })
      .catch(() => { if (current) setDepartments([]); });
    return () => { current = false; };
  }, [internship]);

  function actions(item: Circular) {
    const pdf = BASE_PATH + '/api/v1' + api + '/' + encodeURIComponent(item.id) + '/pdf';
    return (
      <div className="flex flex-wrap gap-2">
        {item.pdfName ? <>
          <a href={pdf} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-black/10 px-3 py-2 text-xs font-semibold"><FileText size={15} /> {t('View PDF', 'পিডিএফ দেখুন')}</a>
          <a href={pdf + '?download=1'} download className="inline-flex items-center gap-1 rounded-lg border border-black/10 px-3 py-2 text-xs font-semibold"><Download size={15} /> {t('Download PDF', 'পিডিএফ ডাউনলোড')}</a>
        </> : <span className="text-sm text-[var(--color-ink-muted)]">—</span>}
      </div>
    );
  }

  function apply(item: Circular) {
    if (item.onlineEnabled && item.state === 'open' && item.externalApplicationUrl) {
      return <a href={item.externalApplicationUrl} target="_blank" rel="noreferrer" className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[var(--color-primary)] px-3 py-2 text-xs font-bold text-white">{t('Apply online', 'অনলাইনে আবেদন')} <Send size={14} /></a>;
    }
    return item.onlineEnabled && item.state === 'open'
      ? <Link href={careerApplyPath(item.id, kind)} className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[var(--color-primary)] px-3 py-2 text-xs font-bold text-white">{t('Apply online', 'অনলাইনে আবেদন')} <Send size={14} /></Link>
      : <span className="text-[var(--color-ink-muted)]">—</span>;
  }

  return <>
    <PageHero title={volunteer ? t('Volunteer Circulars', 'স্বেচ্ছাসেবক নিয়োগ বিজ্ঞপ্তি') : internship ? t('Internship Opportunities', 'ইন্টার্নশিপ সুযোগ') : t('Recruitment Circulars', 'নিয়োগ বিজ্ঞপ্তি ও ক্যারিয়ার')} subtitle={volunteer ? t(
      "Volunteer recruitment notices will be published for participation in Volunteer Bangladesh Trust's various social, humanitarian, environmental conservation, blood donation, disaster relief, and other initiatives.",
      'ভলান্টিয়ার বাংলাদেশ ট্রাস্ট-এর বিভিন্ন সামাজিক, মানবিক, পরিবেশ সংরক্ষণ, রক্তদান, দুর্যোগকালীন সহায়তা ও অন্যান্য কার্যক্রমে অংশগ্রহণের জন্য স্বেচ্ছাসেবক নিয়োগের বিজ্ঞপ্তি প্রকাশ করা হবে।'
    ) : internship ? t(
      "Internship opportunities across the trust's various departments and projects will be offered to students and recent graduates. This will create opportunities for young people to gain practical experience and skills.",
      'শিক্ষার্থী ও সদ্য স্নাতকদের জন্য ট্রাস্টের বিভিন্ন বিভাগ ও প্রকল্পে ইন্টার্নশিপের সুযোগ প্রদান করা হবে। এর মাধ্যমে তরুণদের বাস্তব অভিজ্ঞতা ও দক্ষতা অর্জনের সুযোগ তৈরি হবে।'
    ) : t(
      'Recruitment notices, job opportunities, and essential recruitment-related information for various positions at Volunteer Bangladesh Trust will be published here.',
      'ভলান্টিয়ার বাংলাদেশ ট্রাস্ট-এর বিভিন্ন পদে নিয়োগ বিজ্ঞপ্তি, চাকরির সুযোগ এবং প্রতিষ্ঠানের প্রয়োজনীয় কেবল নিয়োগ সংক্রান্ত তথ্য প্রকাশ করা হবে।'
    )} />
    <section className="section-pad">
      <div className="container-site">
        <form onSubmit={(event) => { event.preventDefault(); setSearch(input.trim()); setPage(1); }} className="mb-6 flex flex-wrap items-end gap-3">
          <label className="min-w-48 flex-1 text-sm font-semibold">{t('Search circulars', 'বিজ্ঞপ্তি খুঁজুন')}
            <input value={input} onChange={(event) => setInput(event.target.value)} placeholder={t('Title or description', 'শিরোনাম বা বিবরণ')} className="mt-1 block w-full rounded-xl border border-black/10 bg-white px-3 py-2.5" />
          </label>
          <label className="text-sm font-semibold">{t('Status', 'অবস্থা')}
            <StyledSelect value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="mt-1 block rounded-xl border border-black/10 bg-white px-3 py-2.5">
              <option value="all">{t('All', 'সব')}</option><option value="open">{t('Open', 'আবেদন চলছে')}</option><option value="closed">{t('Closed', 'বন্ধ')}</option>
            </StyledSelect>
          </label>
          {internship && departments.length > 0 && <label className="text-sm font-semibold">{t('Department / project', 'বিভাগ / প্রকল্প')}
            <StyledSelect value={department} onChange={(event) => { setDepartment(event.target.value); setPage(1); }} className="mt-1 block rounded-xl border border-black/10 bg-white px-3 py-2.5">
              <option value="">{t('All departments', 'সব বিভাগ')}</option>
              {departments.filter((item) => item.departmentEn).map((item) => <option key={item.departmentEn} value={item.departmentEn!}>{bn ? item.departmentBn || item.departmentEn : item.departmentEn}</option>)}
            </StyledSelect>
          </label>}
          {volunteer && <label className="text-sm font-semibold">{t('Focus area', 'কার্যক্রমের ক্ষেত্র')}
            <StyledSelect value={focus} onChange={(event) => { setFocus(event.target.value); setPage(1); }} className="mt-1 block rounded-xl border border-black/10 bg-white px-3 py-2.5">
              <option value="">{t('All focus areas', 'সব ক্ষেত্র')}</option>
              {volunteerFocusAreas.map((area) => <option key={area.value} value={area.value}>{bn ? area.bn : area.en}</option>)}
            </StyledSelect>
          </label>}
          <button className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-3 font-semibold text-white"><Search size={16} /> {t('Search', 'খুঁজুন')}</button>
        </form>
        {loading ? <p role="status">{t('Loading circulars…', 'বিজ্ঞপ্তি লোড হচ্ছে…')}</p>
        : error ? <p role="alert" className="text-red-700">{error}</p>
        : !result?.items.length ? <p className="rounded-2xl bg-[var(--color-mist)] p-8 text-center">{t('No circulars found.', 'কোনো বিজ্ঞপ্তি পাওয়া যায়নি।')}</p>
        : <>
          <div className="grid gap-4 md:hidden">
            {result.items.map((item) => <article key={item.id} className="rounded-2xl border border-black/10 bg-white p-5 shadow-[var(--shadow-card)]">
              <span className={`inline-block rounded-full px-2 py-1 text-xs font-bold ${circularBadge[item.state]}`}>{circularStateLabel(item.state, lang)}</span>
              <h2 className="mt-3 text-lg font-bold">{bn ? item.titleBn : item.titleEn}</h2>
              {volunteer && <p className="mt-1 text-xs font-semibold text-[var(--color-primary)]">{focusLabel(item)}</p>}
              {internship && item.departmentEn && <p className="mt-1 text-xs font-semibold text-[var(--color-primary)]">{bn ? item.departmentBn || item.departmentEn : item.departmentEn}</p>}
              <p className="mt-1 text-sm text-[var(--color-ink-soft)]">{bn ? item.descriptionBn : item.descriptionEn}</p>
              <dl className="my-4 grid grid-cols-2 gap-2 text-sm">
                <div><dt className="font-semibold">{t('Publication date', 'প্রকাশের তারিখ')}</dt><dd>{circularDate(item.publicationDate, lang)}</dd></div>
                <div><dt className="font-semibold">{t('Deadline', 'শেষ তারিখ')}</dt><dd>{circularDate(item.deadline, lang)}</dd></div>
              </dl>
              <div className="flex flex-wrap gap-3">{actions(item)}{apply(item)}</div>
            </article>)}
          </div>
          <div className="hidden overflow-x-auto rounded-2xl border border-black/10 bg-white shadow-[var(--shadow-card)] md:block">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="bg-[var(--color-mist)]"><tr>
              {[t('Circular title', 'বিজ্ঞপ্তির শিরোনাম'), t('Publication date', 'প্রকাশের তারিখ'), t('Application deadline', 'আবেদনের শেষ তারিখ'), 'PDF', t('Online application', 'অনলাইন আবেদন')].map((label) => <th key={label} className="px-4 py-3 font-bold">{label}</th>)}
            </tr></thead>
            <tbody>{result.items.map((item) => <tr key={item.id} className="border-t border-black/5 align-top">
              <td className="min-w-56 px-4 py-4"><h2 className="font-bold">{bn ? item.titleBn : item.titleEn}</h2>
                {volunteer && <p className="mt-1 text-xs font-semibold text-[var(--color-primary)]">{focusLabel(item)}</p>}
                {internship && item.departmentEn && <p className="mt-1 text-xs font-semibold text-[var(--color-primary)]">{bn ? item.departmentBn || item.departmentEn : item.departmentEn}</p>}
                <p className="mt-1 text-[var(--color-ink-soft)]">{bn ? item.descriptionBn : item.descriptionEn}</p></td>
              <td className="px-4 py-4">{circularDate(item.publicationDate, lang)}</td>
              <td className="px-4 py-4">{circularDate(item.deadline, lang)}<div className={`mt-2 inline-block rounded-full px-2 py-1 text-xs font-bold ${circularBadge[item.state]}`}>{circularStateLabel(item.state, lang)}</div></td>
              <td className="px-4 py-4">{actions(item)}</td><td className="px-4 py-4">{apply(item)}</td>
            </tr>)}</tbody>
          </table>
          </div>
        </>}
        {result && result.total > result.pageSize && !loading && <div className="mt-5 flex items-center justify-end gap-3 text-sm">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">{t('Previous', 'আগের পাতা')}</button>
          <span>{page} / {Math.ceil(result.total / result.pageSize)}</span>
          <button disabled={page * result.pageSize >= result.total} onClick={() => setPage(page + 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">{t('Next', 'পরের পাতা')}</button>
        </div>}
      </div>
    </section>
  </>;
}
