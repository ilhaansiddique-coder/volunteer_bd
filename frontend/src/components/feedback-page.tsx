'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, FileUp, Search, Send } from 'lucide-react';
import { PageHero } from '@/components/page-hero';
import { StyledSelect } from '@/components/ui/styled-select';
import { clientApi } from '@/lib/api';
import { feedbackCategories, feedbackInput, feedbackLabel, readFeedbackFile, type FeedbackCategory, type FeedbackLang, type FeedbackList, type FeedbackStatusResult, type PublicFeedback } from '@/lib/feedback';

export function FeedbackPage({ lang }: { lang: FeedbackLang }) {
  const t = (en: string, bn: string) => lang === 'bn' ? bn : en;
  const [form, setForm] = useState({ name: '', contact: '', category: 'COMPLAINT' as FeedbackCategory, subject: '', details: '' });
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reference, setReference] = useState('');
  const [lookup, setLookup] = useState('');
  const [result, setResult] = useState<FeedbackStatusResult | null>(null);
  const [lookupError, setLookupError] = useState('');
  const [checking, setChecking] = useState(false);
  const [page, setPage] = useState(1);
  const [list, setList] = useState<FeedbackList<PublicFeedback> | null>(null);
  const [listError, setListError] = useState('');
  useEffect(() => {
    let current = true;
    setList(null); setListError('');
    clientApi<FeedbackList<PublicFeedback>>('/feedback/public?page=' + page)
      .then((data) => { if (current) setList(data); })
      .catch(() => { if (current) setListError('Unable to load public updates.'); });
    return () => { current = false; };
  }, [page]);
  async function submit(event: FormEvent) {
    event.preventDefault(); setError(''); setReference('');
    const contact = form.contact.trim();
    const digits = contact.replace(/[\s()+-]/g, '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) && !(/^\+?[\d\s()-]+$/.test(contact) && digits.length >= 7 && digits.length <= 15)) {
      setError(t('Enter a valid phone number or email.', 'সঠিক মোবাইল নম্বর বা ইমেইল দিন।')); return;
    }
    setBusy(true);
    try {
      const attachment = file ? await readFeedbackFile(file) : {};
      const data = await clientApi<{ reference: string }>('/feedback', { method: 'POST', body: JSON.stringify({ ...form, ...attachment }) });
      setReference(data.reference); setForm({ name: '', contact: '', category: 'COMPLAINT', subject: '', details: '' });
      setFile(null); setFileKey((n) => n + 1);
    } catch (reason) { setError(reason instanceof Error ? reason.message : t('Submission failed.', 'জমা দেওয়া যায়নি।')); }
    finally { setBusy(false); }
  }
  async function check(event: FormEvent) {
    event.preventDefault(); setLookupError(''); setResult(null); setChecking(true);
    try { setResult(await clientApi<FeedbackStatusResult>('/feedback/status/' + encodeURIComponent(lookup.trim()))); }
    catch { setLookupError(t('Reference not found or unavailable.', 'রেফারেন্স পাওয়া যায়নি অথবা সেবা অনুপলব্ধ।')); }
    finally { setChecking(false); }
  }
  return <>
    <PageHero title={t('Complaints & Suggestions', 'অভিযোগ ও পরামর্শ')} subtitle={t(
      'The website will feature an online form through which anyone can submit a complaint, feedback, or suggestion. These submissions can be viewed and managed from the admin panel.',
      'ওয়েবসাইটে একটি অনলাইন ফর্ম থাকবে, যার মাধ্যমে যে কেউ অভিযোগ, মতামত বা পরামর্শ জমা দিতে পারবেন। অ্যাডমিন প্যানেল থেকে সেগুলো দেখা ও ব্যবস্থাপনা করা যাবে।'
    )} />
    <section className="section-pad"><div className="container-site max-w-5xl space-y-8">
      <form onSubmit={submit} className="space-y-5 rounded-2xl border border-black/10 bg-white p-5 shadow-[var(--shadow-card)] sm:p-8">
        <h2 className="text-xl font-bold">{t('Submit a message', 'বার্তা জমা দিন')}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {(['name', 'contact'] as const).map((key) => <label key={key} className="text-sm font-semibold">
            {key === 'name' ? t('Name', 'নাম') : t('Mobile number or email', 'মোবাইল নম্বর বা ইমেইল')} *
            <input required maxLength={key === 'name' ? 150 : 254} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={feedbackInput} />
          </label>)}
        </div>
        <label className="block text-sm font-semibold">{t('Category', 'অভিযোগ / পরামর্শের ধরন')} *
          <StyledSelect value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as FeedbackCategory })} className={feedbackInput}>
            {feedbackCategories.map((category) => <option key={category} value={category}>{feedbackLabel(category, lang)}</option>)}
          </StyledSelect>
        </label>
        <label className="block text-sm font-semibold">{t('Subject', 'বিষয়')} *
          <input required minLength={3} maxLength={200} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className={feedbackInput} />
        </label>
        <label className="block text-sm font-semibold">{t('Details', 'বিস্তারিত বিবরণ')} *
          <textarea required minLength={10} maxLength={10000} rows={5} value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} className={feedbackInput} />
        </label>
        <label className="block text-sm font-semibold">{t('Attachment (optional, PDF/JPG/PNG, up to 5 MB)', 'সংযুক্তি (ঐচ্ছিক, PDF/JPG/PNG, সর্বোচ্চ ৫ এমবি)')}
          <span className="mt-2 flex flex-wrap items-center gap-3 rounded-xl border border-black/10 bg-[var(--color-mist)] p-3">
            <span className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-green-700 px-3 py-2 text-white"><FileUp size={16} /> {t('Choose file', 'ফাইল নির্বাচন')}</span>
            <input key={fileKey} type="file" accept=".pdf,.jpg,.jpeg,.png" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            <span className="font-normal">{file?.name || t('No file selected', 'কোনো ফাইল নির্বাচিত নেই')}</span>
          </span>
        </label>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {reference && <div role="status" className="rounded-xl bg-green-50 p-4 text-green-900"><CheckCircle2 className="mb-2" size={22} />
          <p className="font-bold">{t('Message submitted', 'বার্তা জমা হয়েছে')}</p><p>{t('Save your reference ID', 'রেফারেন্স আইডি সংরক্ষণ করুন')}: <strong className="break-all">{reference}</strong></p></div>}
        <button disabled={busy} className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-green-700 px-5 py-3 font-bold text-white disabled:opacity-60"><Send size={16} /> {busy ? t('Submitting…', 'জমা হচ্ছে…') : t('Submit', 'জমা দিন')}</button>
      </form>
      <section className="space-y-4 rounded-2xl border border-black/10 bg-white p-5 sm:p-8">
        <h2 className="text-xl font-bold">{t('Track your submission', 'জমা দেওয়া বার্তার অবস্থা')}</h2>
        <form onSubmit={check} className="flex flex-wrap items-end gap-3">
          <label className="min-w-0 flex-1 text-sm font-semibold">{t('Reference ID', 'রেফারেন্স আইডি')}<input required value={lookup} onChange={(e) => setLookup(e.target.value)} className={feedbackInput} /></label>
          <button disabled={checking} className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-green-700 px-4 py-3 text-white"><Search size={16} /> {t('Check', 'দেখুন')}</button>
        </form>
        {lookupError && <p role="alert" className="text-red-700">{lookupError}</p>}
        {result && <p role="status" className="rounded-xl bg-green-50 p-3">{feedbackLabel(result.status, lang)} {result.response && '— ' + result.response}</p>}
      </section>
      <section className="space-y-4 rounded-2xl border border-black/10 bg-white p-5 sm:p-8">
        <h2 className="text-xl font-bold">{t('Public updates', 'প্রকাশিত আপডেট')}</h2>
        {listError ? <p role="alert">{listError}</p> : !list ? <p>{t('Loading…', 'লোড হচ্ছে…')}</p> : !list.items.length ? <p>{t('No public updates yet.', 'এখনও কোনো আপডেট প্রকাশিত হয়নি।')}</p> :
          <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{[t('Reference', 'রেফারেন্স'), t('Category', 'ধরন'), t('Subject', 'বিষয়'), t('Date', 'তারিখ'), t('Status', 'স্ট্যাটাস'), t('Response', 'উত্তর')].map((h) => <th key={h} className="p-2">{h}</th>)}</tr></thead>
            <tbody>{list.items.map((row) => <tr key={row.reference} className="border-t border-black/10"><td className="max-w-36 break-all p-2">{row.reference}</td><td className="p-2">{feedbackLabel(row.category, lang)}</td><td className="p-2">{row.subject}</td><td className="p-2">{new Date(row.createdAt).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB')}</td><td className="p-2">{feedbackLabel(row.status, lang)}</td><td className="p-2">{row.response || '—'}</td></tr>)}</tbody></table></div>}
        {list && list.total > list.pageSize && <div className="flex gap-3"><button disabled={page === 1} onClick={() => setPage(page - 1)}>{t('Previous', 'আগের পৃষ্ঠা')}</button><span>{page}</span><button disabled={page * list.pageSize >= list.total} onClick={() => setPage(page + 1)}>{t('Next', 'পরের পৃষ্ঠা')}</button></div>}
      </section>
    </div></section>
  </>;
}
